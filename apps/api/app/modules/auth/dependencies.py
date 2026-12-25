from typing import Annotated, cast

from fastapi import Depends, Header, HTTPException, Request
from fastapi.security import APIKeyCookie
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings
from app.core.database import get_db_session
from app.core.errors import APIError
from app.core.rate_limit import RateLimiter
from app.models import User
from app.modules.auth import service
from app.modules.auth.oauth import GoogleProvider
from app.modules.auth.service import SignedIn

SESSION_COOKIE = "__Host-planx_session"
GOOGLE_STATE_COOKIE = "__Host-planx_oauth"

DBSession = Annotated[AsyncSession, Depends(get_db_session)]
SessionToken = Annotated[
    str | None,
    Depends(APIKeyCookie(name=SESSION_COOKIE, scheme_name="PlanXSession", auto_error=False)),
]


def auth_settings(request: Request) -> Settings:
    return cast(Settings, request.app.state.settings)


def session_secret(request: Request) -> str:
    return cast(str, request.app.state.session_secret)


def google_provider(request: Request) -> GoogleProvider:
    provider = cast("GoogleProvider | None", request.app.state.google_provider)
    if provider is None:
        raise APIError(503, "google_not_configured", "Google sign-in is not configured.")
    return provider


def require_origin(request: Request) -> None:
    if request.headers.get("origin") not in auth_settings(request).cors_origins:
        raise APIError(403, "invalid_origin", "This request must come from the PlanX web origin.")


async def require_json_origin(request: Request) -> None:
    require_origin(request)
    media_type = request.headers.get("content-type", "").partition(";")[0].strip().lower()
    if media_type != "application/json":
        raise APIError(415, "unsupported_media_type", "Send an application/json request.")


async def enforce_auth_rate_limit(request: Request) -> None:
    is_session_read = request.url.path in {"/api/v1/auth/me", "/api/v1/auth/providers"}
    limiter = cast(
        RateLimiter,
        request.app.state.auth_read_limiter if is_session_read else request.app.state.auth_limiter,
    )
    allowed, retry_after = limiter.check(request.client.host if request.client else "unknown")
    if not allowed:
        raise HTTPException(status_code=429, headers={"Retry-After": str(retry_after)})


async def get_current_session(
    request: Request,
    db: DBSession,
    token: SessionToken,
    x_csrf_token: Annotated[str | None, Header()] = None,
) -> SignedIn:
    if token is None or len(token) != 43:
        raise service.unauthorized()
    if request.method not in {"GET", "HEAD", "OPTIONS"}:
        require_origin(request)
        service.validate_csrf(token, x_csrf_token, session_secret(request))
    return await service.authenticate(db, token)


CurrentSession = Annotated[SignedIn, Depends(get_current_session)]


async def get_current_user(current: CurrentSession) -> User:
    return current.user


CurrentUser = Annotated[User, Depends(get_current_user)]

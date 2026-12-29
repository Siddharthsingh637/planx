from datetime import UTC, datetime
from math import ceil
from typing import Annotated

from fastapi import APIRouter, Depends, Query, Request, Response
from fastapi.responses import RedirectResponse
from pydantic import BaseModel

from app.core.errors import APIError, ErrorResponse, handle_api_error
from app.modules.auth import service
from app.modules.auth.dependencies import (
    GOOGLE_STATE_COOKIE,
    SESSION_COOKIE,
    CurrentSession,
    DBSession,
    auth_settings,
    enforce_auth_rate_limit,
    google_provider,
    require_json_origin,
    session_secret,
)
from app.modules.auth.oauth import (
    GOOGLE_STATE_SECONDS,
    GoogleProvider,
    begin_google,
    complete_google,
)
from app.modules.auth.schemas import (
    AuthSession,
    GoogleCallbackQuery,
    GoogleIntent,
    LoginRequest,
    SignupRequest,
)

ERROR = {"model": ErrorResponse}
router = APIRouter(
    prefix="/api/v1/auth",
    tags=["auth"],
    dependencies=[Depends(enforce_auth_rate_limit)],
    responses={429: ERROR},
)


def _set_session_cookie(response: Response, signed_in: service.SignedIn) -> None:
    response.set_cookie(
        SESSION_COOKIE,
        signed_in.token,
        max_age=max(
            0, ceil((signed_in.session.absolute_expires_at - datetime.now(UTC)).total_seconds())
        ),
        secure=True,
        httponly=True,
        samesite="lax",
    )


@router.post(
    "/signup",
    status_code=201,
    dependencies=[Depends(require_json_origin)],
    responses={403: ERROR, 409: ERROR, 415: ERROR, 422: ERROR},
)
async def signup(
    payload: SignupRequest, request: Request, response: Response, db: DBSession
) -> AuthSession:
    signed_in = await service.signup(
        db, payload, auth_settings(request).default_timezone, request.headers.get("user-agent")
    )
    _set_session_cookie(response, signed_in)
    return signed_in.response(session_secret(request))


@router.post(
    "/login",
    dependencies=[Depends(require_json_origin)],
    responses={401: ERROR, 403: ERROR, 415: ERROR, 422: ERROR},
)
async def login(
    payload: LoginRequest, request: Request, response: Response, db: DBSession
) -> AuthSession:
    signed_in = await service.login(db, payload, request.headers.get("user-agent"))
    _set_session_cookie(response, signed_in)
    return signed_in.response(session_secret(request))


@router.get("/me", responses={401: ERROR, 422: ERROR})
async def me(request: Request, current: CurrentSession) -> AuthSession:
    return current.response(session_secret(request))


@router.post("/session/rotate", responses={401: ERROR, 403: ERROR, 422: ERROR})
async def rotate(
    request: Request, response: Response, db: DBSession, current: CurrentSession
) -> AuthSession:
    rotated = await service.rotate(db, current, request.headers.get("user-agent"))
    _set_session_cookie(response, rotated)
    return rotated.response(session_secret(request))


@router.post("/logout", status_code=204, responses={401: ERROR, 403: ERROR, 422: ERROR})
async def logout(db: DBSession, current: CurrentSession) -> Response:
    await service.logout(db, current)
    response = Response(status_code=204)
    response.delete_cookie(SESSION_COOKIE, secure=True, httponly=True, samesite="lax")
    return response


@router.get(
    "/google/start",
    status_code=302,
    response_class=RedirectResponse,
    responses={422: ERROR, 502: ERROR, 503: ERROR},
)
async def google_start(
    request: Request,
    provider: Annotated[GoogleProvider, Depends(google_provider)],
    intent: GoogleIntent = "login",
) -> RedirectResponse:
    url, cookie = await begin_google(provider, session_secret(request), intent)
    response = RedirectResponse(url, status_code=302)
    response.set_cookie(
        GOOGLE_STATE_COOKIE,
        cookie,
        max_age=GOOGLE_STATE_SECONDS,
        secure=True,
        httponly=True,
        samesite="lax",
    )
    return response


@router.get(
    "/google/callback",
    status_code=302,
    response_class=RedirectResponse,
    responses={400: ERROR, 401: ERROR, 409: ERROR, 422: ERROR, 502: ERROR, 503: ERROR},
)
async def google_callback(
    request: Request,
    query: Annotated[GoogleCallbackQuery, Query()],
    provider: Annotated[GoogleProvider, Depends(google_provider)],
    db: DBSession,
) -> Response:
    settings = auth_settings(request)
    response: Response
    try:
        identity, intent = await complete_google(
            provider, session_secret(request), request.cookies.get(GOOGLE_STATE_COOKIE), query
        )
        signed_in = await service.sign_in_with_google(
            db, identity, settings.default_timezone, request.headers.get("user-agent")
        )
        path = "/studio" if intent == "signup" else "/dashboard"
        response = RedirectResponse(f"{settings.cors_origins[0]}{path}", status_code=302)
        _set_session_cookie(response, signed_in)
    except APIError as exc:
        if "text/html" in request.headers.get("accept", "").lower():
            response = RedirectResponse(
                f"{settings.cors_origins[0]}/login?google_error={exc.code}", status_code=302
            )
        else:
            response = await handle_api_error(request, exc)

    response.delete_cookie(GOOGLE_STATE_COOKIE, secure=True, httponly=True, samesite="lax")
    return response


class AuthProviders(BaseModel):
    google: bool
    planner: bool
    assistant: bool
    live: bool


@router.get("/providers")
async def auth_providers(request: Request) -> AuthProviders:
    settings = auth_settings(request)
    return AuthProviders(
        google=request.app.state.google_provider is not None,
        planner=bool(
            settings.openrouter_api_key.get_secret_value() and settings.openrouter_model_planner
        ),
        assistant=bool(
            settings.openrouter_api_key.get_secret_value() and settings.openrouter_model_assistant
        ),
        live=bool(settings.gemini_api_key and settings.gemini_live_model),
    )

import logging
from secrets import compare_digest, token_urlsafe
from typing import Protocol

from authlib.integrations.base_client.errors import OAuthError
from authlib.integrations.starlette_client import OAuth, StarletteOAuth2App
from httpx import HTTPError
from itsdangerous import BadData, URLSafeTimedSerializer
from pydantic import ValidationError

from app.core.config import Settings
from app.core.errors import APIError
from app.modules.auth.schemas import (
    GoogleAttempt,
    GoogleCallbackQuery,
    GoogleIdentity,
    GoogleIntent,
)

GOOGLE_STATE_SECONDS = 300


class GoogleProvider(Protocol):
    async def authorization_url(self, attempt: GoogleAttempt) -> str: ...

    async def exchange(self, code: str, attempt: GoogleAttempt) -> GoogleIdentity: ...


class GoogleOIDCProvider:
    def __init__(self, client: StarletteOAuth2App, redirect_uri: str) -> None:
        client_id = client.client_id
        if not client_id:
            raise ValueError("Google OAuth client ID is required")
        self._client = client
        self._client_id = client_id
        self._redirect_uri = redirect_uri

    async def authorization_url(self, attempt: GoogleAttempt) -> str:
        try:
            authorization = await self._client.create_authorization_url(
                self._redirect_uri,
                state=attempt.state,
                nonce=attempt.nonce,
                code_verifier=attempt.code_verifier,
            )
            url = authorization.get("url")
        except (HTTPError, OAuthError, ValueError, RuntimeError):
            raise APIError(
                502, "google_unavailable", "Google sign-in is temporarily unavailable."
            ) from None
        if not isinstance(url, str):
            raise APIError(502, "google_unavailable", "Google sign-in is temporarily unavailable.")
        return url

    async def exchange(self, code: str, attempt: GoogleAttempt) -> GoogleIdentity:
        try:
            token = await self._client.fetch_access_token(
                self._redirect_uri, code=code, code_verifier=attempt.code_verifier
            )
            claims = await self._client.parse_id_token(
                token,
                nonce=attempt.nonce,
                claims_options={
                    "iss": {
                        "essential": True,
                        "values": ["https://accounts.google.com", "accounts.google.com"],
                    },
                    "aud": {"essential": True, "value": self._client_id},
                    "nonce": {"essential": True},
                },
                leeway=0,
            )
            return GoogleIdentity.model_validate(claims)
        except HTTPError:
            raise APIError(
                502, "google_unavailable", "Google sign-in is temporarily unavailable."
            ) from None
        except (OAuthError, ValidationError, ValueError, TypeError):
            raise APIError(
                401, "google_sign_in_failed", "Google sign-in could not be verified."
            ) from None


def build_google_provider(settings: Settings) -> GoogleProvider | None:
    client_secret = settings.oauth_google_client_secret.get_secret_value()
    if not settings.oauth_google_client_id or not client_secret:
        return None

    # Authlib's OAuth debug output can contain the verifier.
    logging.getLogger("authlib.integrations.base_client.sync_app").setLevel(logging.INFO)
    client = OAuth().register(
        "google",
        client_id=settings.oauth_google_client_id,
        client_secret=client_secret,
        server_metadata_url="https://accounts.google.com/.well-known/openid-configuration",
        client_kwargs={
            "scope": "openid email profile",
            "code_challenge_method": "S256",
            "timeout": 10.0,
        },
    )
    if not isinstance(client, StarletteOAuth2App):
        raise RuntimeError("Google OAuth client initialization failed")
    return GoogleOIDCProvider(client, str(settings.oauth_google_redirect_uri))


def _state_serializer(secret: str) -> URLSafeTimedSerializer:
    return URLSafeTimedSerializer(secret, salt="planx-google-oauth-state")


async def begin_google(
    provider: GoogleProvider, secret: str, intent: GoogleIntent
) -> tuple[str, str]:
    attempt = GoogleAttempt(
        state=token_urlsafe(32),
        code_verifier=token_urlsafe(48),
        nonce=token_urlsafe(32),
        intent=intent,
    )
    url = await provider.authorization_url(attempt)
    cookie = _state_serializer(secret).dumps(attempt.model_dump())
    return url, cookie


async def complete_google(
    provider: GoogleProvider, secret: str, cookie: str | None, query: GoogleCallbackQuery
) -> tuple[GoogleIdentity, GoogleIntent]:
    try:
        attempt = GoogleAttempt.model_validate(
            _state_serializer(secret).loads(cookie or "", max_age=GOOGLE_STATE_SECONDS)
        )
    except (BadData, ValidationError):
        raise APIError(400, "invalid_google_state", "Restart Google sign-in to continue.") from None

    if not query.state or not compare_digest(query.state.encode(), attempt.state.encode()):
        raise APIError(400, "invalid_google_state", "Restart Google sign-in to continue.")
    if query.error or not query.code:
        raise APIError(400, "google_sign_in_cancelled", "Google sign-in was cancelled or failed.")
    return await provider.exchange(query.code, attempt), attempt.intent

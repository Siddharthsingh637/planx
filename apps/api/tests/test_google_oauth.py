from base64 import urlsafe_b64encode
from datetime import UTC, datetime
from hashlib import sha256
from urllib.parse import parse_qs, urlsplit

import pytest
from authlib.integrations.starlette_client import OAuth, StarletteOAuth2App
from httpx import MockTransport, Request, Response
from joserfc import jwt
from joserfc.jwk import RSAKey

from app.core.errors import APIError
from app.modules.auth.oauth import GoogleOIDCProvider, begin_google, complete_google
from app.modules.auth.schemas import GoogleCallbackQuery

ISSUER = "https://accounts.google.com"
CLIENT_ID = "test-client.apps.googleusercontent.com"
CALLBACK = "http://localhost:8000/api/v1/auth/google/callback"


@pytest.mark.parametrize("invalid", [None, "nonce", "audience", "expiry", "issuer", "signature"])
async def test_google_oidc_exchanges_pkce_and_validates_id_token(invalid: str | None) -> None:
    signing_key = RSAKey.generate_key(2048, parameters={"kid": "test"})
    unknown_key = (
        RSAKey.generate_key(2048, parameters={"kid": "test"})
        if invalid == "signature"
        else signing_key
    )
    authorization_query: dict[str, list[str]] = {}

    def exchange(request: Request) -> Response:
        if request.url.path == "/.well-known/openid-configuration":
            return Response(
                200,
                json={
                    "issuer": ISSUER,
                    "authorization_endpoint": f"{ISSUER}/authorize",
                    "token_endpoint": f"{ISSUER}/token",
                    "jwks_uri": f"{ISSUER}/jwks",
                    "id_token_signing_alg_values_supported": ["RS256"],
                },
            )
        if request.url.path == "/jwks":
            return Response(200, json={"keys": [signing_key.as_dict()]})
        assert request.url.path == "/token"
        form = parse_qs(request.content.decode())
        assert form["code"] == ["test-code"]
        assert form["redirect_uri"] == [CALLBACK]
        verifier = form["code_verifier"][0]
        challenge = urlsafe_b64encode(sha256(verifier.encode()).digest()).rstrip(b"=").decode()
        assert authorization_query["code_challenge"] == [challenge]
        now = int(datetime.now(UTC).timestamp())
        token = jwt.encode(
            {"alg": "RS256", "kid": "test"},
            {
                "iss": "https://wrong.test" if invalid == "issuer" else ISSUER,
                "sub": "test-google-subject",
                "aud": "wrong-client" if invalid == "audience" else CLIENT_ID,
                "iat": now - 90,
                "exp": now - 60 if invalid == "expiry" else now + 300,
                "nonce": "wrong-nonce" if invalid == "nonce" else authorization_query["nonce"][0],
                "email": "learner@example.com",
                "email_verified": True,
            },
            unknown_key,
        )
        return Response(
            200, json={"id_token": token, "access_token": "test-access", "token_type": "Bearer"}
        )

    client = OAuth().register(
        "google",
        client_id=CLIENT_ID,
        client_secret="test-client-secret",
        server_metadata_url=f"{ISSUER}/.well-known/openid-configuration",
        client_kwargs={
            "scope": "openid email profile",
            "code_challenge_method": "S256",
            "transport": MockTransport(exchange),
        },
    )
    assert isinstance(client, StarletteOAuth2App)
    provider = GoogleOIDCProvider(client, CALLBACK)
    secret = "test-secret-used-only-in-oauth-tests"
    url, cookie = await begin_google(provider, secret, "login")
    authorization_query.update(parse_qs(urlsplit(url).query))
    assert authorization_query["code_challenge_method"] == ["S256"]
    assert authorization_query["redirect_uri"] == [CALLBACK]
    query = GoogleCallbackQuery(code="test-code", state=authorization_query["state"][0])

    if invalid is not None:
        with pytest.raises(APIError) as caught:
            await complete_google(provider, secret, cookie, query)
        assert caught.value.code == "google_sign_in_failed"
    else:
        identity, intent = await complete_google(provider, secret, cookie, query)
        assert identity.sub == "test-google-subject"
        assert identity.email == "learner@example.com"
        assert intent == "login"

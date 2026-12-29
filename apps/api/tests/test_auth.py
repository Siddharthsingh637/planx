import asyncio
from datetime import UTC, date, datetime, timedelta
from hashlib import sha256
from urllib.parse import parse_qs, urlsplit
from uuid import UUID

import pytest
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient, Response
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncEngine, async_sessionmaker

from app.core.config import Settings
from app.main import create_app
from app.models import Plan, SessionRecord, User
from app.modules.auth import service
from app.modules.auth.dependencies import GOOGLE_STATE_COOKIE, SESSION_COOKIE
from app.modules.auth.schemas import GoogleAttempt, GoogleIdentity
from tests.conftest import API_ORIGIN, WEB_ORIGIN

AUTH = "/api/v1/auth"
USERS = "/api/v1/users/me"


async def signup(client: AsyncClient, email: str = "learner@example.com") -> Response:
    response = await client.post(
        f"{AUTH}/signup",
        json={"email": email, "display_name": "PlanX Learner", "password": "ab12!z"},
    )
    assert response.status_code == 201, response.text
    return response


def csrf(response: Response) -> dict[str, str]:
    return {"X-CSRF-Token": str(response.json()["csrf_token"])}


async def test_email_signup_and_login(auth_client: AsyncClient, test_database: AsyncEngine) -> None:
    created = await signup(auth_client, "Learner@Example.COM")
    data = created.json()
    assert data["user"]["email"] == "learner@example.com"
    assert data["user"]["timezone"] == "Asia/Kolkata"
    assert data["active_plan_id"] is None
    assert data["voice_settings"]["tts_enabled"] is True

    cookie = created.headers["Set-Cookie"]
    assert cookie.startswith(f"{SESSION_COOKIE}=")
    for attribute in ("Secure", "HttpOnly", "SameSite=lax", "Path=/", "Max-Age=604800"):
        assert attribute in cookie

    raw_token = auth_client.cookies[SESSION_COOKIE]
    factory = async_sessionmaker(test_database)
    async with factory() as db:
        user = await db.scalar(select(User))
        stored = await db.scalar(select(SessionRecord))
        assert user is not None and user.password_hash is not None
        assert user.password_hash.startswith("$argon2id$")
        assert stored is not None
        assert stored.token_hash == sha256(raw_token.encode()).hexdigest()
        assert stored.expires_at - stored.created_at == timedelta(minutes=30)
        assert stored.absolute_expires_at - stored.created_at == timedelta(days=7)

    duplicate = await auth_client.post(
        f"{AUTH}/signup",
        json={
            "email": "LEARNER@example.com",
            "display_name": "Other Learner",
            "password": "ab12!z",
        },
    )
    assert duplicate.status_code == 409
    auth_client.cookies.clear()
    for email in ("learner@example.com", "unknown@example.com"):
        wrong = await auth_client.post(f"{AUTH}/login", json={"email": email, "password": "wrong!"})
        assert wrong.status_code == 401
        assert wrong.json()["error"]["code"] == "invalid_credentials"

    signed_in = await auth_client.post(
        f"{AUTH}/login", json={"email": "LEARNER@example.com", "password": "ab12!z"}
    )
    assert signed_in.status_code == 200
    assert signed_in.json()["user"]["id"] == data["user"]["id"]
    assert auth_client.cookies[SESSION_COOKIE] != raw_token


async def test_rotation_revokes_old_cookie_and_preserves_absolute_expiry(
    auth_client: AsyncClient, test_database: AsyncEngine
) -> None:
    original = await signup(auth_client)
    old_token = auth_client.cookies[SESSION_COOKIE]
    rotated = await auth_client.post(f"{AUTH}/session/rotate", headers=csrf(original))
    assert rotated.status_code == 200
    assert rotated.json()["csrf_token"] != original.json()["csrf_token"]
    assert auth_client.cookies[SESSION_COOKIE] != old_token

    factory = async_sessionmaker(test_database)
    async with factory() as db:
        sessions = (
            await db.scalars(select(SessionRecord).order_by(SessionRecord.created_at))
        ).all()
        assert len(sessions) == 2
        assert sessions[0].absolute_expires_at == sessions[1].absolute_expires_at
        assert sessions[0].revoked_at is not None

    replay = await auth_client.get(
        f"{AUTH}/me", headers={"Cookie": f"{SESSION_COOKIE}={old_token}"}
    )
    assert replay.status_code == 401
    stale_csrf = await auth_client.post(f"{AUTH}/logout", headers=csrf(original))
    assert stale_csrf.status_code == 403
    logged_out = await auth_client.post(f"{AUTH}/logout", headers=csrf(rotated))
    assert logged_out.status_code == 204
    assert "Max-Age=0" in logged_out.headers["Set-Cookie"]
    assert (await auth_client.get(f"{AUTH}/me")).status_code == 401


async def test_concurrent_rotation_issues_one_replacement(
    auth_app: FastAPI, auth_client: AsyncClient
) -> None:
    original = await signup(auth_client)
    headers = {
        "Origin": WEB_ORIGIN,
        "Cookie": f"{SESSION_COOKIE}={auth_client.cookies[SESSION_COOKIE]}",
        **csrf(original),
    }
    async with AsyncClient(transport=ASGITransport(app=auth_app), base_url=API_ORIGIN) as client:
        first, second = await asyncio.gather(
            client.post(f"{AUTH}/session/rotate", headers=headers),
            client.post(f"{AUTH}/session/rotate", headers=headers),
        )
    assert sorted([first.status_code, second.status_code]) == [200, 401]


async def test_activity_slides_idle_expiry_up_to_absolute_limit(
    auth_client: AsyncClient, test_database: AsyncEngine, monkeypatch: pytest.MonkeyPatch
) -> None:
    observed = datetime.now(UTC)
    absolute = observed + timedelta(days=7)

    class Clock:
        @staticmethod
        def now(tz: object = None) -> datetime:
            return observed

    monkeypatch.setattr(service, "datetime", Clock)
    created = await signup(auth_client)
    assert datetime.fromisoformat(created.json()["expires_at"]) == observed + timedelta(minutes=30)
    observed += timedelta(minutes=29)
    first = await auth_client.get(f"{AUTH}/me")
    assert first.status_code == 200
    assert datetime.fromisoformat(first.json()["expires_at"]) == observed + timedelta(minutes=30)
    # Model a session kept active until the last ten minutes of its absolute lifetime.
    observed = absolute - timedelta(minutes=10)
    async with test_database.begin() as connection:
        await connection.execute(
            update(SessionRecord).values(expires_at=absolute - timedelta(minutes=5))
        )
    capped = await auth_client.get(f"{AUTH}/me")
    assert datetime.fromisoformat(capped.json()["expires_at"]) == absolute
    observed = absolute
    assert (await auth_client.get(f"{AUTH}/me")).status_code == 401


async def test_idle_expiry_and_origin_checks(
    auth_client: AsyncClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    observed = datetime.now(UTC)

    class Clock:
        @staticmethod
        def now(tz: object = None) -> datetime:
            return observed

    monkeypatch.setattr(service, "datetime", Clock)
    payload = {"email": "learner@example.com", "display_name": "PlanX Learner", "password": "short"}
    invalid_origin = await auth_client.post(
        f"{AUTH}/signup", json=payload, headers={"Origin": "https://other.test"}
    )
    assert invalid_origin.status_code == 403
    assert (await auth_client.post(f"{AUTH}/signup", json=payload)).status_code == 422
    created = await signup(auth_client)
    assert (await auth_client.patch(USERS, json={"display_name": "Blocked"})).status_code == 403
    foreign_origin = await auth_client.patch(
        USERS,
        json={"display_name": "Blocked"},
        headers={"Origin": "https://other.test", **csrf(created)},
    )
    assert foreign_origin.status_code == 403
    observed += timedelta(minutes=30)
    assert (await auth_client.get(f"{AUTH}/me")).status_code == 401


async def test_user_settings_and_plan_ownership(
    auth_app: FastAPI, auth_client: AsyncClient, test_database: AsyncEngine
) -> None:
    first = await signup(auth_client)
    async with AsyncClient(
        transport=ASGITransport(app=auth_app), base_url=API_ORIGIN, headers={"Origin": WEB_ORIGIN}
    ) as second_client:
        second = await signup(second_client, "other@example.com")
        second_id = UUID(second.json()["user"]["id"])
        factory = async_sessionmaker(test_database, expire_on_commit=False)
        async with factory.begin() as db:
            plan = Plan(
                user_id=second_id,
                title="DSA",
                track="dsa",
                skill_level="beginner",
                duration_days=7,
                weekday_minutes=60,
                weekend_minutes=60,
                start_date=date(2026, 12, 25),
                end_date=date(2026, 12, 31),
            )
            db.add(plan)

        denied = await auth_client.put(
            f"{USERS}/active-plan", json={"plan_id": str(plan.id)}, headers=csrf(first)
        )
        assert denied.status_code == 404
        allowed = await second_client.put(
            f"{USERS}/active-plan", json={"plan_id": str(plan.id)}, headers=csrf(second)
        )
        assert allowed.json() == {"active_plan_id": str(plan.id)}
        invalid_email = await auth_client.patch(
            USERS, json={"email": "new@example.com"}, headers=csrf(first)
        )
        assert invalid_email.status_code == 422
        invalid_timezone = await auth_client.patch(
            USERS, json={"timezone": "January"}, headers=csrf(first)
        )
        assert invalid_timezone.status_code == 422
        profile = await auth_client.patch(
            USERS, json={"display_name": "Updated Learner", "timezone": "UTC"}, headers=csrf(first)
        )
        assert profile.json()["user"]["email"] == "learner@example.com"
        settings = await auth_client.patch(
            f"{USERS}/voice-settings",
            json={"tts_enabled": False, "speech_rate": 0.75, "selected_voice_name": "Test Voice"},
            headers=csrf(first),
        )
        assert settings.json()["voice_settings"]["speech_rate"] == 0.75
        cleared = await auth_client.patch(
            f"{USERS}/voice-settings", json={"selected_voice_name": None}, headers=csrf(first)
        )
        assert cleared.json()["voice_settings"]["selected_voice_name"] is None
        other = (await second_client.get(f"{AUTH}/me")).json()
        assert other["user"]["display_name"] == "PlanX Learner"
        assert other["voice_settings"]["tts_enabled"] is True
        assert other["active_plan_id"] == str(plan.id)


class FakeGoogle:
    email = "learner@example.com"
    subject = "test-google-subject"

    async def authorization_url(self, attempt: GoogleAttempt) -> str:
        return f"https://accounts.google.com/test?state={attempt.state}"

    async def exchange(self, code: str, attempt: GoogleAttempt) -> GoogleIdentity:
        assert code == "fake-code"
        return GoogleIdentity(sub=self.subject, email=self.email, email_verified=True)


async def test_google_state_email_conflict_and_subject_login(
    auth_app: FastAPI, auth_client: AsyncClient
) -> None:
    provider = FakeGoogle()
    auth_app.state.google_provider = provider
    await signup(auth_client)
    auth_client.cookies.clear()

    async def start() -> str:
        response = await auth_client.get(f"{AUTH}/google/start?intent=signup")
        assert response.status_code == 302
        assert GOOGLE_STATE_COOKIE in auth_client.cookies
        return parse_qs(urlsplit(response.headers["location"]).query)["state"][0]

    await start()
    bad_state = await auth_client.get(f"{AUTH}/google/callback?state=wrong&code=fake-code")
    assert bad_state.status_code == 400
    assert GOOGLE_STATE_COOKIE not in auth_client.cookies
    state = await start()
    collision = await auth_client.get(f"{AUTH}/google/callback?state={state}&code=fake-code")
    assert collision.status_code == 409
    assert SESSION_COOKIE not in auth_client.cookies

    provider.email = "google-learner@example.com"
    state = await start()
    created = await auth_client.get(f"{AUTH}/google/callback?state={state}&code=fake-code")
    assert created.status_code == 302
    assert created.headers["location"] == f"{WEB_ORIGIN}/studio"
    me = (await auth_client.get(f"{AUTH}/me")).json()
    assert me["user"]["email"] == "google-learner@example.com"

    provider.email = "different@example.com"
    state = await start()
    signed_in = await auth_client.get(f"{AUTH}/google/callback?state={state}&code=fake-code")
    assert signed_in.status_code == 302
    async with AsyncClient(
        transport=ASGITransport(app=auth_app, client=("127.0.0.2", 1234)),
        base_url=API_ORIGIN,
        cookies=auth_client.cookies,
    ) as fresh_client:
        returning_user = (await fresh_client.get(f"{AUTH}/me")).json()["user"]
        assert returning_user["id"] == me["user"]["id"]
        assert returning_user["email"] == me["user"]["email"]


async def test_google_and_password_signup_cannot_share_email(
    auth_app: FastAPI, auth_client: AsyncClient
) -> None:
    provider = FakeGoogle()
    auth_app.state.google_provider = provider

    async def callback() -> Response:
        start = await auth_client.get(f"{AUTH}/google/start")
        state = parse_qs(urlsplit(start.headers["location"]).query)["state"][0]
        return await auth_client.get(
            f"{AUTH}/google/callback?state={state}&code=fake-code", headers={"Accept": "text/html"}
        )

    assert (await callback()).headers["location"] == f"{WEB_ORIGIN}/dashboard"
    auth_client.cookies.clear()
    duplicate = await auth_client.post(
        f"{AUTH}/signup",
        json={
            "email": "LEARNER@example.com",
            "display_name": "Other Learner",
            "password": "ab12!z",
        },
    )
    assert duplicate.status_code == 409
    assert SESSION_COOKIE not in auth_client.cookies

    # A different Google identity also cannot claim an existing email.
    await signup(auth_client, "second@example.com")
    auth_client.cookies.clear()
    provider.email = "SECOND@example.com"
    provider.subject = "another-subject"
    conflict = await callback()
    assert conflict.headers["location"] == f"{WEB_ORIGIN}/login?google_error=email_conflict"
    assert SESSION_COOKIE not in auth_client.cookies
    assert GOOGLE_STATE_COOKIE not in auth_client.cookies


async def test_concurrent_google_and_password_signup(
    auth_app: FastAPI, auth_client: AsyncClient, test_database: AsyncEngine
) -> None:
    auth_app.state.google_provider = FakeGoogle()
    start = await auth_client.get(f"{AUTH}/google/start")
    state = parse_qs(urlsplit(start.headers["location"]).query)["state"][0]
    async with AsyncClient(
        transport=ASGITransport(app=auth_app), base_url=API_ORIGIN, headers={"Origin": WEB_ORIGIN}
    ) as password_client:
        google, password = await asyncio.gather(
            auth_client.get(f"{AUTH}/google/callback?state={state}&code=fake-code"),
            password_client.post(
                f"{AUTH}/signup",
                json={
                    "email": "LEARNER@example.com",
                    "display_name": "PlanX Learner",
                    "password": "ab12!z",
                },
            ),
        )
        assert (google.status_code, password.status_code) in {(302, 409), (409, 201)}
        assert (SESSION_COOKIE in auth_client.cookies) != (
            SESSION_COOKIE in password_client.cookies
        )
    async with async_sessionmaker(test_database)() as db:
        emails = (await db.scalars(select(User.email))).all()
        assert emails == ["learner@example.com"]


async def test_auth_rate_limit_and_unconfigured_google() -> None:
    application = create_app(Settings(_env_file=None))
    async with AsyncClient(transport=ASGITransport(app=application), base_url=API_ORIGIN) as client:
        for _ in range(10):
            response = await client.get(f"{AUTH}/google/start")
            assert response.status_code == 503
            assert response.json()["error"]["code"] == "google_not_configured"
        blocked = await client.get(f"{AUTH}/google/start")
        assert blocked.status_code == 429
        assert blocked.headers["Retry-After"] == "60"

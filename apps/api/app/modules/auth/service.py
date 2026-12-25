from dataclasses import dataclass, field
from datetime import UTC, datetime, timedelta
from functools import lru_cache
from hashlib import sha256
from hmac import digest
from secrets import compare_digest, token_urlsafe
from urllib.parse import urlsplit

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError
from sqlalchemy.ext.asyncio import AsyncSession
from starlette.concurrency import run_in_threadpool

from app.core.errors import APIError
from app.models import SessionRecord, User
from app.modules.auth import repository
from app.modules.auth.schemas import AuthSession, GoogleIdentity, LoginRequest, SignupRequest
from app.modules.users.schemas import UserProfile, VoiceSettings

ABSOLUTE_LIFETIME = timedelta(days=7)
IDLE_LIFETIME = timedelta(minutes=30)
password_hasher = PasswordHasher()


@dataclass(frozen=True)
class SignedIn:
    user: User
    session: SessionRecord
    token: str = field(repr=False)

    def response(self, secret: str) -> AuthSession:
        return AuthSession(
            user=UserProfile.model_validate(self.user),
            active_plan_id=self.user.active_plan_id,
            voice_settings=VoiceSettings.model_validate(self.user),
            expires_at=self.session.expires_at,
            csrf_token=csrf_token(self.token, secret),
        )


def csrf_token(token: str, secret: str) -> str:
    return digest(secret.encode(), f"planx-csrf:{token}".encode(), "sha256").hex()


def validate_csrf(token: str, submitted: str | None, secret: str) -> None:
    if submitted is None or not compare_digest(
        submitted.encode(), csrf_token(token, secret).encode()
    ):
        raise APIError(403, "invalid_csrf_token", "A valid CSRF token is required.")


def unauthorized() -> APIError:
    return APIError(401, "authentication_required", "Sign in to continue.")


def _token_hash(token: str) -> str:
    return sha256(token.encode()).hexdigest()


@lru_cache(maxsize=1)
def _dummy_password_hash() -> str:
    return password_hasher.hash(token_urlsafe(32))


def _verify_password(password: str, stored: str | None) -> bool:
    try:
        verified = password_hasher.verify(stored or _dummy_password_hash(), password)
    except (VerificationError, InvalidHashError):
        return False
    return verified and stored is not None


async def _issue_session(
    db: AsyncSession,
    user: User,
    user_agent: str | None,
    absolute_expiry: datetime | None = None,
) -> SignedIn:
    now = datetime.now(UTC)
    token = token_urlsafe(32)
    absolute_expiry = absolute_expiry or now + ABSOLUTE_LIFETIME
    if absolute_expiry <= now:
        raise unauthorized()
    session = SessionRecord(
        user_id=user.id,
        token_hash=_token_hash(token),
        expires_at=min(now + IDLE_LIFETIME, absolute_expiry),
        absolute_expires_at=absolute_expiry,
        user_agent=user_agent[:512] if user_agent else None,
        created_at=now,
    )
    await repository.store_session(db, session)
    return SignedIn(user, session, token)


async def signup(
    db: AsyncSession, payload: SignupRequest, timezone: str, user_agent: str | None
) -> SignedIn:
    password_hash = await run_in_threadpool(
        password_hasher.hash, payload.password.get_secret_value()
    )
    async with db.begin():
        user = await repository.insert_user(
            db,
            email=payload.email.lower(),
            display_name=payload.display_name,
            timezone=payload.timezone or timezone,
            password_hash=password_hash,
        )
        if user is None:
            raise APIError(409, "email_conflict", "An account with that email already exists.")
        return await _issue_session(db, user, user_agent)


async def login(db: AsyncSession, payload: LoginRequest, user_agent: str | None) -> SignedIn:
    async with db.begin():
        user = await repository.find_by_email(db, payload.email)
        stored = user.password_hash if user is not None else None
    password = payload.password.get_secret_value()
    if not await run_in_threadpool(_verify_password, password, stored) or user is None:
        raise APIError(401, "invalid_credentials", "The email or password is incorrect.")
    async with db.begin():
        if stored is not None and password_hasher.check_needs_rehash(stored):
            user.password_hash = await run_in_threadpool(password_hasher.hash, password)
        return await _issue_session(db, user, user_agent)


async def sign_in_with_google(
    db: AsyncSession, identity: GoogleIdentity, timezone: str, user_agent: str | None
) -> SignedIn:
    async with db.begin():
        await repository.lock_google_subject(db, identity.sub)
        user = await repository.find_google_user(db, identity.sub)
        if user is not None:
            return await _issue_session(db, user, user_agent)

        name = (identity.name or "").strip()[:100]
        picture = identity.picture
        if picture and (len(picture) > 2048 or urlsplit(picture).scheme != "https"):
            picture = None
        user = await repository.insert_user(
            db,
            email=identity.email.lower(),
            display_name=name if len(name) >= 2 else "Learner",
            timezone=timezone,
            avatar_url=picture,
        )
        if user is None:
            raise APIError(
                409,
                "email_conflict",
                "An account with that email already exists. Sign in to it directly.",
            )
        repository.add_google_account(db, user.id, identity.sub)
        return await _issue_session(db, user, user_agent)


async def authenticate(db: AsyncSession, token: str) -> SignedIn:
    now = datetime.now(UTC)
    async with db.begin():
        session = await repository.refresh_session(db, _token_hash(token), now, now + IDLE_LIFETIME)
        if session is None:
            raise unauthorized()
        user = await repository.get_user(db, session.user_id)
        if user is None:
            raise unauthorized()
        return SignedIn(user, session, token)


async def rotate(db: AsyncSession, current: SignedIn, user_agent: str | None) -> SignedIn:
    async with db.begin():
        if not await repository.revoke_session(
            db, current.session.id, current.user.id, datetime.now(UTC)
        ):
            raise unauthorized()
        return await _issue_session(
            db, current.user, user_agent, current.session.absolute_expires_at
        )


async def logout(db: AsyncSession, current: SignedIn) -> None:
    async with db.begin():
        await repository.revoke_session(db, current.session.id, current.user.id, datetime.now(UTC))

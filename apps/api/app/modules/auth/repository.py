from datetime import datetime
from uuid import UUID

from sqlalchemy import func, select, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import OAuthAccount, SessionRecord, User


async def find_by_email(db: AsyncSession, email: str) -> User | None:
    return await db.scalar(select(User).where(func.lower(User.email) == func.lower(email)))


async def insert_user(
    db: AsyncSession,
    *,
    email: str,
    display_name: str,
    timezone: str,
    password_hash: str | None = None,
    avatar_url: str | None = None,
) -> User | None:
    statement = (
        insert(User)
        .values(
            email=email,
            display_name=display_name,
            timezone=timezone,
            password_hash=password_hash,
            avatar_url=avatar_url,
        )
        .on_conflict_do_nothing()
        .returning(User)
    )
    return await db.scalar(statement)


async def lock_google_subject(db: AsyncSession, subject: str) -> None:
    # Keep simultaneous first logins for the same external identity in order.
    await db.execute(
        select(func.pg_advisory_xact_lock(func.hashtextextended(f"google:{subject}", 0)))
    )


async def find_google_user(db: AsyncSession, subject: str) -> User | None:
    return await db.scalar(
        select(User)
        .join(OAuthAccount, OAuthAccount.user_id == User.id)
        .where(OAuthAccount.provider == "google", OAuthAccount.provider_user_id == subject)
    )


def add_google_account(db: AsyncSession, user_id: UUID, subject: str) -> None:
    db.add(OAuthAccount(user_id=user_id, provider="google", provider_user_id=subject))


async def refresh_session(
    db: AsyncSession, digest: str, now: datetime, idle_expires_at: datetime
) -> SessionRecord | None:
    return await db.scalar(
        update(SessionRecord)
        .where(
            SessionRecord.token_hash == digest,
            SessionRecord.revoked_at.is_(None),
            SessionRecord.expires_at > now,
            SessionRecord.absolute_expires_at > now,
        )
        .values(
            expires_at=func.greatest(
                SessionRecord.expires_at,
                func.least(SessionRecord.absolute_expires_at, idle_expires_at),
            )
        )
        .returning(SessionRecord)
    )


async def get_user(db: AsyncSession, user_id: UUID) -> User | None:
    return await db.get(User, user_id)


async def store_session(db: AsyncSession, session: SessionRecord) -> None:
    db.add(session)
    await db.flush()


async def revoke_session(db: AsyncSession, session_id: UUID, user_id: UUID, now: datetime) -> bool:
    return (
        await db.scalar(
            update(SessionRecord)
            .where(
                SessionRecord.id == session_id,
                SessionRecord.user_id == user_id,
                SessionRecord.revoked_at.is_(None),
                SessionRecord.expires_at > now,
                SessionRecord.absolute_expires_at > now,
            )
            .values(revoked_at=now)
            .returning(SessionRecord.id)
        )
        is not None
    )

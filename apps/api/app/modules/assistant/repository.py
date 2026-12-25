from collections.abc import Sequence
from uuid import UUID

from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import AssistantMessage, DSACatalogTopic


async def history(db: AsyncSession, user: UUID, limit: int) -> Sequence[AssistantMessage]:
    return (
        await db.scalars(
            select(AssistantMessage)
            .where(
                AssistantMessage.user_id == user, AssistantMessage.role.in_(("assistant", "user"))
            )
            .order_by(AssistantMessage.created_at.desc(), AssistantMessage.id.desc())
            .limit(limit)
        )
    ).all()


async def find_message(db: AsyncSession, user: UUID, message_id: UUID) -> AssistantMessage | None:
    return await db.scalar(
        select(AssistantMessage)
        .where(
            AssistantMessage.id == message_id,
            AssistantMessage.user_id == user,
        )
        .with_for_update()
    )


async def clear(db: AsyncSession, user: UUID) -> None:
    await db.execute(delete(AssistantMessage).where(AssistantMessage.user_id == user))


async def topic(db: AsyncSession, title: str) -> DSACatalogTopic | None:
    return await db.scalar(
        select(DSACatalogTopic).where(DSACatalogTopic.title.ilike(title)).limit(1)
    )

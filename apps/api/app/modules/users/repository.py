from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Plan, User


async def lock_user(db: AsyncSession, user_id: UUID) -> User | None:
    return await db.scalar(
        select(User)
        .where(User.id == user_id)
        .with_for_update()
        .execution_options(populate_existing=True)
    )


async def lock_owned_plan(db: AsyncSession, user_id: UUID, plan_id: UUID) -> Plan | None:
    return await db.scalar(
        select(Plan).where(Plan.user_id == user_id, Plan.id == plan_id).with_for_update()
    )

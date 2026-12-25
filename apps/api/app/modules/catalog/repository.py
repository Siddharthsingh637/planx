from collections.abc import Sequence

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import DSACatalogTopic


async def list_topics(db: AsyncSession) -> Sequence[DSACatalogTopic]:
    return (await db.scalars(select(DSACatalogTopic).order_by(DSACatalogTopic.sort_order))).all()

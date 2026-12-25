from uuid import UUID

from pydantic import BaseModel, ConfigDict
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.catalog import repository


class Topic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    slug: str
    title: str
    category: str
    difficulty: str
    estimated_minutes: int
    notes: str


class TopicsResponse(BaseModel):
    topics: list[Topic]


async def topics(db: AsyncSession) -> TopicsResponse:
    async with db.begin():
        rows = await repository.list_topics(db)
        return TopicsResponse(topics=[Topic.model_validate(row) for row in rows])

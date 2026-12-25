from fastapi import APIRouter

from app.modules.auth.dependencies import CurrentUser, DBSession
from app.modules.catalog import service
from app.modules.catalog.service import TopicsResponse

router = APIRouter(prefix="/api/v1/dsa", tags=["dsa-catalog"])


@router.get("/topics")
async def topics(db: DBSession, user: CurrentUser) -> TopicsResponse:
    return await service.topics(db)

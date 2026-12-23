from datetime import UTC, datetime
from typing import Literal

from fastapi import APIRouter
from pydantic import BaseModel

from app.core.config import get_settings

router = APIRouter(tags=["system"])


class HealthResponse(BaseModel):
    """Health check response schema."""

    status: Literal["ok"]
    service: str
    version: str
    environment: str
    timezone: str
    timestamp: datetime


@router.get("/health", response_model=HealthResponse, operation_id="getHealth")
async def get_health() -> HealthResponse:
    """Return service liveness metadata."""
    settings = get_settings()
    return HealthResponse(
        status="ok",
        service="planx-api",
        version=settings.app_version,
        environment=settings.environment,
        timezone=settings.default_timezone,
        timestamp=datetime.now(UTC),
    )

import asyncio
from datetime import UTC, datetime
from typing import Annotated, Literal, cast

from fastapi import APIRouter, Depends, Request
from pydantic import BaseModel
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings
from app.core.database import get_database_schema_heads, get_db_session
from app.core.errors import APIError, ErrorResponse

router = APIRouter(tags=["system"])


class HealthResponse(BaseModel):
    """Health check response schema."""

    status: Literal["ok"]
    service: str
    version: str
    environment: str
    timezone: str
    timestamp: datetime


class ReadyResponse(BaseModel):
    status: Literal["ready"]


@router.get("/health", response_model=HealthResponse, operation_id="getHealth")
async def get_health(request: Request) -> HealthResponse:
    """Return service liveness metadata."""
    settings = cast(Settings, request.app.state.settings)
    return HealthResponse(
        status="ok",
        service="planx-api",
        version=settings.app_version,
        environment=settings.environment,
        timezone=settings.default_timezone,
        timestamp=datetime.now(UTC),
    )


@router.get(
    "/ready",
    response_model=ReadyResponse,
    responses={503: {"model": ErrorResponse}},
    operation_id="getReady",
)
async def get_ready(
    request: Request, session: Annotated[AsyncSession, Depends(get_db_session)]
) -> ReadyResponse:
    """Report readiness once PostgreSQL is reachable and on the required schema."""
    settings = cast(Settings, request.app.state.settings)
    expected = cast("frozenset[str]", request.app.state.required_schema_heads)
    try:
        async with asyncio.timeout(settings.readiness_timeout_seconds):
            actual = await get_database_schema_heads(session)
    except (SQLAlchemyError, OSError, TimeoutError):
        raise APIError(503, "database_unavailable", "The database is not available.") from None

    if actual != expected:
        raise APIError(503, "schema_not_ready", "The database schema is not ready.")
    return ReadyResponse(status="ready")

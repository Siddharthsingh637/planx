from typing import Annotated, Any
from uuid import UUID

from fastapi import APIRouter, Body, Query, Request, Response

from app.core.errors import ErrorResponse
from app.modules.assistant import service
from app.modules.assistant.schemas import (
    AssistantHistory,
    AssistantMessageView,
    AssistantTurn,
    ConfirmationDecision,
    ToolName,
    ToolResult,
    TurnResponse,
)
from app.modules.auth.dependencies import CurrentUser, DBSession, auth_settings

error = {"model": ErrorResponse}
router = APIRouter(
    prefix="/api/v1/assistant",
    tags=["assistant"],
    responses={
        401: error,
        403: error,
        404: error,
        409: error,
        422: error,
        429: error,
        502: error,
        503: error,
    },
)


@router.get("/messages")
async def history(
    db: DBSession, user: CurrentUser, limit: Annotated[int, Query(ge=1, le=100)] = 50
) -> AssistantHistory:
    return await service.list_messages(db, user, limit)


@router.post("/message")
async def message(
    payload: AssistantTurn, request: Request, db: DBSession, user: CurrentUser
) -> TurnResponse:
    return await service.send_turn(db, user, auth_settings(request), payload)


@router.post("/tools/{name}")
async def tool(
    name: ToolName, payload: Annotated[dict[str, Any], Body()], db: DBSession, user: CurrentUser
) -> ToolResult:
    return await service.call_tool(db, user, name, payload)


@router.post("/confirmations/{message_id}")
async def confirm(
    message_id: UUID,
    payload: ConfirmationDecision,
    db: DBSession,
    user: CurrentUser,
) -> AssistantMessageView:
    return await service.decide(db, user, message_id, payload)


@router.delete("/messages", status_code=204)
async def clear(db: DBSession, user: CurrentUser) -> Response:
    await service.clear_messages(db, user)
    return Response(status_code=204)

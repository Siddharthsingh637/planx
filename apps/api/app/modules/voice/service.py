from datetime import UTC, datetime, timedelta
from typing import Any
from uuid import UUID

import httpx
from pydantic import BaseModel, Field, ValidationError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings
from app.core.errors import APIError
from app.core.rate_limit import SlidingWindowRateLimiter
from app.models.roadmap import VoiceTokenGrant
from app.modules.assistant.service import SYSTEM, TOOLS

voice_limiter = SlidingWindowRateLimiter(max_requests=5, window_seconds=3600)
MAX_SECONDS = 180


class ProviderToken(BaseModel):
    name: str = Field(min_length=1, max_length=4096)


class VoiceTokenResponse(BaseModel):
    token: str
    model: str
    grant_id: UUID
    new_session_expires_at: datetime
    expires_at: datetime
    max_session_seconds: int
    tool_declarations: list[dict[str, Any]]
    system_instruction: str


async def mint_voice_token(db: AsyncSession, owner: UUID, settings: Settings) -> VoiceTokenResponse:
    if not settings.gemini_api_key or not settings.gemini_live_model:
        raise APIError(
            503, "voice_not_configured", "Live voice is not configured. Use the text assistant."
        )
    allowed, wait = voice_limiter.check(str(owner))
    if not allowed:
        raise APIError(
            429, "voice_rate_limited", f"Try requesting a voice session again in {wait} seconds."
        )
    now = datetime.now(UTC)
    deadline = now + timedelta(seconds=MAX_SECONDS)
    start_by = now + timedelta(seconds=30)
    model = "models/" + settings.gemini_live_model.removeprefix("models/")
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            response = await client.post(
                "https://generativelanguage.googleapis.com/v1beta/auth_tokens",
                headers={"x-goog-api-key": settings.gemini_api_key},
                json={
                    "uses": 1,
                    "expireTime": deadline.isoformat(),
                    "newSessionExpireTime": start_by.isoformat(),
                    "bidiGenerateContentSetup": {
                        "model": model,
                        "generationConfig": {"responseModalities": ["AUDIO"]},
                    },
                },
            )
            response.raise_for_status()
            token = ProviderToken.model_validate(response.json())
    except (httpx.HTTPError, ValidationError, ValueError):
        raise APIError(
            502, "voice_unavailable", "Live voice is unavailable. Use the text assistant."
        ) from None

    async with db.begin():
        grant = VoiceTokenGrant(
            user_id=owner,
            model=model,
            new_session_expires_at=start_by,
            expires_at=deadline,
            reserved_minutes=MAX_SECONDS // 60,
        )
        db.add(grant)
        await db.flush()
        return VoiceTokenResponse(
            token=token.name,
            model=model,
            grant_id=grant.id,
            new_session_expires_at=start_by,
            expires_at=deadline,
            max_session_seconds=MAX_SECONDS,
            tool_declarations=[
                {
                    "name": name,
                    "description": description,
                    "parametersJsonSchema": schema.model_json_schema(),
                }
                for name, (schema, description) in TOOLS.items()
            ],
            system_instruction=SYSTEM,
        )

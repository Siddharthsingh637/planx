import asyncio
import json
from datetime import UTC, datetime
from decimal import Decimal
from time import perf_counter
from typing import Any
from uuid import UUID

import httpx
from pydantic import BaseModel, Field, ValidationError
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings
from app.core.errors import APIError
from app.models import AIUsageLog

ENDPOINTS = {
    "plan_generation": "/api/v1/plans/generate/stream",
    "plan_regeneration": "/api/v1/plans/{plan_id}/regenerate-remaining",
    "draft_refinement": "/api/v1/plans/refine-draft",
    "assistant": "/api/v1/assistant/message",
    "voice_question": "/api/v1/voice/question",
}


def provider_schema(model: type[BaseModel]) -> dict[str, Any]:
    schema = model.model_json_schema()

    def close_objects(value: Any) -> None:
        if isinstance(value, dict):
            if value.get("type") == "object" and "properties" in value:
                value["additionalProperties"] = False
                value["required"] = list(value["properties"])
            for child in value.values():
                close_objects(child)
        elif isinstance(value, list):
            for child in value:
                close_objects(child)

    close_objects(schema)
    return schema


class FunctionCall(BaseModel):
    name: str
    arguments: str = Field(max_length=16_000)


class ToolCall(BaseModel):
    id: str = Field(max_length=256)
    type: str = "function"
    function: FunctionCall


class CompletionMessage(BaseModel):
    content: str | None = None
    tool_calls: list[ToolCall] | None = None


class CompletionChoice(BaseModel):
    message: CompletionMessage


class Usage(BaseModel):
    prompt_tokens: int = Field(ge=0)
    completion_tokens: int = Field(ge=0)
    total_tokens: int = Field(ge=0)
    cost: Decimal = Field(default=Decimal(0), ge=0)


class Completion(BaseModel):
    choices: list[CompletionChoice] = Field(min_length=1)
    model: str | None = None
    usage: Usage | None = None


class OpenRouterProvider:
    def __init__(
        self, settings: Settings, db: AsyncSession, owner: UUID, *, assistant: bool = False
    ) -> None:
        self.settings = settings
        self.db = db
        self.owner = owner
        self.model = (
            settings.openrouter_model_assistant if assistant else settings.openrouter_model_planner
        )
        self.key = settings.openrouter_api_key.get_secret_value()
        if not self.model or not self.key:
            raise APIError(
                503,
                "ai_not_configured",
                "The text assistant is not configured."
                if assistant
                else "AI generation is unavailable. You can build a roadmap manually.",
            )

    async def _reserve(self, feature: str, bound: int) -> UUID:
        async with self.db.begin():
            await self.db.execute(
                select(func.pg_advisory_xact_lock(func.hashtextextended(f"ai:{self.owner}", 0)))
            )
            midnight = datetime.now(UTC).replace(hour=0, minute=0, second=0, microsecond=0)
            used = await self.db.scalar(
                select(func.coalesce(func.sum(AIUsageLog.total_tokens), 0)).where(
                    AIUsageLog.user_id == self.owner,
                    AIUsageLog.created_at >= midnight,
                )
            )
            if (used or 0) + bound > self.settings.ai_daily_token_limit:
                raise APIError(
                    429, "ai_daily_limit", "Your daily AI token allowance has been reached."
                )
            row = AIUsageLog(
                user_id=self.owner,
                model=self.model,
                provider="openrouter",
                feature=feature,
                endpoint=ENDPOINTS[feature],
                prompt_tokens=0,
                completion_tokens=0,
                total_tokens=bound,
                estimated_cost_usd=Decimal(0),
                latency_ms=0,
                cache_hit=False,
                success=False,
            )
            self.db.add(row)
            await self.db.flush()
            return row.id

    async def complete(
        self,
        feature: str,
        messages: list[dict[str, Any]],
        *,
        max_tokens: int,
        schema: type[BaseModel] | None = None,
        tools: list[dict[str, Any]] | None = None,
    ) -> CompletionMessage:
        body: dict[str, Any] = {
            "model": self.model,
            "messages": messages,
            "max_tokens": max_tokens,
            "provider": {"require_parameters": True},
        }
        if schema is not None:
            if self.model == "nvidia/nemotron-3.5-super-vl:free":
                # Reserve the phase token budget for structured content.
                body["reasoning"] = {"enabled": False}
            body["response_format"] = {
                "type": "json_schema",
                "json_schema": {
                    "name": schema.__name__,
                    "strict": True,
                    "schema": provider_schema(schema),
                },
            }
        if tools:
            body["tools"] = tools
            body["tool_choice"] = "auto"
        input_bound = len(json.dumps(body, ensure_ascii=False).encode()) + 512
        if input_bound > 28_000 or not 0 < max_tokens <= 8_000:
            raise APIError(422, "ai_input_too_large", "This request exceeds the AI request budget.")

        voice = feature == "voice_question"
        timeout = httpx.Timeout(3) if voice else httpx.Timeout(90, connect=10)
        async with httpx.AsyncClient(timeout=timeout) as client:
            for attempt in range(2):
                reservation = await self._reserve(feature, input_bound + max_tokens)
                started = perf_counter()
                completion: Completion | None = None
                delay = 0.0
                rate_limited = False
                try:
                    response = await client.post(
                        f"{self.settings.openrouter_base_url.rstrip('/')}/chat/completions",
                        headers={"Authorization": f"Bearer {self.key}"},
                        json=body,
                    )
                    if response.status_code in {408, 429, 500, 502, 503, 504}:
                        try:
                            delay = min(
                                3.0, max(0.25, float(response.headers.get("Retry-After", "0.5")))
                            )
                        except ValueError:
                            delay = 0.5
                    response.raise_for_status()
                    completion = Completion.model_validate(response.json())
                    return completion.choices[0].message
                except httpx.RequestError:
                    delay = 0.5
                except httpx.HTTPStatusError as exc:
                    rate_limited = exc.response.status_code == 429
                except (ValidationError, ValueError):
                    pass
                finally:
                    async with self.db.begin():
                        row = await self.db.scalar(
                            select(AIUsageLog).where(
                                AIUsageLog.id == reservation, AIUsageLog.user_id == self.owner
                            )
                        )
                        if row is not None:
                            row.latency_ms = int((perf_counter() - started) * 1000)
                            row.success = completion is not None
                            if rate_limited:
                                # Rejected requests never started inference.
                                row.total_tokens = 0
                            if completion is not None and completion.usage is not None:
                                usage = completion.usage
                                row.prompt_tokens = usage.prompt_tokens
                                row.completion_tokens = usage.completion_tokens
                                row.total_tokens = usage.total_tokens
                                row.estimated_cost_usd = usage.cost
                                row.model = (completion.model or self.model)[:96]
                if rate_limited and attempt:
                    raise APIError(
                        429,
                        "ai_provider_rate_limited",
                        "OpenRouter is rate-limiting this model. Try again later.",
                    )
                if voice or not delay or attempt:
                    break
                await asyncio.sleep(delay)
        raise APIError(
            502,
            "ai_unavailable",
            "The AI provider could not complete the request. Try again shortly.",
        )

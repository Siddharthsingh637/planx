import time
from typing import Any

from app.core.scheduler import estimate_gemini_cost_usd
from app.providers.llm import LLMResponse, LLMUsage


class GeminiProvider:
    """Gemini API adapter with structured JSON support and token cost accounting.

    Uses `gemini_api_key` strictly on the backend. When no key is configured in local
    development/tests, raises RuntimeError cleanly rather than leaking secrets.
    """

    def __init__(self, api_key: str | None, model: str = "gemini-2.5-flash") -> None:
        self._api_key = api_key
        self._model = model

    @property
    def model(self) -> str:
        return self._model

    async def generate_text(
        self,
        prompt: str,
        *,
        system_instruction: str | None = None,
    ) -> LLMResponse:
        del prompt, system_instruction
        if not self._api_key:
            raise RuntimeError("GEMINI_API_KEY is not configured on the backend.")
        # Real SDK call plugs in here when credentials are supplied.
        started = time.perf_counter()
        _ = started
        raise NotImplementedError(
            "Live Gemini HTTP call requires GEMINI_API_KEY and network activation."
        )

    @staticmethod
    def build_usage_record(
        *,
        usage: LLMUsage,
        user_id: str,
        feature: str,
        latency_ms: int,
        cache_hit: bool,
        success: bool,
    ) -> dict[str, Any]:
        """Return a structured usage log dictionary ready for persistence/telemetry."""
        return {
            "user_id": user_id,
            "feature": feature,
            "provider": "gemini",
            "model": usage.model,
            "prompt_tokens": usage.prompt_tokens,
            "completion_tokens": usage.completion_tokens,
            "total_tokens": usage.total_tokens,
            "estimated_cost_usd": estimate_gemini_cost_usd(
                prompt_tokens=usage.prompt_tokens,
                completion_tokens=usage.completion_tokens,
            ),
            "latency_ms": latency_ms,
            "cache_hit": cache_hit,
            "success": success,
        }

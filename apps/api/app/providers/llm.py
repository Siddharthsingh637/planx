from typing import Protocol

from pydantic import BaseModel


class LLMUsage(BaseModel):
    """Token usage metrics returned by an LLM provider."""

    prompt_tokens: int
    completion_tokens: int
    total_tokens: int
    model: str


class LLMResponse(BaseModel):
    """Normalized response returned by any LLM provider adapter."""

    text: str
    usage: LLMUsage


class LLMProvider(Protocol):
    """Provider-agnostic interface for backend-only LLM calls."""

    async def generate_text(
        self,
        prompt: str,
        *,
        system_instruction: str | None = None,
    ) -> LLMResponse:
        """Generate a text response for the given prompt."""
        ...

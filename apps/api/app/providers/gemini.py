from app.providers.llm import LLMResponse


class GeminiProvider:
    """Gemini API adapter stub.

    Setup only: product feature calls, token logging, retries, and caching
    will be implemented during the assistant and plan-generation milestones.
    """

    def __init__(self, api_key: str | None, model: str) -> None:
        self._api_key = api_key
        self._model = model

    async def generate_text(
        self,
        prompt: str,
        *,
        system_instruction: str | None = None,
    ) -> LLMResponse:
        del prompt, system_instruction
        raise NotImplementedError("GeminiProvider is scaffolded for setup only.")

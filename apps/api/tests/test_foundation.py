import asyncio
import json
import logging
from uuid import UUID

import pytest
from fastapi import HTTPException
from httpx import ASGITransport, AsyncClient
from pydantic import BaseModel, ValidationError
from sqlalchemy.ext.asyncio import AsyncSession

from app.api import health
from app.core.config import Settings
from app.core.database import required_schema_heads
from app.main import create_app

WEB_ORIGIN = "https://web.planx.test"


@pytest.mark.parametrize(
    "origins", [["*"], ["https://web.planx.test/"], [WEB_ORIGIN, "http://test"]]
)
def test_cors_requires_one_exact_origin(origins: list[str]) -> None:
    with pytest.raises(ValidationError):
        Settings(_env_file=None, cors_origins=origins)


@pytest.mark.parametrize(
    ("database_state", "status", "error_code"),
    [
        ("current", 200, None),
        ("unmigrated", 503, "schema_not_ready"),
        ("offline", 503, "database_unavailable"),
        ("slow", 503, "database_unavailable"),
    ],
)
async def test_readiness_checks_schema_and_database(
    monkeypatch: pytest.MonkeyPatch,
    database_state: str,
    status: int,
    error_code: str | None,
) -> None:
    async def schema_heads(_session: AsyncSession) -> frozenset[str]:
        if database_state == "offline":
            raise OSError("private connection details")
        if database_state == "slow":
            await asyncio.sleep(1)
        return required_schema_heads() if database_state == "current" else frozenset()

    monkeypatch.setattr(health, "get_database_schema_heads", schema_heads)
    settings = Settings(_env_file=None, readiness_timeout_seconds=0.05)
    application = create_app(settings)
    async with (
        application.router.lifespan_context(application),
        AsyncClient(transport=ASGITransport(app=application), base_url="http://test") as client,
    ):
        response = await client.get("/ready")
        assert (await client.get("/health")).status_code == 200

    assert response.status_code == status
    if error_code is None:
        assert response.json() == {"status": "ready"}
    else:
        assert response.json()["error"]["code"] == error_code
        assert response.json()["error"]["request_id"] == response.headers["X-Request-ID"]
        assert "private connection details" not in response.text


async def test_errors_and_logs_redact_request_details(caplog: pytest.LogCaptureFixture) -> None:
    application = create_app(Settings(_env_file=None, cors_origins=[WEB_ORIGIN]))

    @application.get("/failing/{item_id}")
    async def fail(item_id: str) -> None:
        raise RuntimeError(f"private provider error for {item_id}")

    @application.post("/limited")
    async def limited() -> None:
        raise HTTPException(429, "provider secret", headers={"Retry-After": "15"})

    class Input(BaseModel):
        duration_days: int

    @application.post("/validation")
    async def validate(payload: Input) -> Input:
        return payload

    async with AsyncClient(
        transport=ASGITransport(app=application), base_url="https://api.planx.test"
    ) as client:
        with caplog.at_level(logging.INFO, logger="uvicorn.error.planx"):
            response = await client.get(
                "/failing/private-path-value?token=private-query-value",
                headers={"Origin": WEB_ORIGIN, "X-Request-ID": "private-client-id"},
            )
            invalid = await client.post(
                "/validation",
                json={"duration_days": "private-prompt-value"},
            )
        limited_response = await client.post("/limited", headers={"Origin": WEB_ORIGIN})
        missing = await client.get("/missing")
        unsupported_method = await client.post("/health")

    assert response.status_code == 500
    assert response.headers["Access-Control-Allow-Origin"] == WEB_ORIGIN
    assert response.headers["X-Content-Type-Options"] == "nosniff"
    assert response.headers["X-Frame-Options"] == "DENY"
    assert response.headers["Referrer-Policy"] == "no-referrer"
    assert "Strict-Transport-Security" in response.headers
    assert response.headers["Cache-Control"] == "no-store"
    request_id = response.headers["X-Request-ID"]
    assert str(UUID(request_id)) == request_id
    assert response.json() == {
        "error": {
            "code": "internal_error",
            "message": "An unexpected error occurred.",
            "request_id": request_id,
        },
    }
    assert invalid.status_code == 422
    validation = invalid.json()["error"]
    assert validation["code"] == "validation_error"
    assert validation["request_id"] == invalid.headers["X-Request-ID"]
    assert {"location": ["body", "duration_days"], "code": "int_parsing"} in validation["fields"]
    assert limited_response.status_code == 429
    assert limited_response.json()["error"]["code"] == "rate_limited"
    assert limited_response.headers["Retry-After"] == "15"
    assert missing.json()["error"]["code"] == "not_found"
    assert unsupported_method.status_code == 405
    assert unsupported_method.headers["Allow"] == "GET"

    records = [
        json.loads(record.getMessage())
        for record in caplog.records
        if record.name == "uvicorn.error.planx"
    ]
    assert records[0]["route"] == "/failing/{item_id}"
    assert records[0]["request_id"] == request_id
    assert records[0]["status"] == 500
    assert records[1]["status"] == 422
    assert "private-" not in caplog.text
    assert "private-" not in invalid.text


async def test_cors_preflight_only_allows_configured_origin() -> None:
    application = create_app(Settings(_env_file=None, cors_origins=[WEB_ORIGIN]))
    async with AsyncClient(
        transport=ASGITransport(app=application), base_url="http://test"
    ) as client:
        headers = {
            "Origin": WEB_ORIGIN,
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type,x-csrf-token",
        }
        allowed = await client.options("/health", headers=headers)
        rejected = await client.options(
            "/health",
            headers={**headers, "Origin": "https://other.test"},
        )

    assert allowed.status_code == 200
    assert allowed.headers["Access-Control-Allow-Origin"] == WEB_ORIGIN
    assert allowed.headers["Access-Control-Allow-Credentials"] == "true"
    assert "X-Request-ID" in allowed.headers
    assert rejected.status_code == 400
    assert "Access-Control-Allow-Origin" not in rejected.headers


def test_openapi_documents_foundation_responses() -> None:
    schema = create_app().openapi()
    paths = schema["paths"]
    assert paths["/health"]["get"]["operationId"] == "getHealth"
    assert paths["/ready"]["get"]["operationId"] == "getReady"
    response_schema = paths["/ready"]["get"]["responses"]["503"]["content"]["application/json"]
    assert response_schema["schema"]["$ref"] == "#/components/schemas/ErrorResponse"

import json
from typing import Any
from uuid import UUID

import httpx
import pytest
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient
from pydantic import BaseModel, SecretStr
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession, async_sessionmaker

from app.core.config import Settings
from app.models import AIUsageLog
from app.modules.plans import generation
from app.providers.openrouter import CompletionMessage, OpenRouterProvider
from tests.conftest import API_ORIGIN, WEB_ORIGIN
from tests.test_auth import csrf, signup

V1 = "/api/v1"


async def test_empty_workspace_manual_draft_save_and_task_execution(
    auth_client: AsyncClient, auth_app: FastAPI
) -> None:
    account = await signup(auth_client)
    headers = csrf(account)
    assert (await auth_client.get(f"{V1}/plans")).json()["plans"] == []
    assert (await auth_client.get(f"{V1}/assistant/messages")).json()["messages"] == []
    assert (await auth_client.get(f"{V1}/today")).json()["plan"] is None

    draft = await auth_client.post(
        f"{V1}/plans/drafts",
        json={"title": "Study project", "track": "dsa", "duration_days": 7, "rest_weekdays": []},
        headers=headers,
    )
    assert draft.status_code == 201, draft.text
    body = draft.json()
    assert body["content"]["days"][0]["tasks"] == []
    body["content"]["days"][0]["tasks"] = [
        {"title": "Work through my lecture notes", "estimated_minutes": 30},
        {"title": "Review my practice answers", "estimated_minutes": 20},
    ]
    payload = {
        "draft_id": body["draft_id"],
        "draft_version": body["draft_version"],
        "edits": body["content"],
    }
    created = await auth_client.post(f"{V1}/plans", json=payload, headers=headers)
    assert created.status_code == 201, created.text
    data = created.json()
    plan_id = UUID(data["plan"]["id"])
    tasks = data["tasks"]
    assert len(tasks) == 2
    assert len(data["plan_days"]) == 7
    assert len(data["revisions"]) == 1
    retry = await auth_client.post(f"{V1}/plans", json=payload, headers=headers)
    assert retry.json()["plan"]["id"] == str(plan_id)

    second = AsyncClient(
        transport=ASGITransport(app=auth_app, client=("127.0.0.2", 1234)),
        base_url=API_ORIGIN,
        headers={"Origin": WEB_ORIGIN},
    )
    async with second:
        foreign = await signup(second, "other@example.com")
        assert (await second.get(f"{V1}/plans")).json()["plans"] == []
        assert (await second.get(f"{V1}/plans/{plan_id}")).status_code == 404
        assert (
            await second.patch(
                f"{V1}/tasks/{tasks[0]['id']}/status",
                json={"status": "done"},
                headers=csrf(foreign),
            )
        ).status_code == 404
        assert (
            await second.post(
                f"{V1}/assistant/confirmations/{tasks[0]['id']}",
                json={"decision": "confirmed"},
                headers=csrf(foreign),
            )
        ).status_code == 404

    today = await auth_client.get(f"{V1}/today")
    assert len(today.json()["today_tasks"]) == 2
    ids = [task["id"] for task in reversed(tasks)]
    reordered = await auth_client.post(
        f"{V1}/tasks/reorder",
        headers=headers,
        json={
            "plan_id": str(plan_id),
            "scheduled_date": data["plan"]["start_date"],
            "ordered_task_ids": ids,
        },
    )
    assert [task["id"] for task in reordered.json()["tasks"]] == ids
    for task in tasks:
        response = await auth_client.patch(
            f"{V1}/tasks/{task['id']}/status",
            json={"status": "done"},
            headers=headers,
        )
        assert response.status_code == 200, response.text
    progress = (await auth_client.get(f"{V1}/progress")).json()
    assert (progress["completion_percent"], progress["total_logged_minutes"]) == (100, 50)
    after = (await auth_client.get(f"{V1}/plans/{plan_id}")).json()["plan"]
    assert after["status"] == "completed"
    archived = await auth_client.patch(
        f"{V1}/plans/{plan_id}/status",
        headers=headers,
        json={
            "status": "archived",
            "expected_row_version": after["row_version"],
        },
    )
    assert archived.status_code == 200, archived.text
    assert (await auth_client.get(f"{V1}/today")).json()["plan"] is None


async def test_assistant_confirmation_cannot_execute_until_confirmed(
    auth_client: AsyncClient,
) -> None:
    account = await signup(auth_client)
    headers = csrf(account)
    draft = (
        await auth_client.post(
            f"{V1}/plans/drafts",
            headers=headers,
            json={"track": "dsa", "duration_days": 7, "rest_weekdays": []},
        )
    ).json()
    draft["content"]["days"][0]["tasks"] = [
        {"title": "Review course notes", "estimated_minutes": 25}
    ]
    plan = (
        await auth_client.post(
            f"{V1}/plans",
            headers=headers,
            json={
                "draft_id": draft["draft_id"],
                "draft_version": 1,
                "edits": draft["content"],
            },
        )
    ).json()
    task_id = plan["tasks"][0]["id"]
    pending = await auth_client.post(
        f"{V1}/assistant/tools/mark_done",
        headers=headers,
        json={"task_id": task_id},
    )
    assert pending.status_code == 200, pending.text
    card_id = pending.json()["confirmation"]["id"]
    view = (await auth_client.get(f"{V1}/plans/{plan['plan']['id']}")).json()
    assert view["tasks"][0]["status"] == "pending"
    for _ in range(2):
        confirmed = await auth_client.post(
            f"{V1}/assistant/confirmations/{card_id}",
            headers=headers,
            json={"decision": "confirmed"},
        )
        assert confirmed.status_code == 200, confirmed.text
        assert confirmed.json()["confirmation"]["status"] == "confirmed"
    view = (await auth_client.get(f"{V1}/plans/{plan['plan']['id']}")).json()
    assert view["tasks"][0]["status"] == "done"


async def test_long_generation_stream_and_regeneration_preserve_history(
    auth_client: AsyncClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    account = await signup(auth_client)
    headers = csrf(account)
    calls: list[int] = []

    class TestProvider:
        model = "test-content-provider"

        def __init__(self, settings: Settings, db: AsyncSession, owner: UUID) -> None:
            pass

        async def complete(
            self,
            feature: str,
            messages: list[dict[str, Any]],
            *,
            max_tokens: int,
            schema: type[BaseModel] | None = None,
        ) -> CompletionMessage:
            data = json.loads(messages[-1]["content"])
            calls.append(data["count"])
            count = data["count"] - 1 if len(calls) == 1 else data["count"]
            return CompletionMessage(
                content=json.dumps(
                    {
                        "phase_index": data["phase"],
                        "title": "Review study material",
                        "goal": "Practice and reinforce the essential ideas",
                        "days": [
                            {
                                "day_offset": index,
                                "theme": "Review practice notes",
                                "tasks": [
                                    {
                                        "title": "Study chapter notes",
                                        "topic_tag": "review",
                                        "estimated_minutes": 20,
                                    },
                                ],
                            }
                            for index in range(count)
                        ],
                    }
                )
            )

    monkeypatch.setattr(generation, "OpenRouterProvider", TestProvider)
    bad_or_ok = await auth_client.post(
        f"{V1}/plans/generate/stream",
        headers=headers,
        json={
            "track": "dsa",
            "duration_days": 60,
            "rest_weekdays": [],
            "prompt": "Study for my coursework.",
        },
    )
    assert bad_or_ok.status_code == 200, bad_or_ok.text
    events = [block.splitlines() for block in bad_or_ok.text.strip().split("\n\n")]
    assert events[0][0] == "event: outline"
    assert events[-1][0] == "event: complete", bad_or_ok.text[:800]
    phases = [block for block in events if block[0] == "event: phase_chunk"]
    assert len(phases) >= 2
    assert len(calls) == len(phases) + 1
    draft = json.loads(events[-1][1].removeprefix("data: "))
    created = (
        await auth_client.post(
            f"{V1}/plans",
            headers=headers,
            json={
                "draft_id": draft["draft_id"],
                "draft_version": draft["draft_version"],
            },
        )
    ).json()
    first = created["tasks"][0]["id"]
    plan_id = created["plan"]["id"]
    assert (
        await auth_client.patch(
            f"{V1}/tasks/{first}/status", headers=headers, json={"status": "done"}
        )
    ).status_code == 200
    current = (await auth_client.get(f"{V1}/plans/{plan_id}")).json()
    updated = await auth_client.post(
        f"{V1}/plans/{plan_id}/regenerate-remaining",
        headers=headers,
        json={"expected_row_version": current["plan"]["row_version"], "prompt": "More practice"},
    )
    assert updated.status_code == 200, updated.text
    tasks = updated.json()["tasks"]
    assert next(task for task in tasks if task["id"] == first)["status"] == "done"
    assert len(updated.json()["revisions"]) == 2
    assert not any(task["id"] == created["tasks"][1]["id"] for task in tasks)


async def test_openrouter_adapter_retries_and_records_provider_usage(
    test_database: AsyncEngine,
    auth_client: AsyncClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    account = await signup(auth_client)
    owner = UUID(account.json()["user"]["id"])
    tries = 0

    def send(request: httpx.Request) -> httpx.Response:
        nonlocal tries
        tries += 1
        assert request.url.path == "/api/v1/chat/completions"
        assert request.headers["Authorization"] == "Bearer fixture-only"
        payload = json.loads(request.content)
        assert payload["max_tokens"] == 120
        if tries == 1:
            return httpx.Response(429, headers={"Retry-After": "0"})
        return httpx.Response(
            200,
            json={
                "choices": [{"message": {"content": "Study your notes."}}],
                "model": "fixture/model",
                "usage": {
                    "prompt_tokens": 20,
                    "completion_tokens": 5,
                    "total_tokens": 25,
                    "cost": 0.00005,
                },
            },
        )

    client_class = httpx.AsyncClient

    def make_client(**kwargs: Any) -> httpx.AsyncClient:
        return client_class(transport=httpx.MockTransport(send), **kwargs)

    monkeypatch.setattr(httpx, "AsyncClient", make_client)
    factory = async_sessionmaker(test_database, expire_on_commit=False)
    async with factory() as db:
        provider = OpenRouterProvider(
            Settings(
                _env_file=None,
                openrouter_api_key=SecretStr("fixture-only"),
                openrouter_model_assistant="fixture/model",
            ),
            db,
            owner,
            assistant=True,
        )
        reply = await provider.complete(
            "assistant", [{"role": "user", "content": "Review notes"}], max_tokens=120
        )
        assert reply.content == "Study your notes."
        entries = (await db.scalars(select(AIUsageLog).where(AIUsageLog.user_id == owner))).all()
        assert len(entries) == 2
        assert any(entry.success and entry.total_tokens == 25 for entry in entries)
        assert all(entry.endpoint == "/api/v1/assistant/message" for entry in entries)

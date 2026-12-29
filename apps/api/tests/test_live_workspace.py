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
from app.core.errors import APIError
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
        if tries != 2:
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
        with pytest.raises(APIError) as rejected:
            await provider.complete(
                "assistant", [{"role": "user", "content": "Review notes"}], max_tokens=120
            )
        assert rejected.value.code == "ai_provider_rate_limited"
        assert tries == 4
        entries = (await db.scalars(select(AIUsageLog).where(AIUsageLog.user_id == owner))).all()
        assert len(entries) == 4
        assert sum(entry.total_tokens for entry in entries) == 25
        assert any(entry.success and entry.total_tokens == 25 for entry in entries)
        assert all(entry.endpoint == "/api/v1/assistant/message" for entry in entries)


async def test_voice_is_scoped_read_only_and_separate_from_chat(
    auth_client: AsyncClient, auth_app: FastAPI
) -> None:
    account = await signup(auth_client)
    headers = csrf(account)
    briefing = f"{V1}/voice/briefing"
    assert (await auth_client.post(briefing, headers=headers)).status_code == 409
    settings = f"{V1}/users/me/voice-settings"
    endpoint = f"{V1}/voice/question"
    payload = {"question": "What is my progress?"}
    assert (await auth_client.post(endpoint, headers=headers, json=payload)).status_code == 409
    invalid = await auth_client.patch(settings, headers=headers, json={"wake_name": "!!!"})
    assert invalid.status_code == 422
    saved = await auth_client.patch(settings, headers=headers, json={"wake_name": "Nova"})
    assert saved.json()["voice_settings"]["wake_name"] == "Nova"
    draft = (
        await auth_client.post(
            f"{V1}/plans/drafts",
            headers=headers,
            json={"title": "Private roadmap", "track": "dsa", "duration_days": 7},
        )
    ).json()
    draft["content"]["days"][0]["tasks"] = [
        {"title": "Practice binary search", "estimated_minutes": 25}
    ]
    saved_plan = await auth_client.post(
        f"{V1}/plans",
        headers=headers,
        json={"draft_id": draft["draft_id"], "draft_version": 1, "edits": draft["content"]},
    )
    assert saved_plan.status_code == 201
    dated = await auth_client.post(
        endpoint, headers=headers, json={"question": f"What is on {draft['start_date']}?"}
    )
    assert "Practice binary search" in dated.json()["answer"]
    result = await auth_client.post(endpoint, headers=headers, json=payload)
    assert "Private roadmap" in result.json()["answer"]
    assert (await auth_client.post(briefing)).status_code == 403
    prepared = (await auth_client.post(briefing, headers=headers)).json()
    answers = {phrase: row["answer"] for row in prepared["answers"] for phrase in row["phrases"]}
    assert answers["progress"] == result.json()["answer"]
    assert "Private roadmap" in answers["tomorrow"]
    unrelated = await auth_client.post(
        endpoint, headers=headers, json={"question": "What is the capital of France?"}
    )
    assert "only answer" in unrelated.json()["answer"]
    assert (await auth_client.get(f"{V1}/assistant/messages")).json()["messages"] == []
    async with AsyncClient(
        transport=ASGITransport(app=auth_app), base_url=API_ORIGIN, headers={"Origin": WEB_ORIGIN}
    ) as other:
        second = await signup(other, "another@example.com")
        assert second.json()["voice_settings"]["wake_name"] is None
        await other.patch(settings, headers=csrf(second), json={"wake_name": "Atlas"})
        answer = await other.post(endpoint, headers=csrf(second), json=payload)
        assert "no active roadmap" in answer.json()["answer"]
        other_briefing = await other.post(briefing, headers=csrf(second))
        assert other_briefing.status_code == 200
        assert "Private roadmap" not in other_briefing.text


def test_voice_requested_dates() -> None:
    from datetime import date

    from app.core.errors import APIError
    from app.modules.voice.questions import requested_date

    today = date(2026, 12, 27)
    assert requested_date("What is on 2027-01-05?", today) == date(2027, 1, 5)
    assert requested_date("What do I study on January 5, 2027?", today) == date(2027, 1, 5)
    assert requested_date("What is on 5 January?", today) == date(2026, 1, 5)
    assert requested_date("What is today?", today) is None
    with pytest.raises(APIError):
        requested_date("2027-02-30", today)


async def test_voice_changes_require_confirmation(auth_client: AsyncClient) -> None:
    account = await signup(auth_client)
    headers = csrf(account)
    await auth_client.patch(
        f"{V1}/users/me/voice-settings", headers=headers, json={"wake_name": "Nova"}
    )
    draft = (
        await auth_client.post(
            f"{V1}/plans/drafts",
            headers=headers,
            json={"title": "Voice plan", "track": "dsa", "duration_days": 7, "rest_weekdays": []},
        )
    ).json()
    draft["content"]["days"][0]["tasks"] = [
        {"title": "Practice binary search", "estimated_minutes": 25}
    ]
    saved = await auth_client.post(
        f"{V1}/plans",
        headers=headers,
        json={"draft_id": draft["draft_id"], "draft_version": 1, "edits": draft["content"]},
    )
    assert saved.status_code == 201
    plan_id = saved.json()["plan"]["id"]
    endpoint = f"{V1}/voice/question"
    ambiguous = await auth_client.post(
        endpoint, headers=headers, json={"question": "Mark this task complete"}
    )
    assert ambiguous.status_code == 200
    rename = await auth_client.post(
        endpoint,
        headers=headers,
        json={"question": "Rename Practice binary search to Review binary search"},
    )
    rename_id = rename.json()["confirmation_id"]
    assert rename_id
    assert (
        await auth_client.post(
            f"{V1}/assistant/confirmations/{rename_id}",
            headers=headers,
            json={"decision": "confirmed"},
        )
    ).status_code == 200
    move = await auth_client.post(
        endpoint,
        headers=headers,
        json={"question": f"Move Review binary search to {draft['end_date']}"},
    )
    move_id = move.json()["confirmation_id"]
    assert move_id
    assert (
        await auth_client.post(
            f"{V1}/assistant/confirmations/{move_id}",
            headers=headers,
            json={"decision": "confirmed"},
        )
    ).status_code == 200
    proposal = await auth_client.post(
        endpoint, headers=headers, json={"question": "Mark Review binary search complete"}
    )
    message_id = proposal.json()["confirmation_id"]
    assert message_id
    before = (await auth_client.get(f"{V1}/plans/{plan_id}")).json()
    assert before["tasks"][0]["status"] == "pending"
    confirmed = await auth_client.post(
        f"{V1}/assistant/confirmations/{message_id}",
        headers=headers,
        json={"decision": "confirmed"},
    )
    assert confirmed.status_code == 200
    after = (await auth_client.get(f"{V1}/plans/{plan_id}")).json()
    assert after["tasks"][0]["status"] == "done"


@pytest.mark.parametrize(
    ("target", "expected"),
    [
        ("the first task", 1),
        ("the second task of today", 2),
        ("today's 2nd task", 2),
        ("task number two", 2),
        ("my task 3 for today", 3),
        ("both", "both"),
        ("both of today's tasks", "both"),
        ("both tasks today", "both"),
        ("the first task tomorrow", None),
        ("the second task on Friday", None),
        ("the first and third tasks", None),
        ("first aid practice", None),
    ],
)
def test_today_position(target: str, expected: int | str | None) -> None:
    from app.modules.voice.actions import today_position

    assert today_position(target) == expected


@pytest.mark.parametrize("size", [1, 2, 3])
async def test_voice_today_positions(
    auth_client: AsyncClient, auth_app: FastAPI, size: int
) -> None:
    account = await signup(auth_client)
    headers = csrf(account)
    await auth_client.patch(
        f"{V1}/users/me/voice-settings", headers=headers, json={"wake_name": "Friday"}
    )
    draft = (
        await auth_client.post(
            f"{V1}/plans/drafts",
            headers=headers,
            json={"title": "Voice plan", "track": "dsa", "duration_days": 7, "rest_weekdays": []},
        )
    ).json()
    draft["content"]["days"][0]["tasks"] = [
        {"title": name, "estimated_minutes": 10}
        for name in ["Review notes", "Practice arrays", "Study trees"][:size]
    ]
    draft["content"]["days"][1]["tasks"] = [{"title": "Study graphs", "estimated_minutes": 10}]
    saved = await auth_client.post(
        f"{V1}/plans",
        headers=headers,
        json={"draft_id": draft["draft_id"], "draft_version": 1, "edits": draft["content"]},
    )
    assert saved.status_code == 201, saved.text
    data = saved.json()
    plan_id = data["plan"]["id"]

    async def ask(question: str) -> dict[str, Any]:
        response = await auth_client.post(
            f"{V1}/voice/question", headers=headers, json={"question": question}
        )
        assert response.status_code == 200
        return dict(response.json())

    async def decide(message_id: str, decision: str = "confirmed") -> int:
        response = await auth_client.post(
            f"{V1}/assistant/confirmations/{message_id}",
            headers=headers,
            json={"decision": decision},
        )
        return response.status_code

    async def statuses() -> list[str]:
        detail = (await auth_client.get(f"{V1}/plans/{plan_id}")).json()
        return [item["status"] for item in detail["tasks"]]

    both = await ask("Complete both tasks")
    assert (await ask("Finish the fourth task today"))["confirmation_id"] is None
    if size != 2:
        assert both["confirmation_id"] is None
        assert "task number" in both["answer"]
        assert await statuses() == ["pending"] * (size + 1)
        return
    assert "Review notes" in both["answer"] and "Practice arrays" in both["answer"]
    assert "Study graphs" not in both["answer"]
    assert await decide(both["confirmation_id"], "dismissed") == 200
    assert await statuses() == ["pending"] * 3
    stale = await ask("Check off both tasks")
    reordered = await auth_client.post(
        f"{V1}/tasks/reorder",
        headers=headers,
        json={
            "plan_id": plan_id,
            "scheduled_date": data["plan"]["start_date"],
            "ordered_task_ids": [task["id"] for task in reversed(data["tasks"][:2])],
        },
    )
    assert reordered.status_code == 200
    assert await decide(stale["confirmation_id"]) == 409
    assert await statuses() == ["pending"] * 3
    second = await ask("And check the second task of today as completed.")
    assert "Review notes" in second["answer"] and "Practice arrays" not in second["answer"]
    assert await decide(second["confirmation_id"]) == 200
    assert await statuses() == ["pending", "done", "pending"]
    assert (await ask("Complete second task"))["confirmation_id"] is None
    remaining = await ask("Complete both tasks")
    assert "Practice arrays" in remaining["answer"] and "Review notes" not in remaining["answer"]
    first = await ask("Could you please complete the first task?")
    assert "Practice arrays" in first["answer"]
    assert await decide(first["confirmation_id"]) == 200
    assert (await ask("Complete both tasks"))["confirmation_id"] is None
    reopened = await auth_client.patch(
        f"{V1}/tasks/{data['tasks'][0]['id']}/status", headers=headers, json={"status": "pending"}
    )
    assert reopened.status_code == 200
    briefing = await ask("Check today's tasks")
    assert briefing["confirmation_id"] is None
    assert "Task 2, Review notes" in briefing["answer"]
    reopened = await auth_client.patch(
        f"{V1}/tasks/{data['tasks'][1]['id']}/status", headers=headers, json={"status": "pending"}
    )
    assert reopened.status_code == 200
    pair = await ask("Mark both of today's tasks as done")
    pair_id = pair["confirmation_id"]
    async with AsyncClient(
        transport=ASGITransport(app=auth_app, client=("127.0.0.2", 1234)),
        base_url=API_ORIGIN,
        headers={"Origin": WEB_ORIGIN},
    ) as other:
        foreign = await signup(other, "other@example.com")
        response = await other.post(
            f"{V1}/assistant/confirmations/{pair_id}",
            headers=csrf(foreign),
            json={"decision": "confirmed"},
        )
        assert response.status_code == 404
    assert await statuses() == ["pending"] * 3
    assert await decide(pair_id) == 200
    assert await decide(pair_id) == 200
    assert await statuses() == ["done", "done", "pending"]


async def test_live_token_locks_selected_voice_and_preview(
    auth_client: AsyncClient, auth_app: FastAPI, monkeypatch: pytest.MonkeyPatch
) -> None:
    account = await signup(auth_client)
    headers = csrf(account)
    await auth_client.patch(
        f"{V1}/users/me/voice-settings",
        headers=headers,
        json={"selected_voice_name": "Leda", "wake_name": "Friday"},
    )
    settings = auth_app.state.settings
    monkeypatch.setattr(settings, "gemini_api_key", "private-test-key")
    monkeypatch.setattr(settings, "gemini_live_model", "gemini-live-1")
    requests = []

    def token_response(request: httpx.Request) -> httpx.Response:
        requests.append(json.loads(request.content))
        return httpx.Response(200, json={"name": "authTokens/test"})

    factory = httpx.AsyncClient
    monkeypatch.setattr(
        httpx,
        "AsyncClient",
        lambda **kw: factory(transport=httpx.MockTransport(token_response), **kw),
    )
    assert (await auth_client.post("/voice/token")).status_code == 403
    for query, voice in [("", "Leda"), ("?preview=Kore", "Kore")]:
        response = await auth_client.post("/voice/token" + query, headers=headers)
        assert response.status_code == 200
        assert "private-test-key" not in response.text
        assert response.json()["voice"] == voice
        setup = requests[-1]["bidiGenerateContentSetup"]
        assert requests[-1]["uses"] == 1
        assert (
            setup["generationConfig"]["speechConfig"]["voiceConfig"]["prebuiltVoiceConfig"][
                "voiceName"
            ]
            == voice
        )
        assert bool(setup.get("tools")) == (not query)
    assert (
        await auth_client.post("/voice/token?preview=unknown", headers=headers)
    ).status_code == 422

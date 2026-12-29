from __future__ import annotations

from datetime import UTC, date, datetime, timedelta
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import APIError
from app.core.scheduler import ScheduledDaySlot, build_day_schedule, today_in_timezone
from app.models import Phase, Plan, PlanDay, PlanDraft, PlanRevision, Task, TaskEvent, User
from app.modules.plans import repository as repo
from app.modules.plans.schemas import (
    DayView,
    DraftContent,
    DraftData,
    DraftDay,
    DraftPhase,
    DraftResponse,
    PhaseView,
    PlanCommitRequest,
    PlanCreateRequest,
    PlanListResponse,
    PlanPatch,
    PlanStatusPatch,
    PlanSummary,
    PlanView,
    RevisionView,
    RoadmapDetail,
    TaskContent,
    TaskStatus,
    TaskView,
)
from app.modules.plans.service import build_plan_outline
from app.modules.users.service import change_plan_selection

NOT_FOUND = "That roadmap item was not found."
STALE = "This roadmap changed. Refresh it and try again."


def not_found() -> APIError:
    return APIError(404, "not_found", NOT_FOUND)


def conflict(message: str) -> APIError:
    return APIError(409, "roadmap_conflict", message)


def _now() -> datetime:
    return datetime.now(UTC)


def _schedule(inputs: PlanCreateRequest) -> list[ScheduledDaySlot]:
    return build_day_schedule(
        start_date=inputs.start_date or today_in_timezone(inputs.timezone),
        duration_days=inputs.duration_days,
        weekday_minutes=inputs.weekday_minutes,
        weekend_minutes=inputs.weekend_minutes,
        rest_weekdays=set(inputs.rest_weekdays),
    )


def normalized_inputs(inputs: PlanCreateRequest, user: User) -> PlanCreateRequest:
    if inputs.track == "custom" and not inputs.custom_track_name:
        raise APIError(422, "custom_track_required", "Enter a name for your custom track.")
    return inputs.model_copy(
        update={
            "timezone": user.timezone,
            "start_date": inputs.start_date or today_in_timezone(user.timezone),
        }
    )


def manual_content(inputs: PlanCreateRequest) -> DraftContent:
    outline = build_plan_outline(inputs)
    name = inputs.title or inputs.custom_track_name or inputs.track.replace("-", " ").title()
    return DraftContent(
        title=name,
        description=inputs.target_outcome or "",
        phases=[
            DraftPhase(
                title=f"Phase {phase.phase_index}", start_day=phase.start_day, end_day=phase.end_day
            )
            for phase in outline.phases
        ],
        days=[
            DraftDay(
                day_number=slot.day_number,
                target_minutes=slot.target_minutes,
                theme="Rest day" if slot.is_rest_day else "",
            )
            for slot in _schedule(inputs)
        ],
    )


def validate_draft(inputs: PlanCreateRequest, content: DraftContent) -> list[ScheduledDaySlot]:
    slots = _schedule(inputs)
    next_day = 1
    for phase in content.phases:
        if phase.start_day != next_day or phase.end_day < phase.start_day:
            raise APIError(422, "invalid_phase_ranges", "Phase ranges must cover every day once.")
        next_day = phase.end_day + 1
    if next_day != inputs.duration_days + 1 or [d.day_number for d in content.days] != list(
        range(1, inputs.duration_days + 1)
    ):
        raise APIError(
            422, "invalid_day_ranges", "The draft must contain each roadmap day in order."
        )
    for day, slot in zip(content.days, slots, strict=True):
        if slot.is_rest_day and (day.tasks or day.target_minutes):
            raise APIError(422, "rest_day_tasks", "Move study tasks off rest days before saving.")
        if sum(task.estimated_minutes for task in day.tasks) > day.target_minutes:
            raise APIError(
                422,
                "task_budget_exceeded",
                f"Tasks on day {day.day_number} exceed its time budget.",
            )
    return slots


def draft_response(record: PlanDraft, data: DraftData) -> DraftResponse:
    slots = _schedule(data.inputs)
    return DraftResponse(
        inputs=data.inputs,
        content=data.content,
        draft_id=record.id,
        draft_version=record.draft_version,
        expires_at=record.expires_at,
        start_date=slots[0].scheduled_date,
        end_date=slots[-1].scheduled_date,
    )


def draft_for_edit(record: PlanDraft | None, version: int | None = None) -> PlanDraft:
    if record is None or (record.expires_at <= _now() and record.saved_plan_id is None):
        raise not_found()
    if version is not None and record.draft_version != version:
        raise conflict("The draft changed. Open the latest version and try again.")
    return record


async def store_draft(db: AsyncSession, owner: UUID, data: DraftData) -> DraftResponse:
    validate_draft(data.inputs, data.content)
    async with db.begin():
        draft = PlanDraft(
            user_id=owner,
            draft_version=1,
            draft_json=data.model_dump(mode="json"),
            history_json=[],
            expires_at=_now() + timedelta(days=1),
        )
        db.add(draft)
        await db.flush()
        return draft_response(draft, data)


def detail(rows: repo.RoadmapRows) -> RoadmapDetail:
    return RoadmapDetail(
        plan=PlanView.model_validate(rows.plan),
        phases=[PhaseView.model_validate(item) for item in rows.phases],
        plan_days=[DayView.model_validate(item) for item in rows.days],
        tasks=[TaskView.model_validate(item) for item in rows.tasks if item.deleted_at is None],
        revisions=[RevisionView.model_validate(item) for item in rows.revisions],
    )


async def get_detail(db: AsyncSession, owner: UUID, plan_id: UUID) -> RoadmapDetail:
    async with db.begin():
        return detail(await owned_rows(db, owner, plan_id))


def summary(plan: Plan, today: date, total: int, done: int) -> PlanSummary:
    view = PlanView.model_validate(plan)
    return PlanSummary(
        **view.model_dump(),
        completed_tasks=done,
        total_tasks=total,
        completion_percent=round(done * 100 / total) if total else 0,
        current_day_number=min(plan.duration_days, max(0, (today - plan.start_date).days + 1)),
        remaining_days=max(0, min(plan.duration_days, (plan.end_date - today).days + 1)),
    )


async def list_roadmaps(
    db: AsyncSession, user: User, status: str | None, cursor: UUID | None, limit: int
) -> PlanListResponse:
    async with db.begin():
        rows = await repo.list_plans(db, user.id, status, cursor, limit + 1)
        counts = await repo.plan_task_counts(db, user.id, [plan.id for plan in rows[:limit]])
        return PlanListResponse(
            plans=[
                summary(plan, today_in_timezone(user.timezone), *counts.get(plan.id, (0, 0)))
                for plan in rows[:limit]
            ],
            next_cursor=rows[limit - 1].id if len(rows) > limit else None,
        )


async def owned_rows(
    db: AsyncSession,
    owner: UUID,
    plan_id: UUID,
    *,
    lock: bool = False,
    include_deleted: bool = False,
) -> repo.RoadmapRows:
    plan = await repo.find_plan(db, owner, plan_id, lock=lock)
    if plan is None:
        raise not_found()
    return await repo.load_roadmap(db, plan, include_deleted=include_deleted)


def guard_plan(plan: Plan, expected: int | None = None) -> None:
    if expected is not None and plan.row_version != expected:
        raise conflict(STALE)
    if plan.status == "archived":
        raise conflict("Archived roadmaps are read-only.")


def touch(plan: Plan) -> None:
    plan.row_version += 1
    plan.updated_at = _now()


def _plan_model(
    inputs: PlanCreateRequest,
    content: DraftContent,
    owner: UUID,
    slots: list[ScheduledDaySlot],
    status: str,
) -> Plan:
    return Plan(
        user_id=owner,
        title=content.title,
        description=content.description,
        track=inputs.track,
        custom_track_name=inputs.custom_track_name,
        custom_track_description=inputs.custom_track_description,
        duration_days=inputs.duration_days,
        skill_level=inputs.skill_level,
        weekday_minutes=inputs.weekday_minutes,
        weekend_minutes=inputs.weekend_minutes,
        start_date=slots[0].scheduled_date,
        end_date=slots[-1].scheduled_date,
        target_outcome=inputs.target_outcome,
        target_date=inputs.target_date,
        rest_weekdays=inputs.rest_weekdays,
        weak_topics=inputs.weak_topics,
        source_prompt=inputs.prompt,
        status=status,
        accent=content.phases[0].accent,
        version=1,
    )


def append_task(plan: Plan, day: PlanDay, task: TaskContent, order: int) -> Task:
    return Task(
        user_id=plan.user_id,
        plan_id=plan.id,
        phase_id=day.phase_id,
        plan_day_id=day.id,
        scheduled_date=day.scheduled_date,
        day_number=day.day_number,
        order_in_day=order,
        **task.model_dump(),
    )


async def _persist_new(
    db: AsyncSession,
    owner: UUID,
    data: DraftData,
    status: str,
    change: str,
    history: list[dict[str, object]] | None = None,
) -> Plan:
    inputs, content = data.inputs, data.content
    slots = validate_draft(inputs, content)
    plan = _plan_model(inputs, content, owner, slots, status)
    db.add(plan)
    await db.flush()
    phases = [
        Phase(user_id=owner, plan_id=plan.id, phase_index=index, **phase.model_dump())
        for index, phase in enumerate(content.phases, 1)
    ]
    db.add_all(phases)
    await db.flush()
    phase_id_by_day = {
        day: phase.id for phase in phases for day in range(phase.start_day, phase.end_day + 1)
    }
    days = [
        PlanDay(
            user_id=owner,
            plan_id=plan.id,
            phase_id=phase_id_by_day[slot.day_number],
            day_number=slot.day_number,
            scheduled_date=slot.scheduled_date,
            is_rest_day=slot.is_rest_day,
            target_minutes=day.target_minutes,
            theme=day.theme,
            notes=day.notes,
        )
        for slot, day in zip(slots, content.days, strict=True)
    ]
    db.add_all(days)
    await db.flush()
    db.add_all(
        [
            append_task(plan, day, task, order)
            for day, draft_day in zip(days, content.days, strict=True)
            for order, task in enumerate(draft_day.tasks, 1)
        ]
    )
    entries = history or []
    for index, entry in enumerate(entries, 1):
        db.add(
            PlanRevision(
                user_id=owner,
                plan_id=plan.id,
                version=index,
                prompt=entry["prompt"],
                change_summary=entry["summary"],
                snapshot_json=entry["snapshot"],
            )
        )
    plan.version = len(entries) + 1
    db.add(
        PlanRevision(
            user_id=owner,
            plan_id=plan.id,
            version=plan.version,
            prompt=data.refinement_prompt or inputs.prompt,
            change_summary=change,
            snapshot_json=data.model_dump(mode="json"),
        )
    )
    await db.flush()
    return plan


async def commit_draft(db: AsyncSession, user: User, payload: PlanCommitRequest) -> RoadmapDetail:
    async with db.begin():
        draft = draft_for_edit(await repo.find_draft(db, user.id, payload.draft_id, lock=True))
        if draft.saved_plan_id:
            return detail(await owned_rows(db, user.id, draft.saved_plan_id))
        draft_for_edit(draft, payload.draft_version)
        data = DraftData.model_validate(draft.draft_json)
        if payload.edits:
            data.content = payload.edits
        plan = await _persist_new(
            db,
            user.id,
            data,
            "active" if payload.activate else "paused",
            "Saved roadmap",
            history=draft.history_json,
        )
        draft.saved_plan_id = plan.id
        if payload.activate:
            await change_plan_selection(db, user.id, plan.id)
        return detail(await repo.load_roadmap(db, plan))


async def update_status(
    db: AsyncSession, owner: UUID, pid: UUID, payload: PlanStatusPatch
) -> PlanView:
    async with db.begin():
        plan = await repo.find_plan(db, owner, pid, lock=True)
        if plan is None:
            raise not_found()
        if payload.status == plan.status and plan.row_version == payload.expected_row_version:
            return PlanView.model_validate(plan)
        guard_plan(plan, payload.expected_row_version)
        plan.status = payload.status
        touch(plan)
        if plan.status == "archived":
            plan.archived_at = _now()
            await change_plan_selection(db, owner, None, only_if=pid)
        return PlanView.model_validate(plan)


async def patch_plan(db: AsyncSession, owner: UUID, pid: UUID, payload: PlanPatch) -> RoadmapDetail:
    async with db.begin():
        rows = await owned_rows(db, owner, pid, lock=True)
        plan = rows.plan
        guard_plan(plan, payload.expected_row_version)
        for key in ("description", "target_outcome", "target_date"):
            if key in payload.model_fields_set:
                setattr(plan, key, getattr(payload, key))
        if payload.title is not None:
            plan.title = payload.title
        touch(plan)
        return detail(rows)


async def change_notes(
    db: AsyncSession, owner: UUID, pid: UUID, day_number: int, notes: str
) -> DayView:
    async with db.begin():
        rows = await owned_rows(db, owner, pid, lock=True)
        guard_plan(rows.plan)
        day = next((item for item in rows.days if item.day_number == day_number), None)
        if day is None:
            raise not_found()
        if day.notes != notes:
            day.notes = notes
            touch(rows.plan)
        return DayView.model_validate(day)


async def _task_rows(db: AsyncSession, owner: UUID, task_id: UUID) -> tuple[repo.RoadmapRows, Task]:
    plan_id = await repo.task_plan_id(db, owner, task_id)
    if plan_id is None:
        raise not_found()
    rows = await owned_rows(db, owner, plan_id, lock=True)
    guard_plan(rows.plan)
    task = next((item for item in rows.tasks if item.id == task_id), None)
    if task is None:
        raise not_found()
    return rows, task


def _sync_completion(rows: repo.RoadmapRows) -> None:
    open_tasks = [t for t in rows.tasks if t.deleted_at is None]
    if (
        rows.plan.status != "archived"
        and open_tasks
        and all(t.status == "done" for t in open_tasks)
    ):
        rows.plan.status = "completed"
    elif rows.plan.status == "completed":
        rows.plan.status = "active"


def _apply_status(db: AsyncSession, task: Task, status: TaskStatus) -> None:
    db.add(
        TaskEvent(
            user_id=task.user_id,
            plan_id=task.plan_id,
            task_id=task.id,
            event_type="done" if status == "done" else "status_changed",
            from_status=task.status,
            to_status=status,
        )
    )
    task.status = status
    task.completed_at = _now() if status == "done" else None


async def complete_today_tasks(
    db: AsyncSession, user: User, plan: Plan, task_ids: list[UUID]
) -> None:
    """Apply a reviewed selection in the caller's locked roadmap transaction."""
    if plan.user_id != user.id or plan.id != user.active_plan_id:
        raise conflict("Your active roadmap changed. Ask again.")
    rows = await repo.load_roadmap(db, plan)
    today = today_in_timezone(user.timezone)
    selected = [t for t in rows.tasks if t.id in task_ids]
    if len(selected) != len(task_ids) or any(
        t.scheduled_date != today or t.status == "done" for t in selected
    ):
        raise conflict("Today's tasks changed. Ask again.")
    for task in selected:
        _apply_status(db, task, "done")
    _sync_completion(rows)
    touch(plan)


async def set_task_status(
    db: AsyncSession, owner: UUID, task_id: UUID, status: TaskStatus
) -> TaskView:
    async with db.begin():
        rows, task = await _task_rows(db, owner, task_id)
        if task.status != status:
            _apply_status(db, task, status)
            _sync_completion(rows)
            touch(rows.plan)
        return TaskView.model_validate(task)


async def reschedule_task(db: AsyncSession, owner: UUID, task_id: UUID, new_date: date) -> TaskView:
    async with db.begin():
        rows, task = await _task_rows(db, owner, task_id)
        if task.scheduled_date == new_date:
            return TaskView.model_validate(task)
        if task.status == "done":
            raise conflict("Reopen this completed task before rescheduling it.")
        day = next((item for item in rows.days if item.scheduled_date == new_date), None)
        if not day or day.is_rest_day:
            raise conflict("Choose a study day within this roadmap.")
        db.add(
            TaskEvent(
                user_id=owner,
                plan_id=task.plan_id,
                task_id=task.id,
                event_type="rescheduled",
                from_date=task.scheduled_date,
                to_date=new_date,
            )
        )
        previous = task.plan_day_id
        task.plan_day_id = day.id
        task.phase_id = day.phase_id
        task.day_number = day.day_number
        task.scheduled_date = new_date
        task.order_in_day = 1 + max(
            (t.order_in_day for t in rows.tasks if t.plan_day_id == day.id and t.id != task.id),
            default=0,
        )
        task.reschedule_count += 1
        for order, other in enumerate((t for t in rows.tasks if t.plan_day_id == previous), 1):
            other.order_in_day = order
        touch(rows.plan)
        return TaskView.model_validate(task)


async def reorder(
    db: AsyncSession, owner: UUID, pid: UUID, scheduled_date: date, ids: list[UUID]
) -> list[TaskView]:
    async with db.begin():
        rows = await owned_rows(db, owner, pid, lock=True)
        guard_plan(rows.plan)
        tasks = {t.id: t for t in rows.tasks if t.scheduled_date == scheduled_date}
        if len(ids) != len(tasks) or set(ids) != tasks.keys():
            raise conflict("The day's tasks changed. Reload the checklist and try again.")
        for order, task_id in enumerate(ids, 1):
            tasks[task_id].order_in_day = order
        touch(rows.plan)
        return [TaskView.model_validate(tasks[task_id]) for task_id in ids]


async def add_task(
    db: AsyncSession, owner: UUID, pid: UUID, day_number: int, content: TaskContent
) -> TaskView:
    async with db.begin():
        rows = await owned_rows(db, owner, pid, lock=True)
        guard_plan(rows.plan)
        day = next((d for d in rows.days if d.day_number == day_number), None)
        if not day:
            raise not_found()
        if day.is_rest_day:
            raise conflict("Choose a study day.")
        order = 1 + max((t.order_in_day for t in rows.tasks if t.plan_day_id == day.id), default=0)
        task = append_task(rows.plan, day, content, order)
        db.add(task)
        if rows.plan.status == "completed":
            rows.plan.status = "active"
        touch(rows.plan)
        await db.flush()
        return TaskView.model_validate(task)


async def delete_task(db: AsyncSession, owner: UUID, task_id: UUID) -> None:
    async with db.begin():
        rows, task = await _task_rows(db, owner, task_id)
        task.deleted_at = _now()
        _sync_completion(rows)
        touch(rows.plan)


def inputs_from_plan(plan: Plan, timezone: str) -> PlanCreateRequest:
    fields = {
        field: getattr(plan, field)
        for field in PlanCreateRequest.model_fields
        if field not in {"timezone", "prompt"}
    }
    return PlanCreateRequest.model_validate(
        {**fields, "timezone": timezone, "prompt": plan.source_prompt or ""}
    )


def draft_from_rows(rows: repo.RoadmapRows, timezone: str) -> DraftData:
    tasks_by_day: dict[UUID, list[TaskContent]] = {}
    for task in rows.tasks:
        if task.deleted_at is None:
            tasks_by_day.setdefault(task.plan_day_id, []).append(
                TaskContent.model_validate(task, from_attributes=True)
            )
    return DraftData(
        inputs=inputs_from_plan(rows.plan, timezone),
        content=DraftContent(
            title=rows.plan.title,
            description=rows.plan.description or "",
            phases=[
                DraftPhase(
                    title=phase.title,
                    goal=phase.goal,
                    summary=phase.summary or "",
                    start_day=phase.start_day,
                    end_day=phase.end_day,
                    accent=PlanView.model_validate(rows.plan).accent,
                )
                for phase in rows.phases
            ],
            days=[
                DraftDay(
                    day_number=day.day_number,
                    theme=day.theme,
                    notes=day.notes,
                    target_minutes=max(
                        day.target_minutes,
                        sum(t.estimated_minutes for t in tasks_by_day.get(day.id, [])),
                    ),
                    tasks=tasks_by_day.get(day.id, []),
                )
                for day in rows.days
            ],
        ),
    )


async def duplicate(db: AsyncSession, user: User, plan_id: UUID) -> RoadmapDetail:
    async with db.begin():
        rows = await owned_rows(db, user.id, plan_id)
        source = draft_from_rows(rows, user.timezone)
        source.content.title = source.content.title[:130] + " (Copy)"
        for day in source.content.days:
            day.notes = ""
            for task in day.tasks:
                task.notes = ""
        plan = await _persist_new(db, user.id, source, "paused", "Duplicated roadmap")
        return detail(await repo.load_roadmap(db, plan))


async def add_revision(db: AsyncSession, rows: repo.RoadmapRows, prompt: str, change: str) -> None:
    plan = rows.plan
    plan.version += 1
    touch(plan)
    snapshot = detail(rows).model_dump(mode="json", exclude={"revisions"})
    db.add(
        PlanRevision(
            plan_id=plan.id,
            user_id=plan.user_id,
            version=plan.version,
            prompt=prompt,
            change_summary=change,
            snapshot_json=snapshot,
        )
    )
    await db.flush()


async def resize(
    db: AsyncSession, owner: UUID, plan_id: UUID, duration: int, action: str, expected: int
) -> RoadmapDetail:
    async with db.begin():
        rows = await owned_rows(db, owner, plan_id, lock=True, include_deleted=True)
        plan = rows.plan
        guard_plan(plan, expected)
        old = plan.duration_days
        if (
            not 7 <= duration <= 365
            or (action == "extend" and duration <= old)
            or (action == "shorten" and duration >= old)
        ):
            raise APIError(
                422, "invalid_duration", "Choose a valid new duration between 7 and 365 days."
            )
        if duration < old:
            if any(task.day_number > duration for task in rows.tasks):
                raise conflict(
                    "Move tasks from the days you want to remove. Task history is preserved."
                )
            for day in rows.days:
                if day.day_number > duration:
                    if day.notes:
                        raise conflict("Shortening would remove day notes.")
                    await db.delete(day)
            for phase in rows.phases:
                if phase.start_day > duration:
                    await db.delete(phase)
                elif phase.end_day > duration:
                    phase.end_day = duration
        else:
            phase = rows.phases[-1]
            phase.end_day = duration
            for slot in build_day_schedule(
                start_date=plan.start_date,
                duration_days=duration,
                weekday_minutes=plan.weekday_minutes,
                weekend_minutes=plan.weekend_minutes,
                rest_weekdays=set(plan.rest_weekdays),
            )[old:]:
                db.add(
                    PlanDay(
                        user_id=owner,
                        plan_id=plan.id,
                        phase_id=phase.id,
                        day_number=slot.day_number,
                        scheduled_date=slot.scheduled_date,
                        theme="Rest day" if slot.is_rest_day else "",
                        is_rest_day=slot.is_rest_day,
                        target_minutes=slot.target_minutes,
                    )
                )
        plan.duration_days = duration
        plan.end_date = plan.start_date + timedelta(days=duration - 1)
        await db.flush()
        # SQLAlchemy expires the server-updated timestamp when a plan is flushed.
        await db.refresh(plan)
        await add_revision(
            db,
            await repo.load_roadmap(db, plan),
            f"{action} to {duration} days",
            f"Changed duration from {old} to {duration} days",
        )
        return detail(await repo.load_roadmap(db, plan))


async def adjust_content(
    db: AsyncSession, user: User, plan_id: UUID, action: str, value: str, expected: int
) -> RoadmapDetail:
    async with db.begin():
        rows = await owned_rows(db, user.id, plan_id, lock=True)
        guard_plan(rows.plan, expected)
        today = today_in_timezone(user.timezone)
        if action == "make_harder":
            pending = [
                task
                for task in rows.tasks
                if task.status == "pending"
                and task.scheduled_date >= today
                and task.difficulty != "advanced"
            ]
            if not pending:
                raise conflict("There are no remaining tasks with a lower difficulty.")
            for task in pending:
                task.difficulty = "advanced" if task.difficulty == "core" else "core"
            note = f"Increased the difficulty of {len(pending)} pending tasks"
        elif action == "add_topic":
            topic = value.strip()[:48]
            if not topic:
                raise APIError(422, "invalid_topic", "Enter a topic for the new study task.")
            day = next(
                (
                    d
                    for d in rows.days
                    if not d.is_rest_day
                    and d.scheduled_date >= today
                    and sum(t.estimated_minutes for t in rows.tasks if t.plan_day_id == d.id) + 30
                    <= d.target_minutes
                ),
                None,
            )
            if not day:
                raise conflict("No remaining study day has 30 minutes free.")
            order = 1 + max(
                (t.order_in_day for t in rows.tasks if t.plan_day_id == day.id), default=0
            )
            db.add(
                append_task(
                    rows.plan,
                    day,
                    TaskContent(title=f"Study {topic}", topic_tag=topic, estimated_minutes=30),
                    order,
                )
            )
            if rows.plan.status == "completed":
                rows.plan.status = "active"
            note = f"Added {topic} to day {day.day_number}"
        else:
            raise APIError(422, "invalid_adjustment", "Choose a supported roadmap adjustment.")
        await db.flush()
        await add_revision(db, await repo.load_roadmap(db, rows.plan), value or action, note)
        return detail(await repo.load_roadmap(db, rows.plan))


async def rename_task(db: AsyncSession, owner: UUID, task_id: UUID, title: str) -> TaskView:
    async with db.begin():
        rows, task = await _task_rows(db, owner, task_id)
        task.title = title
        touch(rows.plan)
        return TaskView.model_validate(task)

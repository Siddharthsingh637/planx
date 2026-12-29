from collections.abc import Sequence
from dataclasses import dataclass
from uuid import UUID

from sqlalchemy import Select, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Phase, Plan, PlanDay, PlanDraft, PlanRevision, Task


@dataclass(frozen=True)
class RoadmapRows:
    plan: Plan
    phases: Sequence[Phase]
    days: Sequence[PlanDay]
    tasks: Sequence[Task]
    revisions: Sequence[PlanRevision]


async def find_plan(
    db: AsyncSession, user: UUID, plan_id: UUID, *, lock: bool = False
) -> Plan | None:
    query = select(Plan).where(Plan.user_id == user, Plan.id == plan_id)
    return await db.scalar(query.with_for_update() if lock else query)


async def find_draft(
    db: AsyncSession, user: UUID, draft_id: UUID, *, lock: bool = False
) -> PlanDraft | None:
    query = select(PlanDraft).where(PlanDraft.user_id == user, PlanDraft.id == draft_id)
    return await db.scalar(query.with_for_update() if lock else query)


async def list_plans(
    db: AsyncSession, user: UUID, status: str | None, cursor: UUID | None, limit: int
) -> Sequence[Plan]:
    query = select(Plan).where(Plan.user_id == user)
    if status is not None:
        query = query.where(Plan.status == status)
    if cursor is not None:
        query = query.where(Plan.id < cursor)
    return (await db.scalars(query.order_by(Plan.id.desc()).limit(limit))).all()


async def plan_task_counts(
    db: AsyncSession, user: UUID, ids: list[UUID]
) -> dict[UUID, tuple[int, int]]:
    rows = await db.execute(
        select(Task.plan_id, func.count(), func.count().filter(Task.status == "done"))
        .where(Task.user_id == user, Task.plan_id.in_(ids), Task.deleted_at.is_(None))
        .group_by(Task.plan_id)
    )
    return {plan_id: (total, done) for plan_id, total, done in rows}


def ordered_tasks(plan: Plan, *, include_deleted: bool = False) -> Select[Task]:
    query = select(Task).where(Task.user_id == plan.user_id, Task.plan_id == plan.id)
    if not include_deleted:
        query = query.where(Task.deleted_at.is_(None))
    return query.order_by(Task.day_number, Task.order_in_day, Task.id)


async def load_roadmap(
    db: AsyncSession, plan: Plan, *, include_deleted: bool = False
) -> RoadmapRows:
    owner, pid = plan.user_id, plan.id
    phases = (
        await db.scalars(
            select(Phase)
            .where(Phase.user_id == owner, Phase.plan_id == pid)
            .order_by(Phase.phase_index)
        )
    ).all()
    days = (
        await db.scalars(
            select(PlanDay)
            .where(PlanDay.user_id == owner, PlanDay.plan_id == pid)
            .order_by(PlanDay.day_number)
        )
    ).all()
    tasks = (await db.scalars(ordered_tasks(plan, include_deleted=include_deleted))).all()
    revisions = (
        await db.scalars(
            select(PlanRevision)
            .where(PlanRevision.user_id == owner, PlanRevision.plan_id == pid)
            .order_by(PlanRevision.version.desc())
        )
    ).all()
    return RoadmapRows(plan, phases, days, tasks, revisions)


async def task_plan_id(db: AsyncSession, user: UUID, task_id: UUID) -> UUID | None:
    return await db.scalar(
        select(Task.plan_id).where(
            Task.user_id == user, Task.id == task_id, Task.deleted_at.is_(None)
        )
    )

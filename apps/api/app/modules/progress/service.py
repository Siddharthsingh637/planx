from collections import defaultdict
from datetime import date, timedelta
from uuid import UUID

from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.scheduler import resolve_zoneinfo, today_in_timezone
from app.models import User
from app.modules.plans.repository import RoadmapRows
from app.modules.plans.roadmap import owned_rows, summary
from app.modules.plans.schemas import PlanSummary, TaskView


class TopicCoverage(BaseModel):
    topic_tag: str
    total_tasks: int
    completed_tasks: int
    total_minutes: int
    completed_minutes: int
    percent: int


class TimelinePoint(BaseModel):
    day_number: int
    date: date
    planned_cumulative: int
    actual_cumulative: int


class ProgressResponse(BaseModel):
    total_tasks: int = 0
    completed_tasks: int = 0
    pending_tasks: int = 0
    skipped_tasks: int = 0
    overdue_tasks: int = 0
    completion_percent: int = 0
    streak_days: int = 0
    total_minutes_today: int = 0
    completed_minutes_today: int = 0
    total_logged_minutes: int = 0
    total_planned_minutes: int = 0
    topic_coverage: list[TopicCoverage] = []
    timeline_points: list[TimelinePoint] = []


class TodayResponse(BaseModel):
    date: date
    plan: PlanSummary | None
    today_tasks: list[TaskView]
    overdue_tasks: list[TaskView]
    progress: ProgressResponse


def compute_progress(rows: RoadmapRows, today: date, timezone: str) -> ProgressResponse:
    local = resolve_zoneinfo(timezone)
    done = [task for task in rows.tasks if task.status == "done"]
    pending = [task for task in rows.tasks if task.status == "pending"]
    completion_dates = {
        task.completed_at.astimezone(local).date() for task in done if task.completed_at
    }
    rest_days = set(rows.plan.rest_weekdays)
    streak = 0
    cursor = today
    while cursor.isoweekday() in rest_days:
        cursor -= timedelta(days=1)
    if cursor == today and cursor not in completion_dates:
        cursor -= timedelta(days=1)
    while cursor >= rows.plan.start_date:
        if cursor.isoweekday() not in rest_days:
            if cursor not in completion_dates:
                break
            streak += 1
        cursor -= timedelta(days=1)

    by_topic: dict[str, list[int]] = defaultdict(lambda: [0, 0, 0, 0])
    planned: dict[date, int] = defaultdict(int)
    actual: dict[date, int] = defaultdict(int)
    for task in rows.tasks:
        totals = by_topic[task.topic_tag]
        totals[0] += 1
        totals[2] += task.estimated_minutes
        planned[task.scheduled_date] += task.estimated_minutes
        if task.status == "done":
            totals[1] += 1
            totals[3] += task.estimated_minutes
            if task.completed_at:
                local_date = task.completed_at.astimezone(local).date()
                actual[max(rows.plan.start_date, local_date)] += task.estimated_minutes

    planned_total = 0
    actual_total = 0
    timeline: list[TimelinePoint] = []
    for day in rows.days:
        planned_total += planned[day.scheduled_date]
        actual_total += actual[day.scheduled_date]
        timeline.append(
            TimelinePoint(
                day_number=day.day_number,
                date=day.scheduled_date,
                planned_cumulative=planned_total,
                actual_cumulative=actual_total,
            )
        )
    if rows.days and today > rows.days[-1].scheduled_date:
        for completion_date in sorted(actual):
            if completion_date > rows.days[-1].scheduled_date:
                actual_total += actual[completion_date]
                timeline.append(
                    TimelinePoint(
                        day_number=(completion_date - rows.plan.start_date).days + 1,
                        date=completion_date,
                        planned_cumulative=planned_total,
                        actual_cumulative=actual_total,
                    )
                )
    return ProgressResponse(
        total_tasks=len(rows.tasks),
        completed_tasks=len(done),
        pending_tasks=len(pending),
        skipped_tasks=len(rows.tasks) - len(done) - len(pending),
        overdue_tasks=sum(task.scheduled_date < today for task in pending),
        completion_percent=round(100 * len(done) / len(rows.tasks)) if rows.tasks else 0,
        streak_days=streak,
        total_minutes_today=planned[today],
        completed_minutes_today=sum(
            task.estimated_minutes for task in done if task.scheduled_date == today
        ),
        total_logged_minutes=sum(task.estimated_minutes for task in done),
        total_planned_minutes=planned_total,
        topic_coverage=[
            TopicCoverage(
                topic_tag=topic,
                total_tasks=stats[0],
                completed_tasks=stats[1],
                total_minutes=stats[2],
                completed_minutes=stats[3],
                percent=round(100 * stats[1] / stats[0]),
            )
            for topic, stats in sorted(by_topic.items(), key=lambda entry: (-entry[1][2], entry[0]))
        ],
        timeline_points=timeline,
    )


async def today_plan(
    db: AsyncSession, user: User, plan_id: UUID | None = None, target_date: date | None = None
) -> TodayResponse:
    effective = target_date or today_in_timezone(user.timezone)
    selected = plan_id or user.active_plan_id
    if selected is None:
        return TodayResponse(
            date=effective, plan=None, today_tasks=[], overdue_tasks=[], progress=ProgressResponse()
        )
    async with db.begin():
        rows = await owned_rows(db, user.id, selected)
        progress = compute_progress(rows, effective, user.timezone)
        return TodayResponse(
            date=effective,
            plan=summary(rows.plan, effective, progress.total_tasks, progress.completed_tasks),
            progress=progress,
            today_tasks=[
                TaskView.model_validate(t) for t in rows.tasks if t.scheduled_date == effective
            ],
            overdue_tasks=[
                TaskView.model_validate(t)
                for t in rows.tasks
                if t.scheduled_date < effective and t.status == "pending"
            ],
        )

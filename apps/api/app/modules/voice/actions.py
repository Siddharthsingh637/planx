import re
from datetime import timedelta
from typing import Literal
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import APIError
from app.core.scheduler import today_in_timezone
from app.models import Task, User
from app.modules.assistant import service
from app.modules.voice.questions import requested_date, require_setup

ORDINALS = [
    "first",
    "second",
    "third",
    "fourth",
    "fifth",
    "sixth",
    "seventh",
    "eighth",
    "ninth",
    "tenth",
]
CARDINALS = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"]


def today_position(target: str) -> int | Literal["both"] | None:
    """Match the entire target so a date or extra task can't be silently discarded."""
    target = re.sub(r"\s+(?:for |of )?today$", "", target)
    target = re.sub(r"^(?:(?:the|my|today's|todays) )+", "", target)
    if re.fullmatch(r"both(?: (?:of )?(?:my |the |today's |todays )?tasks)?", target):
        return "both"
    numbered = re.fullmatch(r"task (?:number )?#?(\w+)", target)
    if numbered:
        number = numbered[1]
        if number in CARDINALS:
            return CARDINALS.index(number) + 1
    else:
        number = re.sub(r" (?:task|one)$", "", target)
    if number in ORDINALS:
        return ORDINALS.index(number) + 1
    digits = re.fullmatch(r"([0-9]+)(?:st|nd|rd|th)?", number)
    return int(digits[1]) if digits else None


async def propose_action(
    db: AsyncSession, user: User, question: str
) -> str | tuple[str, UUID] | None:
    require_setup(user)
    text = re.sub(r"\s+", " ", question.strip())
    lower = re.sub(
        r"^(?:and[, ]+)?(?:(?:can|could|would) you[, ]+)?(?:please[, ]+)?",
        "",
        text.lower().replace("\u2019", "'"),
    ).rstrip(".?! ")
    mark = re.match(r"^(mark|complete|finish|check|tick) ", lower)
    move = re.match(r"^(?:move|reschedule|postpone) ", lower)
    rename = re.match(r"^(?:rename|change) ", lower)
    if not (mark or move or rename):
        return None
    if mark:
        subject = lower[mark.end() :].removesuffix(" please")
        suffix = re.search(
            r" (?:as )?(?:done|complete|completed|finished|off)(?: today)?$", subject
        )
        if mark[1] == "check" and not (suffix or subject.startswith("off ")):
            # "Check my progress" and "check today's tasks" are read requests.
            return None
        if suffix:
            subject = subject[: suffix.start()]
        position = today_position(subject.removeprefix("off "))
        if position is not None:
            try:
                return await service.propose_today_completion(db, user, position)
            except APIError as exc:
                return exc.message
    if not user.active_plan_id:
        return "You don't have an active roadmap yet."
    async with db.begin():
        tasks = list(
            (
                await db.scalars(
                    select(Task).where(
                        Task.user_id == user.id,
                        Task.plan_id == user.active_plan_id,
                        Task.deleted_at.is_(None),
                    )
                )
            ).all()
        )
    task_text = re.split(r"\s+to\s+", lower, maxsplit=1)[0] if rename else lower
    matches = [
        task
        for task in tasks
        if re.search(r"\b" + re.escape(task.title.lower()) + r"\b", task_text)
    ]
    if not matches and "this task" in task_text:
        today = today_in_timezone(user.timezone)
        matches = [
            task for task in tasks if task.scheduled_date == today and task.status == "pending"
        ]
    if len(matches) != 1:
        if mark:
            return "Try a task number for today, like 'complete the first task', or say its title."
        return "Please say the exact task name so I can identify it."
    task = matches[0]
    args: dict[str, str] = {"task_id": str(task.id)}
    if mark:
        if task.status == "done":
            return f"{task.title} is already complete."
        tool = "mark_done"
        description = f"Mark {task.title} as complete"
    elif move:
        today = today_in_timezone(user.timezone)
        target = requested_date(text, today)
        if target is None and "tomorrow" in lower:
            target = today + timedelta(days=1)
        if target is None and re.search(r"\btoday\b", lower):
            target = today
        if target is None:
            return "Please give me the date to move the task to."
        tool = "reschedule_task"
        args["new_date"] = target.isoformat()
        description = f"Move {task.title} to {target}"
    else:
        parts = re.split(r"\s+to\s+", text, maxsplit=1, flags=re.I)
        if len(parts) != 2 or not 3 <= len(parts[1].strip()) <= 140:
            return "Please give me the new task title."
        tool = "rename_task"
        args["title"] = parts[1].strip().rstrip(".")
        if len(args["title"]) < 3:
            return "Please give me a longer task title."
        description = f"Rename {task.title} to {args['title']}"
    try:
        result = await service.call_tool(db, user, tool, args)
    except APIError as exc:
        return exc.message
    if not result.message:
        return "I couldn't prepare that change."
    return f"{description}. Say 'yes, save it' or 'no, cancel'.", result.message.id

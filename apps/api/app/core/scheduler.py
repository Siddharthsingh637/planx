"""Deterministic N-day roadmap scheduler and prompt-safety utilities.

The LLM generates *content only* (titles, themes, tasks, summaries, difficulty).
Calendar dates, phase range continuity (1..N with zero gaps/overlaps), budgets,
and cache keys are computed exclusively in Python code here.
"""

from __future__ import annotations

import hashlib
import re
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

DEFAULT_TIMEZONE = "Asia/Kolkata"
_DELIMITER_RE = re.compile(r"</?\s*user_goal_input\s*>", re.IGNORECASE)


def resolve_zoneinfo(tz_name: str | None) -> ZoneInfo:
    """Resolve user timezone safely, defaulting to Asia/Kolkata."""
    if not tz_name:
        return ZoneInfo(DEFAULT_TIMEZONE)
    try:
        return ZoneInfo(tz_name)
    except ZoneInfoNotFoundError:
        return ZoneInfo(DEFAULT_TIMEZONE)


def today_in_timezone(tz_name: str | None = DEFAULT_TIMEZONE) -> date:
    """Return local calendar date for the given timezone."""
    return datetime.now(tz=resolve_zoneinfo(tz_name)).date()


@dataclass(frozen=True)
class PhaseRange:
    phase_index: int
    start_day: int
    end_day: int


def partition_phase_ranges(duration_days: int, phase_count: int) -> list[PhaseRange]:
    """Partition 1..duration_days into contiguous non-overlapping phases."""
    if duration_days < 7 or duration_days > 365:
        raise ValueError("duration_days must be between 7 and 365")
    count = max(1, min(phase_count, duration_days))
    base_size, remainder = divmod(duration_days, count)
    ranges: list[PhaseRange] = []
    cursor = 1
    for i in range(count):
        size = base_size + (1 if i < remainder else 0)
        end = cursor + size - 1
        ranges.append(PhaseRange(phase_index=i + 1, start_day=cursor, end_day=end))
        cursor = end + 1
    return ranges


@dataclass(frozen=True)
class ScheduledDaySlot:
    day_number: int
    scheduled_date: date
    is_rest_day: bool
    target_minutes: int


def build_day_schedule(
    *,
    start_date: date,
    duration_days: int,
    weekday_minutes: int,
    weekend_minutes: int,
    rest_weekdays: set[int],
) -> list[ScheduledDaySlot]:
    """Compute calendar dates and daily budgets deterministically in Python."""
    if duration_days < 7 or duration_days > 365:
        raise ValueError("duration_days must be between 7 and 365")

    slots: list[ScheduledDaySlot] = []
    for day_number in range(1, duration_days + 1):
        slot_date = start_date + timedelta(days=day_number - 1)
        iso_weekday = slot_date.isoweekday()  # 1=Mon .. 7=Sun
        is_rest = iso_weekday in rest_weekdays
        is_weekend = iso_weekday in (6, 7)
        budget = 0 if is_rest else (weekend_minutes if is_weekend else weekday_minutes)
        slots.append(
            ScheduledDaySlot(
                day_number=day_number,
                scheduled_date=slot_date,
                is_rest_day=is_rest,
                target_minutes=budget,
            )
        )
    return slots


def isolate_user_prompt(raw_prompt: str) -> str:
    """Wrap untrusted user goal text inside structural XML delimiters."""
    cleaned = _DELIMITER_RE.sub("", raw_prompt).strip()
    cleaned = cleaned[:4000]
    return f"<user_goal_input>\n{cleaned}\n</user_goal_input>"


def compute_preset_cache_key(
    *,
    track: str,
    duration_days: int,
    skill_level: str,
    schema_version: str = "v1",
) -> str:
    """Deterministic SHA-256 cache key for reusable base roadmap templates."""
    canonical = (
        f"{track.strip().lower()}|{duration_days}|{skill_level.strip().lower()}|{schema_version}"
    )
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def estimate_gemini_cost_usd(
    *,
    prompt_tokens: int,
    completion_tokens: int,
    input_rate_per_1m: float = 0.075,
    output_rate_per_1m: float = 0.30,
) -> float:
    """Compute approximate USD cost for usage logging."""
    return round(
        (prompt_tokens / 1_000_000) * input_rate_per_1m
        + (completion_tokens / 1_000_000) * output_rate_per_1m,
        6,
    )

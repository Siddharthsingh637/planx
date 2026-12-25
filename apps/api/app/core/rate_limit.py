"""Bounded sliding-window request limiter for the single-process API."""

import time
from collections import deque
from math import ceil
from typing import Protocol


class RateLimiter(Protocol):
    def check(self, key: str) -> tuple[bool, int]: ...


class SlidingWindowRateLimiter:
    def __init__(self, *, max_requests: int, window_seconds: int, max_keys: int = 4096) -> None:
        self._max_requests = max_requests
        self._window_seconds = window_seconds
        self._max_keys = max_keys
        self._buckets: dict[str, deque[float]] = {}
        self._events: deque[tuple[float, str]] = deque()

    def check(self, key: str, *, now: float | None = None) -> tuple[bool, int]:
        timestamp = time.monotonic() if now is None else now
        cutoff = timestamp - self._window_seconds
        while self._events and self._events[0][0] <= cutoff:
            _, expired_key = self._events.popleft()
            expired_bucket = self._buckets[expired_key]
            expired_bucket.popleft()
            if not expired_bucket:
                del self._buckets[expired_key]

        bucket = self._buckets.get(key)
        if bucket is None:
            if len(self._buckets) >= self._max_keys:
                return False, ceil(self._events[0][0] - cutoff)
            bucket = self._buckets[key] = deque()
        if len(bucket) >= self._max_requests:
            return False, ceil(bucket[0] - cutoff)

        bucket.append(timestamp)
        self._events.append((timestamp, key))
        return True, 0


generation_rate_limiter = SlidingWindowRateLimiter(max_requests=5, window_seconds=3600)
assistant_rate_limiter = SlidingWindowRateLimiter(max_requests=20, window_seconds=60)

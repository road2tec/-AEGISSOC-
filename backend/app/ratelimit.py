"""Small in-memory sliding-window limiter (per process). Enough for a single API instance."""
import threading
import time
from collections import defaultdict, deque

from fastapi import HTTPException, Request

from .config import get_settings

_hits: dict[str, deque] = defaultdict(deque)
_lock = threading.Lock()


def limit_auth(request: Request) -> None:
    key = f"{request.url.path}:{request.client.host if request.client else 'unknown'}"
    limit = get_settings().login_rate_limit
    now = time.monotonic()
    with _lock:
        q = _hits[key]
        while q and now - q[0] > 60:
            q.popleft()
        if len(q) >= limit:
            raise HTTPException(429, "Too many attempts. Try again in a minute.")
        q.append(now)


def reset() -> None:
    with _lock:
        _hits.clear()

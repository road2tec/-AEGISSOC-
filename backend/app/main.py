import json
import logging
import threading
import time
import uuid
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .config import get_settings
from .db import ensure_indexes, get_db
from .routes import alerts, auth, logs, reports, stats
from .security import _secret


class JsonFormatter(logging.Formatter):
    def format(self, r: logging.LogRecord) -> str:
        d = {"time": self.formatTime(r), "level": r.levelname, "logger": r.name, "msg": r.getMessage()}
        d.update(getattr(r, "extra_fields", {}))
        if r.exc_info:
            d["exc"] = self.formatException(r.exc_info)
        return json.dumps(d)


_h = logging.StreamHandler()
_h.setFormatter(JsonFormatter())
logging.basicConfig(level=logging.INFO, handlers=[_h], force=True)
log = logging.getLogger("aegissoc")


def _detection_loop(stop: threading.Event, interval: int) -> None:
    from .detection import run_detection

    while not stop.wait(interval):
        try:
            run_detection()
        except Exception:
            log.exception("background detection failed")


@asynccontextmanager
async def lifespan(app: FastAPI):
    _secret()  # fail fast if JWT_SECRET is missing
    ensure_indexes(get_db())
    stop = threading.Event()
    interval = get_settings().detection_interval_seconds
    if interval > 0:
        threading.Thread(target=_detection_loop, args=(stop, interval), daemon=True).start()
    yield
    stop.set()


app = FastAPI(title="AegisSOC API", version="1.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware, allow_origins=get_settings().cors_list, allow_credentials=False,
    allow_methods=["GET", "POST"], allow_headers=["Authorization", "Content-Type", "X-Ingest-Token"],
    expose_headers=["X-Total-Count"],
)


@app.middleware("http")
async def headers_and_logging(request: Request, call_next):
    rid = uuid.uuid4().hex[:12]
    t0 = time.perf_counter()
    response = await call_next(request)
    response.headers.update({
        "X-Request-ID": rid, "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY",
        "Referrer-Policy": "no-referrer", "Cache-Control": "no-store",
    })
    log.info("request", extra={"extra_fields": {"rid": rid, "method": request.method, "path": request.url.path,
                                                 "status": response.status_code,
                                                 "ms": round((time.perf_counter() - t0) * 1000, 1)}})
    return response


@app.exception_handler(RequestValidationError)
async def validation_error(_req: Request, exc: RequestValidationError):
    errors = [{"field": ".".join(str(x) for x in e["loc"][1:]), "message": e["msg"]} for e in exc.errors()]
    first = errors[0] if errors else {"field": "", "message": "Invalid request"}
    return JSONResponse({"detail": f"{first['field']}: {first['message']}".strip(": "), "errors": errors}, status_code=422)


@app.exception_handler(Exception)
async def unhandled(_req: Request, exc: Exception):
    log.exception("unhandled error")
    detail = "Internal server error"
    if get_settings().environment != "production":
        detail += f" ({type(exc).__name__})"
    return JSONResponse({"detail": detail}, status_code=500)


@app.get("/api/health", tags=["health"])
def health():
    try:
        get_db().command("ping")
        return {"status": "ok", "database": "ok"}
    except Exception:
        return JSONResponse({"status": "degraded", "database": "unreachable"}, status_code=503)


for r in (auth.router, alerts.router, stats.router, reports.router, logs.router):
    app.include_router(r)

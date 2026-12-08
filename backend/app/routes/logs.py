import hmac
from typing import Literal

from fastapi import APIRouter, Depends, Header, HTTPException
from pydantic import BaseModel, Field

from ..config import get_settings
from ..detection import run_detection
from ..ingest import ingest
from ..security import require_analyst

router = APIRouter(prefix="/api", tags=["logs"])


def require_collector(x_ingest_token: str | None = Header(None)) -> None:
    expected = get_settings().ingest_token
    if not expected or not x_ingest_token or not hmac.compare_digest(expected, x_ingest_token):
        raise HTTPException(401, "Invalid ingest token")


class IngestIn(BaseModel):
    source: Literal["firewall", "windows", "linux", "network"]
    host: str | None = Field(None, max_length=255)
    records: list[str] = Field(min_length=1, max_length=5000)


@router.post("/logs/ingest", dependencies=[Depends(require_collector)])
def ingest_logs(body: IngestIn):
    return ingest(body.source, body.host, body.records)


@router.post("/detection/run")
def detection_run(_user: dict = Depends(require_analyst)):
    """Scores all complete, not-yet-scored 5-minute windows and raises alerts."""
    return run_detection()

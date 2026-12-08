from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends

from ..db import get_db
from ..security import current_user
from .alerts import OPEN

router = APIRouter(prefix="/api", tags=["stats"])


@router.get("/stats")
def stats(_user: dict = Depends(current_user)):
    """Severity and source totals over all alerts; over_time = hourly counts for the last 24 h."""
    db = get_db()
    by_sev = {"high": 0, "medium": 0, "low": 0}
    for r in db.alerts.aggregate([{"$group": {"_id": "$severity", "n": {"$sum": 1}}}]):
        if r["_id"] in by_sev:
            by_sev[r["_id"]] = r["n"]
    by_source = [
        {"source": r["_id"], "count": r["n"]}
        for r in db.alerts.aggregate([{"$group": {"_id": "$source", "n": {"$sum": 1}}}, {"$sort": {"_id": 1}}])
    ]
    now = datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0)
    start = now - timedelta(hours=23)
    counts = {
        r["_id"]: r["n"]
        for r in db.alerts.aggregate([
            {"$match": {"created_at": {"$gte": start}}},
            {"$group": {"_id": {"$dateTrunc": {"date": "$created_at", "unit": "hour"}}, "n": {"$sum": 1}}},
        ])
    }
    counts = {k.replace(tzinfo=timezone.utc) if k.tzinfo is None else k: v for k, v in counts.items()}
    over_time = [{"time": (start + timedelta(hours=i)).isoformat(), "count": counts.get(start + timedelta(hours=i), 0)} for i in range(24)]
    return {
        "by_severity": by_sev,
        "by_source": by_source,
        "over_time": over_time,
        "open_alerts": db.alerts.count_documents({"status": {"$in": OPEN}}),
        "awaiting_approval": db.alerts.count_documents({"status": "awaiting_approval"}),
    }

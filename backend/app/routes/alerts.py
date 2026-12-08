from datetime import datetime

from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from pydantic import BaseModel, Field
from pymongo import ReturnDocument

from ..audit import audit
from ..db import get_db
from ..notify import notify_decision
from ..security import current_user, require_analyst

router = APIRouter(prefix="/api/alerts", tags=["alerts"])

SEVERITIES = ("high", "medium", "low")
SOURCES = ("firewall", "windows", "linux", "network")
STATUSES = ("new", "explained", "triaged", "awaiting_approval", "closed", "dismissed")
OPEN = ["new", "explained", "triaged", "awaiting_approval"]


def alert_out(d: dict) -> dict:
    return {
        "id": str(d["_id"]),
        "created_at": d["created_at"].isoformat(),
        "source": d["source"],
        "host": d.get("host"),
        "src_ip": d.get("src_ip"),
        "user": d.get("user"),
        "category": d.get("category"),
        "technique": d.get("technique"),
        "severity": d["severity"],
        "status": d["status"],
        "if_score": d["if_score"],
        "ae_score": d["ae_score"],
        "top_features": d.get("top_features", []),
        "explanation": d.get("explanation"),
        "sources": d.get("sources", []),
        "suggested_action": d.get("suggested_action"),
    }


def _oid(alert_id: str) -> ObjectId:
    if not ObjectId.is_valid(alert_id):
        raise HTTPException(404, "Alert not found")
    return ObjectId(alert_id)


@router.get("")
def list_alerts(
    response: Response,
    severity: str | None = Query(None),
    source: str | None = Query(None),
    status: str | None = Query(None),
    since: datetime | None = Query(None),
    limit: int = Query(200, ge=1, le=1000),
    offset: int = Query(0, ge=0),
    _user: dict = Depends(current_user),
):
    q: dict = {}
    for name, val, allowed in (("severity", severity, SEVERITIES), ("source", source, SOURCES), ("status", status, STATUSES)):
        if val:
            if val not in allowed:
                raise HTTPException(422, f"Invalid {name}")
            q[name] = val
    if since:
        q["created_at"] = {"$gte": since}
    db = get_db()
    response.headers["X-Total-Count"] = str(db.alerts.count_documents(q))
    cur = db.alerts.find(q).sort("created_at", -1).skip(offset).limit(limit)
    return [alert_out(d) for d in cur]


@router.get("/{alert_id}")
def get_alert(alert_id: str, _user: dict = Depends(current_user)):
    d = get_db().alerts.find_one({"_id": _oid(alert_id)})
    if not d:
        raise HTTPException(404, "Alert not found")
    return alert_out(d)


class DecisionIn(BaseModel):
    decision: str = Field(pattern="^(approve|reject)$")
    note: str | None = Field(None, max_length=1000)


@router.post("/{alert_id}/decision")
def decide(alert_id: str, body: DecisionIn, user: dict = Depends(require_analyst)):
    oid = _oid(alert_id)
    new_status = "closed" if body.decision == "approve" else "dismissed"
    # Atomic: only one decision can win on an open alert.
    d = get_db().alerts.find_one_and_update(
        {"_id": oid, "status": {"$in": OPEN}},
        {"$set": {"status": new_status, "decision": {"by": user["email"], "decision": body.decision, "note": body.note}}},
        return_document=ReturnDocument.AFTER,
    )
    if not d:
        if get_db().alerts.find_one({"_id": oid}, {"_id": 1}):
            raise HTTPException(409, "A decision was already recorded for this alert")
        raise HTTPException(404, "Alert not found")
    audit("alert_decision", user["email"], alert_id=alert_id, decision=body.decision, note=body.note)
    notify_decision(d)
    return alert_out(d)

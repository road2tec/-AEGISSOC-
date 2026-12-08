from fastapi import APIRouter, Depends, HTTPException, Response

from ..db import get_db
from ..report_pdf import build_pdf
from ..security import current_user
from .alerts import _oid

router = APIRouter(prefix="/api/reports", tags=["reports"])


@router.get("/{alert_id}")
def report(alert_id: str, _user: dict = Depends(current_user)):
    d = get_db().alerts.find_one({"_id": _oid(alert_id)})
    if not d:
        raise HTTPException(404, "Alert not found")
    if d["status"] not in ("closed", "dismissed"):
        raise HTTPException(409, "A report is available once the alert is closed or dismissed")
    return Response(
        build_pdf(d),
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="aegissoc-incident-{alert_id}.pdf"'},
    )

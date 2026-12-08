import concurrent.futures as cf
from datetime import datetime, timedelta, timezone

from bson import ObjectId

from app.db import get_db


def _insert(**kw):
    doc = {"created_at": datetime.now(timezone.utc), "source": "linux", "host": "web1", "src_ip": "1.2.3.4",
           "user": "bob", "category": "Brute-force login attempt", "technique": {"id": "T1110", "name": "Brute Force"},
           "severity": "high", "status": "awaiting_approval", "if_score": 0.7, "ae_score": 0.09,
           "top_features": [{"name": "failed_logins", "value": 4.2}], "explanation": None, "sources": [],
           "suggested_action": "Block the IP", "window_start": datetime.now(timezone.utc) - timedelta(minutes=ObjectId().binary[-1])}
    doc.update(kw)
    doc["window_start"] = doc["window_start"] + timedelta(microseconds=int(ObjectId().binary[-3:].hex(), 16))
    return str(get_db().alerts.insert_one(doc).inserted_id)


def test_list_shape_filters_and_pagination(client, viewer):
    a = _insert(source="firewall", severity="medium", status="triaged")
    r = client.get("/api/alerts?source=firewall&severity=medium", headers=viewer)
    assert r.status_code == 200 and isinstance(r.json(), list)
    item = next(x for x in r.json() if x["id"] == a)
    assert set(item) == {"id", "created_at", "source", "host", "src_ip", "user", "category", "technique", "severity",
                         "status", "if_score", "ae_score", "top_features", "explanation", "sources", "suggested_action"}
    assert all(x["source"] == "firewall" for x in r.json())
    assert int(r.headers["X-Total-Count"]) >= 1
    assert len(client.get("/api/alerts?limit=1", headers=viewer).json()) == 1
    assert client.get("/api/alerts?severity=bogus", headers=viewer).status_code == 422
    future = (datetime.now(timezone.utc) + timedelta(days=1)).isoformat().replace("+00:00", "Z")
    assert client.get("/api/alerts", params={"since": future}, headers=viewer).json() == []


def test_get_alert(client, viewer):
    a = _insert()
    assert client.get(f"/api/alerts/{a}", headers=viewer).json()["id"] == a
    assert client.get("/api/alerts/not-an-id", headers=viewer).status_code == 404
    assert client.get(f"/api/alerts/{ObjectId()}", headers=viewer).status_code == 404


def test_viewer_cannot_decide(client, viewer):
    a = _insert()
    r = client.post(f"/api/alerts/{a}/decision", json={"decision": "approve"}, headers=viewer)
    assert r.status_code == 403
    assert get_db().alerts.find_one({"_id": ObjectId(a)})["status"] == "awaiting_approval"


def test_approve_reject_and_audit(client, analyst):
    a = _insert()
    r = client.post(f"/api/alerts/{a}/decision", json={"decision": "approve", "note": "blocked"}, headers=analyst)
    assert r.status_code == 200 and r.json()["status"] == "closed"
    assert client.post(f"/api/alerts/{a}/decision", json={"decision": "reject"}, headers=analyst).status_code == 409
    assert get_db().audit_log.find_one({"action": "alert_decision", "alert_id": a})["note"] == "blocked"
    b = _insert()
    assert client.post(f"/api/alerts/{b}/decision", json={"decision": "reject"}, headers=analyst).json()["status"] == "dismissed"
    assert client.post(f"/api/alerts/{b}/decision", json={"decision": "maybe"}, headers=analyst).status_code == 422


def test_concurrent_decisions_only_one_wins(client, analyst):
    a = _insert()
    def go(d):
        return client.post(f"/api/alerts/{a}/decision", json={"decision": d}, headers=analyst).status_code
    with cf.ThreadPoolExecutor(8) as ex:
        codes = list(ex.map(go, ["approve", "reject"] * 4))
    assert codes.count(200) == 1 and codes.count(409) == 7


def test_report_pdf(client, analyst):
    a = _insert(explanation="Many failed logins <script>")
    assert client.get(f"/api/reports/{a}", headers=analyst).status_code == 409
    client.post(f"/api/alerts/{a}/decision", json={"decision": "approve"}, headers=analyst)
    r = client.get(f"/api/reports/{a}", headers=analyst)
    assert r.status_code == 200 and r.headers["content-type"] == "application/pdf" and r.content[:4] == b"%PDF"


def test_stats(client, viewer):
    _insert(severity="medium", status="triaged", source="network")
    s = client.get("/api/stats", headers=viewer).json()
    assert set(s["by_severity"]) == {"high", "medium", "low"} and len(s["over_time"]) == 24
    assert sum(p["count"] for p in s["over_time"]) >= 1
    assert any(x["source"] == "network" for x in s["by_source"])
    assert s["open_alerts"] >= s["awaiting_approval"]

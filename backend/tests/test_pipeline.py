"""End to end: ingest logs over the API, train on normal windows, ingest an attack, detect, decide."""
import random
from datetime import datetime, timedelta, timezone

from app import detection
from app.db import get_db

H = {"X-Ingest-Token": "test-ingest-token"}
BASE = datetime(2026, 11, 2, 0, 0, tzinfo=timezone.utc)


def _line(ts, msg):
    return f"{ts.isoformat()} web9 {msg}"


def test_ingest_requires_token(client):
    body = {"source": "linux", "records": ["x"]}
    assert client.post("/api/logs/ingest", json=body).status_code == 401
    assert client.post("/api/logs/ingest", json=body, headers={"X-Ingest-Token": "wrong"}).status_code == 401
    assert client.post("/api/logs/ingest", json={"source": "mainframe", "records": ["x"]}, headers=H).status_code == 422


def test_full_pipeline(client, analyst, viewer):
    rnd = random.Random(1)
    normal = []
    for w in range(300):  # 300 normal 5-minute windows: a login or two, occasional typo
        t = BASE + timedelta(minutes=5 * w, seconds=10)
        for k in range(rnd.randint(1, 2)):
            normal.append(_line(t + timedelta(seconds=k), f"sshd[1]: Accepted password for alice from 10.0.0.{rnd.randint(2, 5)} port 1 ssh2"))
        if rnd.random() < 0.2:
            normal.append(_line(t + timedelta(seconds=30), "sshd[1]: Failed password for alice from 10.0.0.2 port 1 ssh2"))
    normal.append("unparseable line")
    r = client.post("/api/logs/ingest", json={"source": "linux", "host": "web9", "records": normal}, headers=H)
    assert r.json()["unparsed"] == 1 and r.json()["parsed"] == len(normal) - 1
    assert get_db().raw_logs.count_documents({"parsed": False}) >= 1

    end = BASE + timedelta(minutes=5 * 300)
    info = detection.train(detection.build_windows(BASE, end))
    assert info["windows"] == 300 and info["if_threshold"] > 0

    t = end + timedelta(minutes=1)
    attack = [_line(t + timedelta(seconds=i), f"sshd[1]: Failed password for invalid user u{i % 12} from 203.0.113.7 port 1 ssh2")
              for i in range(60)]
    client.post("/api/logs/ingest", json={"source": "linux", "host": "web9", "records": attack}, headers=H)

    assert client.post("/api/detection/run", headers=viewer).status_code == 403
    get_db().detector_state.update_one({"_id": "checkpoint"}, {"$set": {"until": end}}, upsert=True)
    res = detection.run_detection(now=end + timedelta(minutes=10))
    assert res["scored_windows"] == 1 and res["alerts"] == 1

    alerts = client.get("/api/alerts?source=linux", headers=analyst).json()
    a = next(x for x in alerts if x["src_ip"] == "203.0.113.7")
    assert a["severity"] in ("high", "medium") and a["technique"]["id"] == "T1110"
    assert a["status"] == "awaiting_approval" and a["suggested_action"] and a["explanation"] is None
    assert any(s["ref"] == "PB-BRUTE-FORCE" for s in a["sources"])
    assert a["top_features"][0]["name"] in ("failed_logins", "distinct_users_per_ip")

    # re-running does not duplicate alerts
    get_db().detector_state.update_one({"_id": "checkpoint"}, {"$set": {"until": end}})
    assert detection.run_detection(now=end + timedelta(minutes=10))["alerts"] == 0

    assert client.post(f"/api/alerts/{a['id']}/decision", json={"decision": "approve"}, headers=analyst).json()["status"] == "closed"
    assert client.get(f"/api/reports/{a['id']}", headers=analyst).content[:4] == b"%PDF"


def test_llm_explanation_used_when_available(monkeypatch, client):
    from app import llm, pipeline
    monkeypatch.setattr(llm, "explain", lambda prompt: "Explained [T1046]" if "user-" in prompt and "carol" not in prompt else None)
    doc = {"created_at": datetime.now(timezone.utc), "source": "firewall", "host": "fw", "src_ip": "9.9.9.9", "user": "carol",
           "severity": "medium", "status": "new", "if_score": 0.6, "ae_score": 0.2, "window_start": BASE,
           "top_features": [{"name": "distinct_dst_ports", "value": 5.0}]}
    doc["_id"] = get_db().alerts.insert_one(doc).inserted_id
    out = pipeline.process_alert(doc)
    assert out["explanation"] == "Explained [T1046]"  # username masked in the prompt
    assert out["technique"]["id"] == "T1046" and out["status"] == "awaiting_approval"


def test_no_models_no_alerts(client, monkeypatch):
    monkeypatch.setattr(detection, "load_models", lambda: None)
    assert detection.run_detection()["alerts"] == 0

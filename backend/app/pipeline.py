"""What happens to a new alert (report sections 3.7-3.9):
1. Threat Detection agent - classify by the dominant feature (T1110 brute force, T1046 scanning).
2. RAG + LLM - retrieve ATT&CK / playbook docs and ask the LLM for an explanation (if configured).
3. Malware Analysis agent - check the source IP against knowledge_base/iocs.json.
4. Incident Response agent - suggest the matching playbook action; such alerts wait for analyst approval.
5. Notify by email / Telegram if configured.
The Report agent is the PDF endpoint (/api/reports/{id})."""
import hashlib
import logging

from . import knowledge, llm
from .db import get_db
from .notify import notify_new_alert

log = logging.getLogger("aegissoc.pipeline")

_TECHNIQUES = {
    "failed_logins": ("T1110", "Brute Force", "Brute-force login attempt"),
    "distinct_users_per_ip": ("T1110", "Brute Force", "Brute-force login attempt"),
    "distinct_dst_ports": ("T1046", "Network Service Discovery", "Network service scanning"),
    "connections_denied": ("T1046", "Network Service Discovery", "Network service scanning"),
}


def _mask(user: str | None) -> str | None:
    return None if not user else "user-" + hashlib.sha256(user.encode()).hexdigest()[:8]


def classify(alert: dict) -> tuple[str | None, dict | None]:
    for f in alert.get("top_features", []):
        if f["value"] > 0 and f["name"] in _TECHNIQUES:
            tid, tname, cat = _TECHNIQUES[f["name"]]
            return cat, {"id": tid, "name": tname}
        break  # only the dominant feature decides
    return None, None


def process_alert(alert: dict) -> dict:
    db = get_db()
    update: dict = {}
    category, technique = classify(alert)
    update["category"], update["technique"] = category, technique

    feats = ", ".join(f"{f['name']}={f['value']}" for f in alert["top_features"])
    query = " ".join(filter(None, [category, technique and technique["id"], feats]))
    docs = knowledge.retrieve(query)
    update["sources"] = [{"title": d["title"], "ref": d["ref"]} for d in docs]

    prompt = (f"Alert: source={alert['source']} host={alert.get('host')} src_ip={alert.get('src_ip')} "
              f"user={_mask(alert.get('user'))} severity={alert['severity']}\n"
              f"Isolation Forest score {alert['if_score']}, autoencoder error {alert['ae_score']}.\n"
              f"Most unusual features (z-scores): {feats}\nCategory: {category or 'unclassified'}\n\nReferences:\n"
              + "\n".join(f"[{d['ref']}] {d['title']}: {d['text']}" for d in docs))
    try:
        update["explanation"] = llm.explain(prompt)
    except Exception:
        log.exception("explanation step failed")
        update["explanation"] = None

    if alert.get("src_ip") and alert["src_ip"] in knowledge.iocs():
        update["severity"] = "high"
        update["sources"].append({"title": "Source IP matches a known IOC", "ref": alert["src_ip"]})

    pb = next((p for p in knowledge.playbooks() if technique and p.get("technique") == technique["id"]), None)
    update["suggested_action"] = pb["action"] if pb else None
    if pb and not any(s["ref"] == pb["ref"] for s in update["sources"]):
        update["sources"].append({"title": pb["title"], "ref": pb["ref"]})
    update["status"] = "awaiting_approval" if pb else ("explained" if update["explanation"] else "triaged")

    db.alerts.update_one({"_id": alert["_id"], "status": "new"}, {"$set": update})
    alert.update(update)
    notify_new_alert(alert)
    return alert

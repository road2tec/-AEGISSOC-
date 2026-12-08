"""Feature windows + Isolation Forest + Autoencoder scoring (report sections 3.4-3.6).

- Events are grouped into 5-minute windows per (source, host).
- Eight features per window. Thresholds = 99th percentile of each model's score on held-out normal windows.
- Alert if either model exceeds its threshold; severity high if both, else medium.
- The autoencoder is a d-32-16-8-16-32-d network trained to reconstruct its input (MSE). It uses
  scikit-learn's MLPRegressor rather than TensorFlow so the backend has one ML dependency.
Without trained models (scripts/train_models.py) nothing is scored and no alerts are raised.
"""
import logging
import math
import os
from collections import Counter
from datetime import datetime, timedelta, timezone

import joblib
import numpy as np
from pymongo.errors import DuplicateKeyError
from sklearn.ensemble import IsolationForest
from sklearn.neural_network import MLPRegressor
from sklearn.preprocessing import StandardScaler

from .config import get_settings
from .db import get_db

log = logging.getLogger("aegissoc.detection")

FEATURES = ["failed_logins", "distinct_users_per_ip", "distinct_dst_ports", "bytes_out",
            "connections_denied", "new_process_count", "off_hours_flag", "privilege_events"]


def _floor(ts: datetime, minutes: int) -> datetime:
    return ts - timedelta(minutes=ts.minute % minutes, seconds=ts.second, microseconds=ts.microsecond)


def build_windows(start: datetime, end: datetime) -> list[dict]:
    """Feature windows for events with start <= timestamp < end."""
    s = get_settings()
    groups: dict[tuple, list] = {}
    proj = {"timestamp": 1, "source": 1, "host": 1, "src_ip": 1, "user": 1, "dst_port": 1, "event_type": 1, "bytes": 1}
    for ev in get_db().events.find({"timestamp": {"$gte": start, "$lt": end}}, proj):
        key = (ev["source"], ev.get("host"), _floor(ev["timestamp"], s.window_minutes))
        groups.setdefault(key, []).append(ev)
    out = []
    for (source, host, wstart), evs in groups.items():
        types = Counter(e.get("event_type") for e in evs)
        users_by_ip: dict[str, set] = {}
        for e in evs:
            if e.get("src_ip") and e.get("user"):
                users_by_ip.setdefault(e["src_ip"], set()).add(e["user"])
        hour = wstart.astimezone().hour
        feats = {
            "failed_logins": types["auth_failure"],
            "distinct_users_per_ip": max((len(u) for u in users_by_ip.values()), default=0),
            "distinct_dst_ports": len({e["dst_port"] for e in evs if e.get("dst_port") is not None}),
            "bytes_out": math.log1p(sum(e.get("bytes") or 0 for e in evs)),
            "connections_denied": types["conn_denied"],
            "new_process_count": types["process_start"],
            "off_hours_flag": int(not (s.work_hours_start <= hour < s.work_hours_end)),
            "privilege_events": types["privilege"],
        }
        ips = Counter(e["src_ip"] for e in evs if e.get("src_ip"))
        users = Counter(e["user"] for e in evs if e.get("user"))
        out.append({"source": source, "host": host, "window_start": wstart, "features": feats,
                    "src_ip": ips.most_common(1)[0][0] if ips else None,
                    "user": users.most_common(1)[0][0] if users else None})
    return out


def _matrix(windows: list[dict]) -> np.ndarray:
    return np.array([[w["features"][f] for f in FEATURES] for w in windows], dtype=float)


def _model_path() -> str:
    return os.path.join(get_settings().models_dir, "detector.joblib")


def train(windows: list[dict], seed: int = 42) -> dict:
    """Trains both models on windows assumed to be normal. Returns the thresholds."""
    if len(windows) < 50:
        raise ValueError(f"Need at least 50 normal windows to train, got {len(windows)}")
    X = _matrix(windows)
    rng = np.random.default_rng(seed)
    idx = rng.permutation(len(X))
    cut = int(len(X) * 0.8)
    Xtr, Xho = X[idx[:cut]], X[idx[cut:]]
    scaler = StandardScaler().fit(Xtr)
    iforest = IsolationForest(n_estimators=100, max_samples=min(256, len(Xtr)), random_state=seed).fit(Xtr)
    ae = MLPRegressor(hidden_layer_sizes=(32, 16, 8, 16, 32), max_iter=500, random_state=seed)
    ae.fit(scaler.transform(Xtr), scaler.transform(Xtr))
    bundle = {"scaler": scaler, "iforest": iforest, "ae": ae, "features": FEATURES}
    bundle["if_threshold"] = float(np.percentile(_if_scores(bundle, Xho), 99))
    bundle["ae_threshold"] = float(np.percentile(_ae_scores(bundle, Xho), 99))
    os.makedirs(get_settings().models_dir, exist_ok=True)
    joblib.dump(bundle, _model_path())
    return {"windows": len(X), "if_threshold": bundle["if_threshold"], "ae_threshold": bundle["ae_threshold"]}


def _if_scores(b, X):
    return -b["iforest"].score_samples(X)  # higher = more anomalous


def _ae_scores(b, X):
    Z = b["scaler"].transform(X)
    return ((b["ae"].predict(Z) - Z) ** 2).mean(axis=1)


def load_models() -> dict | None:
    return joblib.load(_model_path()) if os.path.exists(_model_path()) else None


def score(bundle: dict, windows: list[dict]) -> list[dict]:
    """Returns the anomalous windows with scores, severity and top features."""
    if not windows:
        return []
    X = _matrix(windows)
    ifs, aes = _if_scores(bundle, X), _ae_scores(bundle, X)
    Z = bundle["scaler"].transform(X)
    out = []
    for w, i, a, z in zip(windows, ifs, aes, Z):
        if_hit, ae_hit = i > bundle["if_threshold"], a > bundle["ae_threshold"]
        if not (if_hit or ae_hit):
            continue
        top = sorted(range(len(FEATURES)), key=lambda k: -abs(z[k]))[:3]
        out.append({**w, "if_score": round(float(i), 4), "ae_score": round(float(a), 4),
                    "severity": "high" if if_hit and ae_hit else "medium",
                    "top_features": [{"name": FEATURES[k], "value": round(float(z[k]), 2)} for k in top]})
    return out


def run_detection(now: datetime | None = None) -> dict:
    """Scores complete windows since the last checkpoint and creates alerts."""
    from .pipeline import process_alert  # local import to avoid a cycle

    bundle = load_models()
    if bundle is None:
        return {"scored_windows": 0, "alerts": 0, "detail": "No trained models. Run scripts/train_models.py first."}
    db = get_db()
    minutes = get_settings().window_minutes
    end = _floor(now or datetime.now(timezone.utc), minutes)
    state = db.detector_state.find_one({"_id": "checkpoint"})
    if state:
        start = state["until"]
    else:
        first = db.events.find_one({}, {"timestamp": 1}, sort=[("timestamp", 1)])
        if not first:
            return {"scored_windows": 0, "alerts": 0}
        start = _floor(first["timestamp"], minutes)
    if start >= end:
        return {"scored_windows": 0, "alerts": 0}
    windows = build_windows(start, end)
    created = 0
    for hit in score(bundle, windows):
        doc = {"created_at": datetime.now(timezone.utc), "status": "new", "category": None, "technique": None,
               "explanation": None, "sources": [], "suggested_action": None, **hit}
        try:
            doc["_id"] = db.alerts.insert_one(doc).inserted_id
        except DuplicateKeyError:
            continue  # this window already produced an alert
        created += 1
        process_alert(doc)
    db.detector_state.update_one({"_id": "checkpoint"}, {"$set": {"until": end}}, upsert=True)
    log.info("detection run: %d windows, %d alerts", len(windows), created)
    return {"scored_windows": len(windows), "alerts": created}

"""MongoDB connection and index setup. Index creation is idempotent and never drops data."""
from pymongo import ASCENDING, DESCENDING, MongoClient
from pymongo.database import Database

from .config import get_settings

_client: MongoClient | None = None


def get_db() -> Database:
    global _client
    s = get_settings()
    if _client is None:
        _client = MongoClient(s.mongo_uri, serverSelectionTimeoutMS=5000, tz_aware=True)
    return _client[s.mongo_db]


def ensure_indexes(db: Database) -> None:
    db.users.create_index("email", unique=True)
    db.revoked_tokens.create_index("jti", unique=True)
    db.revoked_tokens.create_index("expires_at", expireAfterSeconds=0)
    db.events.create_index([("timestamp", ASCENDING)])
    db.events.create_index([("source", ASCENDING), ("host", ASCENDING), ("timestamp", ASCENDING)])
    db.alerts.create_index([("created_at", DESCENDING)])
    db.alerts.create_index([("status", ASCENDING), ("severity", ASCENDING)])
    db.alerts.create_index([("source", ASCENDING), ("host", ASCENDING), ("window_start", ASCENDING)], unique=True)
    db.audit_log.create_index([("at", DESCENDING)])

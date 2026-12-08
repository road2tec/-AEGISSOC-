from datetime import datetime, timezone

from .db import get_db


def audit(action: str, actor: str | None, **details) -> None:
    get_db().audit_log.insert_one({"at": datetime.now(timezone.utc), "action": action, "actor": actor, **details})

from datetime import datetime, timezone

from .db import get_db
from .parsers import PARSERS


def ingest(source: str, host: str | None, records: list[str]) -> dict:
    """Stores every raw record and a normalized event for each record that parses."""
    now = datetime.now(timezone.utc)
    parse = PARSERS[source]
    raws, events = [], []
    for raw in records:
        ev = parse(raw)
        raws.append({"source": source, "host": host, "raw": raw, "received_at": now, "parsed": ev is not None})
        if ev:
            ev["host"] = ev["host"] or host
            ev["received_at"] = now
            events.append(ev)
    db = get_db()
    db.raw_logs.insert_many(raws)
    if events:
        db.events.insert_many(events)
    return {"received": len(records), "parsed": len(events), "unparsed": len(records) - len(events)}

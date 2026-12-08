"""Change a user's role. Usage: python -m scripts.set_role user@example.com analyst"""
import sys

from app.db import get_db

email, role = sys.argv[1].lower(), sys.argv[2]
if role not in ("viewer", "analyst"):
    sys.exit("role must be viewer or analyst")
r = get_db().users.update_one({"email": email}, {"$set": {"role": role}})
print("updated" if r.matched_count else "no such user")

"""Tests run against the real MongoDB at MONGO_URI using a throwaway database
aegissoc_test_<random>, which is dropped at the end. No other database is touched."""
import os
import secrets
import tempfile
import uuid

import pytest

TEST_DB = f"aegissoc_test_{uuid.uuid4().hex[:10]}"
os.environ.update({
    "MONGO_DB": TEST_DB,
    "JWT_SECRET": secrets.token_urlsafe(48),
    "INGEST_TOKEN": "test-ingest-token",
    "MODELS_DIR": tempfile.mkdtemp(prefix="aegis-models-"),
    "DEFAULT_ROLE": "viewer",
    "ANTHROPIC_API_KEY": "", "SMTP_HOST": "", "TELEGRAM_BOT_TOKEN": "",
    "DETECTION_INTERVAL_SECONDS": "0",
})

from fastapi.testclient import TestClient  # noqa: E402

from app import ratelimit  # noqa: E402
from app.db import get_db  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture(scope="session")
def client():
    assert get_db().name.startswith("aegissoc_test_")
    with TestClient(app) as c:
        yield c
    get_db().client.drop_database(TEST_DB)


@pytest.fixture(autouse=True)
def _reset_limits():
    ratelimit.reset()


def make_user(client, role="viewer"):
    email = f"u{uuid.uuid4().hex[:8]}@example.com"
    r = client.post("/api/auth/register", json={"name": "Test User", "email": email, "password": "correct-horse-1"})
    assert r.status_code == 201, r.text
    if role != "viewer":
        get_db().users.update_one({"email": email}, {"$set": {"role": role}})
    return email, {"Authorization": f"Bearer {r.json()['token']}"}


@pytest.fixture
def viewer(client):
    return make_user(client)[1]


@pytest.fixture
def analyst(client):
    return make_user(client, "analyst")[1]

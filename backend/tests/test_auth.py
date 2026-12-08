import concurrent.futures as cf

from app.db import get_db


def test_register_login_me_logout(client):
    r = client.post("/api/auth/register", json={"name": "Ana", "email": "Ana@Example.com", "password": "s3cret-pass"})
    assert r.status_code == 201
    body = r.json()
    assert body["user"] == {"name": "Ana", "email": "ana@example.com", "role": "viewer"} and body["token"]
    stored = get_db().users.find_one({"email": "ana@example.com"})
    assert stored["password_hash"] != "s3cret-pass" and stored["password_hash"].startswith("$2")
    assert "password" not in r.text and "password_hash" not in r.text

    r = client.post("/api/auth/login", json={"email": "ana@example.com", "password": "s3cret-pass"})
    assert r.status_code == 200
    h = {"Authorization": f"Bearer {r.json()['token']}"}
    assert client.get("/api/auth/me", headers=h).json()["email"] == "ana@example.com"
    assert client.post("/api/auth/logout", headers=h).status_code == 200
    assert client.get("/api/auth/me", headers=h).status_code == 401  # revoked


def test_duplicate_and_bad_credentials(client):
    p = {"name": "Bo", "email": "bo@example.com", "password": "s3cret-pass"}
    assert client.post("/api/auth/register", json=p).status_code == 201
    r = client.post("/api/auth/register", json=p)
    assert r.status_code == 409 and isinstance(r.json()["detail"], str)
    r = client.post("/api/auth/login", json={"email": "bo@example.com", "password": "wrong-pass"})
    assert r.status_code == 401 and r.json()["detail"] == "Invalid email or password"
    r = client.post("/api/auth/login", json={"email": "nobody@example.com", "password": "wrong-pass"})
    assert r.status_code == 401


def test_validation_errors_are_strings(client):
    r = client.post("/api/auth/register", json={"name": "C", "email": "not-an-email", "password": "short"})
    assert r.status_code == 422
    assert isinstance(r.json()["detail"], str) and r.json()["errors"]


def test_concurrent_duplicate_registration(client):
    p = {"name": "Dup", "email": "dup@example.com", "password": "s3cret-pass"}
    with cf.ThreadPoolExecutor(5) as ex:
        codes = list(ex.map(lambda _: client.post("/api/auth/register", json=p).status_code, range(5)))
    assert sorted(codes) == [201, 409, 409, 409, 409]
    assert get_db().users.count_documents({"email": "dup@example.com"}) == 1


def test_rate_limit(client):
    codes = [client.post("/api/auth/login", json={"email": "x@example.com", "password": "nope"}).status_code for _ in range(11)]
    assert codes[-1] == 429 and codes[0] == 401


def test_bad_tokens(client):
    assert client.get("/api/alerts").status_code == 401
    assert client.get("/api/alerts", headers={"Authorization": "Bearer abc.def.ghi"}).status_code == 401
    import jwt
    forged = jwt.encode({"sub": "x", "jti": "y", "exp": 9999999999}, "wrong-secret-wrong-secret-wrong-secret", algorithm="HS256")
    assert client.get("/api/alerts", headers={"Authorization": f"Bearer {forged}"}).status_code == 401


def test_inactive_user_rejected(client):
    from tests.conftest import make_user
    email, h = make_user(client)
    get_db().users.update_one({"email": email}, {"$set": {"active": False}})
    assert client.get("/api/auth/me", headers=h).status_code == 401

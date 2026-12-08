def test_health_and_headers(client):
    r = client.get("/api/health")
    assert r.json() == {"status": "ok", "database": "ok"}
    assert r.headers["X-Content-Type-Options"] == "nosniff" and r.headers["X-Frame-Options"] == "DENY"


def test_cors(client):
    r = client.options("/api/alerts", headers={"Origin": "http://localhost:5173", "Access-Control-Request-Method": "GET"})
    assert r.headers["access-control-allow-origin"] == "http://localhost:5173"
    r = client.options("/api/alerts", headers={"Origin": "http://evil.example", "Access-Control-Request-Method": "GET"})
    assert "access-control-allow-origin" not in r.headers


def test_unknown_route_json(client):
    r = client.get("/api/nope")
    assert r.status_code == 404 and r.json() == {"detail": "Not Found"}


def test_nosql_injection_in_login(client):
    r = client.post("/api/auth/login", json={"email": {"$ne": None}, "password": {"$ne": None}})
    assert r.status_code == 422

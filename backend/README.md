# AegisSOC backend

FastAPI + MongoDB backend for the AegisSOC frontend (`../frontend`).

## Run locally

```powershell
cd backend
python -m venv .venv
.venv\Scripts\pip install -r requirements.txt
copy .env.example .env      # then set JWT_SECRET and INGEST_TOKEN
.venv\Scripts\python -m uvicorn app.main:app --port 8000
```
The frontend dev server (`npm run dev` in `../frontend`) proxies `/api` to port 8000.

With Docker: `docker compose up --build` (fill `.env` first).

## Getting alerts

1. **Send logs** — `POST /api/logs/ingest` with header `X-Ingest-Token` and body
   `{"source": "linux|windows|firewall|network", "host": "optional", "records": ["raw line", ...]}` (max 5000 lines).
   Formats: Winlogbeat JSON (4624/4625/4672/4688), Linux syslog (sshd, sudo), iptables/UFW, Cisco IOS.
2. **Train** on a period you know was normal (≥ 50 five-minute windows):
   `python -m scripts.train_models --start 2026-11-01T00:00:00+00:00 --end 2026-11-08T00:00:00+00:00`
3. **Detect** — `python -m scripts.run_detection`, `POST /api/detection/run` (analyst), or set `DETECTION_INTERVAL_SECONDS`.
4. Make a user an analyst so they can approve actions: `python -m scripts.set_role user@example.com analyst`.

## API

All responses are JSON; errors are `{"detail": "message"}` (422 also has `errors: [{field, message}]`).
Authenticated endpoints need `Authorization: Bearer <token>`.

| Method | Path | Who | Notes |
|---|---|---|---|
| GET | /api/health | public | 503 if MongoDB is unreachable |
| POST | /api/auth/register | public | `{name,email,password(8+)}` → 201 `{token,user}`; 409 duplicate |
| POST | /api/auth/login | public | `{email,password}` → `{token,user}`; 401; 429 rate limit |
| POST | /api/auth/logout | user | revokes the token |
| GET | /api/auth/me | user | `{name,email,role}` |
| GET | /api/alerts | user | filters `severity, source, status, since`; `limit` (≤1000), `offset`; header `X-Total-Count` |
| GET | /api/alerts/{id} | user | 404 if missing |
| POST | /api/alerts/{id}/decision | analyst | `{decision: approve\|reject, note?}` → closed / dismissed; 409 if already decided |
| GET | /api/stats | user | totals + hourly counts for the last 24 h |
| GET | /api/reports/{id} | user | PDF; 409 until the alert is closed or dismissed |
| POST | /api/logs/ingest | collector | `X-Ingest-Token` |
| POST | /api/detection/run | analyst | score new complete windows |

Interactive docs: http://localhost:8000/docs

## How detection works

Events → 5-minute windows per (source, host) → 8 features (failed_logins, distinct_users_per_ip,
distinct_dst_ports, bytes_out (log1p), connections_denied, new_process_count, off_hours_flag, privilege_events).
Isolation Forest (100 trees, ψ=256) and an autoencoder (d-32-16-8-16-32-d, scikit-learn MLP) each get a threshold at
the 99th percentile of held-out normal windows. Either over threshold → alert; both → high, one → medium.

New alerts go through: classification (T1110 / T1046 from the dominant feature) → retrieval over
`knowledge_base/*.json` → Claude explanation (only if `ANTHROPIC_API_KEY` is set; user names are hashed in the prompt)
→ IOC check against `knowledge_base/iocs.json` → playbook action (status `awaiting_approval`, else `triaged`/`explained`)
→ email/Telegram if configured.

## Tests

Tests use the MongoDB at `MONGO_URI` with a throwaway `aegissoc_test_<random>` database that is dropped afterwards.

```powershell
$env:PYTEST_DISABLE_PLUGIN_AUTOLOAD=1; .venv\Scripts\python -m pytest -q
```
Browser test against a running backend + frontend: `../frontend/scripts/e2e-backend.mjs` (see the header comment).

## Limits to know

- Single instance: the login rate limiter and the background detection thread live in one process.
- Detection keeps a checkpoint; events that arrive after their window was scored are not re-scored.
- Ingest retries of the same lines are stored twice (no deduplication).
- Syslog lines without a year/zone are read as UTC in the current year.
- `knowledge_base/` holds two ATT&CK techniques and two starter playbooks; review the actions for your organisation.

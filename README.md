# AegisSOC

A full-stack anomaly detection and SOC alert triage platform. It ingests security logs, detects anomalous 5-minute activity windows using an Isolation Forest and an autoencoder, enriches alerts with MITRE ATT&CK context and optional Claude explanations, and provides a web dashboard for analysts to review, approve/reject, and export PDF incident reports.

## Project Structure

```text
.
├── backend/                  # FastAPI + MongoDB + ML detection service
│   ├── app/                  # API routes, detection pipeline, parsers, auth, PDF reports
│   ├── knowledge_base/       # MITRE ATT&CK techniques, playbooks, and IOCs
│   ├── scripts/              # CLI utilities (train models, run detection, set user roles)
│   ├── tests/                # Backend pytest suite
│   ├── .env.example          # Environment variable template
│   ├── docker-compose.yml    # Backend + MongoDB Docker setup
│   └── requirements.txt
└── frontend/                 # React 19 + Vite + TypeScript + Tailwind CSS dashboard
    ├── docs/                 # UI/theme documentation
    ├── public/               # Static assets
    ├── scripts/              # Visual QA and E2E scripts
    └── src/                  # Pages, components, API client, and unit tests
```

## Quick Start

### 1. Backend (`backend/`)

Requires Python and MongoDB (or Docker).

```powershell
cd backend
python -m venv .venv
.venv\Scripts\pip install -r requirements.txt
copy .env.example .env        # Set JWT_SECRET and INGEST_TOKEN
.venv\Scripts\python -m uvicorn app.main:app --port 8000
```

Or run with Docker:

```powershell
cd backend
docker compose up --build
```

API docs are available at `http://localhost:8000/docs`.

### 2. Frontend (`frontend/`)

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. The Vite dev server proxies `/api` requests to `http://localhost:8000`.

## Typical Workflow

1. **Ingest logs** via `POST /api/logs/ingest` with the `X-Ingest-Token` header.
2. **Train models** on a known-normal time range:
   ```powershell
   python -m scripts.train_models --start 2026-11-01T00:00:00+00:00 --end 2026-11-08T00:00:00+00:00
   ```
3. **Run detection** via `python -m scripts.run_detection`, `POST /api/detection/run`, or by setting `DETECTION_INTERVAL_SECONDS` in `backend/.env`.
4. **Promote an analyst** to approve/reject alert actions:
   ```powershell
   python -m scripts.set_role user@example.com analyst
   ```

## Tests

- **Backend** (from `backend/`):
  ```powershell
  $env:PYTEST_DISABLE_PLUGIN_AUTOLOAD=1; .venv\Scripts\python -m pytest -q
  ```
- **Frontend** (from `frontend/`):
  ```powershell
  npm test
  ```

## More Details

- [Backend README](backend/README.md) — API endpoints, log formats, detection pipeline, and limits
- [Frontend README](frontend/README.md) — Pages, API usage, and theme docs

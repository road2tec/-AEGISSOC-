# AegisSOC frontend

React 19 + Vite + TypeScript + Tailwind CSS 3, with lucide-react icons, Recharts and React Router.

Pages:
- `/`: landing page
- `/login` and `/register`
- `/app`: overview
- `/app/alerts`: alerts with filters
- `/app/alerts/:id`: explanation, scores, approve/reject
- `/app/reports`: PDF incident reports

The app talks to the FastAPI backend under `/api`. Vite proxies it to `http://localhost:8000`; override with `AEGIS_API`. Endpoints:
- `POST /api/auth/login`
- `POST /api/auth/register`
- `GET /api/alerts` (filters: `severity`, `source`, `status`, `since`)
- `GET /api/alerts/{id}`
- `POST /api/alerts/{id}/decision`
- `GET /api/reports/{id}`
- `GET /api/stats`

Response shapes are in `src/lib/types.ts`. Without the backend, the app pages show a "Could not load data" state.

```
npm install
npm run dev          # http://localhost:5173
npm test             # unit tests (Vitest)
npm run build
npm run screenshots  # visual QA, see docs/THEMES.md
```

Themes: see [docs/THEMES.md](docs/THEMES.md).

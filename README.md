# QuickSolution

An accounting data-aggregation dashboard. A FastAPI backend simulates two data
agents (Payments and Invoices), aggregates them into a summary, answers
natural-language questions through an AI assistant (Google Gemini with a
rule-based fallback), and records observability logs. A Next.js frontend
presents it all as a responsive dashboard.

## Features

- **Dashboard**: summary cards (total payments, payment count, invoices,
  unpaid invoices) and monthly area charts for payments and invoiced amounts.
- **Records table**: paginated payments and invoices with status filters.
- **AI Assistant**: chat about the data. Uses Google Gemini when
  `GEMINI_API_KEY` is set, otherwise (or if Gemini fails) a rule-based assistant
  that queries the same database. Chat history is kept in the browser.
- **Observability**: every agent request, assistant query and error is logged
  and shown on the Logs page.
- **Self-seeding demo data**: the in-memory SQLite database is created and
  seeded on startup, so the API works on stateless serverless platforms.

## Tech stack

| Part     | Stack                                                                               |
| -------- | ----------------------------------------------------------------------------------- |
| Backend  | Python 3.12, FastAPI, SQLAlchemy, SQLite (in-memory), Google Gen AI SDK, uv         |
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Redux Toolkit, Tailwind CSS 4, shadcn/ui, Recharts |
| Hosting  | Vercel (two projects from this repo)                                                |

## Architecture

```
QuickSolution/
├── backend/                 FastAPI app (Vercel project "quicksolution-api")
│   ├── main.py              App factory, CORS, routers, lifespan (entrypoint: main:app)
│   ├── app/
│   │   ├── database.py      In-memory SQLite + idempotent init/seed
│   │   ├── models/          SQLAlchemy models (Payment, Invoice)
│   │   ├── schemas/         Pydantic request/response models
│   │   ├── routers/         payments, invoices, summary, assistant, logs
│   │   ├── services/        Gemini client
│   │   └── utils/           seeder, in-memory logger
│   ├── tests/               pytest suite
│   └── pyproject.toml       Dependencies (locked in uv.lock)
└── frontend/                Next.js app (Vercel project "quicksolution")
    ├── app/                 Routes: / (dashboard), /chat, /logs
    ├── components/          Dashboard components, shadcn/ui, AI chat elements
    ├── store/               Redux slices (finance, chat, logs)
    └── lib/api.ts           API client (reads NEXT_PUBLIC_API_URL)
```

The frontend calls the backend directly from the browser, so the backend must
allow the frontend's origin via CORS (`ALLOWED_ORIGINS`).

Design notes and tradeoffs are in [DESIGN.md](DESIGN.md).

### API endpoints

| Method | Path                | Description                                                        |
| ------ | ------------------- | ------------------------------------------------------------------ |
| GET    | `/api/payments`     | Payments, paginated (`page`, `page_size`) and filterable (`status`, `start_date`, `end_date`) |
| GET    | `/api/invoices`     | Invoices, same pagination and filters                              |
| GET    | `/api/summary`      | Totals and monthly breakdowns for the last six months              |
| POST   | `/api/ai-assistant` | `{ "query": "...", "history": [{ "role": "user", "content": "..." }] }` |
| GET    | `/api/agent-logs`   | Recent activity logs and assistant history                         |
| GET    | `/api/health`       | Health check, reports whether Gemini or the mock is active         |

Interactive docs are served at `/docs`.

## Local development

Prerequisites: [uv](https://docs.astral.sh/uv/), Node.js 20+ and
[pnpm](https://pnpm.io/).

### Backend

```bash
cd backend
cp .env.example .env          # optional: add GEMINI_API_KEY
uv sync                       # creates .venv with Python 3.12 and installs deps
uv run uvicorn main:app --reload --port 8000
```

The API is now on http://localhost:8000 (docs at http://localhost:8000/docs).

Run the tests:

```bash
uv run pytest
```

### Frontend

```bash
cd frontend
cp .env.example .env.local    # NEXT_PUBLIC_API_URL=http://localhost:8000
pnpm install
pnpm dev
```

Open http://localhost:3000. Other scripts: `pnpm build`, `pnpm start`,
`pnpm lint`.

### Environment variables

| Project  | Variable               | Required | Description                                                                 |
| -------- | ---------------------- | -------- | --------------------------------------------------------------------------- |
| backend  | `GEMINI_API_KEY`       | No       | Google Gemini API key. Without it the assistant uses the rule-based mock.   |
| backend  | `GEMINI_MODEL`         | No       | Gemini model name (default `gemini-2.5-flash`).                             |
| backend  | `ALLOWED_ORIGINS`      | Yes in production | Comma-separated frontend origins for CORS (default `http://localhost:3000,http://127.0.0.1:3000`). `*` allows any origin. |
| backend  | `ALLOWED_ORIGIN_REGEX` | No       | Extra origins as a regex, e.g. `^https://quicksolution-.*\.vercel\.app$` for preview deployments. |
| frontend | `NEXT_PUBLIC_API_URL`  | Yes in production | Base URL of the backend, without `/api` or a trailing slash. Inlined at build time. |

## Deploying to Vercel

The repo deploys as two Vercel projects. Deploy the backend first so you have
its URL for the frontend.

### 1. Backend: `quicksolution-api`

1. In Vercel, **Add New → Project** and import this repository.
2. Set **Project Name** to `quicksolution-api` and **Root Directory** to
   `backend`.
3. **Framework Preset**: FastAPI (auto-detected). Leave Build, Install and
   Output commands at their defaults. Vercel installs dependencies from
   `pyproject.toml`/`uv.lock`, uses Python 3.12 (`.python-version`) and loads
   `app` from `main.py` (`[tool.vercel] entrypoint = "main:app"`).
4. Environment variables:
   - `ALLOWED_ORIGINS` = the frontend URL, e.g. `https://quicksolution.vercel.app`
   - `GEMINI_API_KEY` = your key (optional)
   - optionally `GEMINI_MODEL` and `ALLOWED_ORIGIN_REGEX`
5. Deploy, then check `https://<backend-domain>/api/health`.

### 2. Frontend: `quicksolution`

1. **Add New → Project** and import the same repository again.
2. Set **Project Name** to `quicksolution` and **Root Directory** to
   `frontend`.
3. **Framework Preset**: Next.js (auto-detected). Defaults are fine: install
   with `pnpm install` (detected from `pnpm-lock.yaml`), build with
   `pnpm build`.
4. Environment variable: `NEXT_PUBLIC_API_URL` = the backend URL, e.g.
   `https://quicksolution-api.vercel.app`.
5. Deploy.

If the frontend's final URL differs from what you put in `ALLOWED_ORIGINS`,
update the backend variable and redeploy the backend. `NEXT_PUBLIC_API_URL` is
baked in at build time, so redeploy the frontend after changing it.

### Notes on serverless behaviour

- Each backend instance seeds the same deterministic demo data (dates are
  relative to today), so data is consistent across instances and cold starts.
- Logs and assistant history live in memory, so they reset on cold starts and
  are per instance.

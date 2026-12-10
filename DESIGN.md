# QuickSolution: Design Notes

## Architecture Overview

- **Backend**

  - FastAPI app with modular routers for Payments, Invoices, Summary, AI Assistant, and Logs.
  - SQLAlchemy models for Payments & Invoices.
  - In-memory SQLite, created and seeded with deterministic demo data whenever an instance starts (and lazily on first access), so the stateless serverless deployment always has data.
  - AI Assistant backed by Google Gemini, with a rule-based mock used when no API key is configured or the Gemini call fails.
  - Observability logs stored in memory with timestamp, action, and error if any.

- **Frontend**
  - Next.js (App Router) + React with TypeScript.
  - Dashboard page with:
    - Summary cards (total payments, payment count, invoice count, unpaid invoices)
    - Monthly area charts for payments and invoiced amounts (shadcn/ui charts on Recharts)
    - Paginated table for Payments & Invoices with status filters
  - AI Assistant chat page (history persisted in the browser, retry, suggested questions)
  - Observability logs page
  - State management via Redux Toolkit
  - Responsive design using Tailwind CSS.

## Assumptions

- The LLM API is optional; falling back to mocked responses is acceptable.
- Data volume is small (20–30 entries per agent), so an in-memory DB is sufficient.
- No authentication is needed for the demo.
- Paginated tables default to 10 rows per page.

## Major Tradeoffs

- **Database**
  - In-memory SQLite is fast and simple for a demo, but not suitable for production or multi-user use. Each serverless instance holds its own copy of the (identical) seed data, so data is read-only in practice and logs are per instance.
- **AI Assistant**
  - The API is stateless: the browser sends recent conversation history with each question instead of the server keeping sessions.
- **Charts**
  - Only basic visualizations are implemented.

## Mocking / AI Implementation

- The mock assistant reads the current database state and answers with simple rules:
  - "unpaid" → counts and totals unpaid invoices
  - "last 30 days" → aggregates payments in the last 30 days
  - Otherwise → summary of payments & unpaid invoices
- With Gemini enabled, the prompt includes the payments and invoices as JSON context plus the recent conversation.
- Each query is logged (prompt, answer, source, timestamp) in memory and exposed via `/api/agent-logs`.

## Setup & Running

See **README.md** for setup and deployment instructions.

## Video Walkthrough

- https://www.loom.com/share/35f79e92b9864b5d9790fb37dd22bba9
- Explains key logic, API routes, frontend structure, AI assistant, and observability panel.

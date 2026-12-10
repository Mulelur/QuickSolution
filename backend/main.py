import os
from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

load_dotenv()

from app.database import cleanup, init_db  # noqa: E402
from app.routers import assistant, invoices, logs, payments, summary  # noqa: E402
from app.services.gemini_client import gemini_enabled  # noqa: E402
from app.utils.logger import log_event  # noqa: E402

DEFAULT_ORIGINS = "http://localhost:3000,http://127.0.0.1:3000"


def get_allowed_origins() -> list[str]:
    """Comma-separated list from ALLOWED_ORIGINS, e.g. "https://app.example.com".
    Use "*" to allow any origin."""
    raw = os.getenv("ALLOWED_ORIGINS") or DEFAULT_ORIGINS
    return [o.strip().rstrip("/") for o in raw.split(",") if o.strip()]


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    log_event("system", "System started, demo data ready", {"gemini": gemini_enabled})
    yield
    cleanup()


def create_app() -> FastAPI:
    app = FastAPI(
        title="QuickSolution API",
        version="1.0.0",
        description="Simulated Payments & Invoices agents with summary, AI assistant and observability logs.",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=get_allowed_origins(),
        # Optional regex, e.g. for Vercel preview URLs:
        # ^https://quicksolution-.*\.vercel\.app$
        allow_origin_regex=os.getenv("ALLOWED_ORIGIN_REGEX") or None,
        allow_credentials=False,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["*"],
    )

    app.include_router(payments.router, prefix="/api")
    app.include_router(invoices.router, prefix="/api")
    app.include_router(summary.router, prefix="/api")
    app.include_router(assistant.router, prefix="/api")
    app.include_router(logs.router, prefix="/api")

    @app.get("/", tags=["Meta"])
    def root():
        return {"name": "QuickSolution API", "docs": "/docs", "health": "/api/health"}

    @app.get("/api/health", tags=["Meta"])
    def health():
        return {"status": "ok", "ai": "gemini" if gemini_enabled else "mock"}

    return app


app = create_app()

if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)

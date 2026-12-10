"""Database setup.

The demo runs on an in-memory SQLite database. Serverless platforms such as
Vercel are stateless (and their filesystem is read-only), so the database is
created and seeded with demo data every time a new instance starts. `init_db()`
is idempotent and is called both from the app lifespan and lazily on first
database access, so data is always present even if lifespan events are skipped.
"""

import threading

from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from sqlalchemy.pool import StaticPool

DB_URL = "sqlite://"  # in-memory

Base = declarative_base()

# StaticPool + check_same_thread=False shares one in-memory connection across
# threads, so every request sees the same seeded data.
engine = create_engine(
    DB_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)

_init_lock = threading.Lock()
_initialized = False


def init_db() -> None:
    """Create tables and seed demo data once per process."""
    global _initialized
    if _initialized:
        return
    with _init_lock:
        if _initialized:
            return
        # Imported here to avoid circular imports (models import Base).
        from app.models import invoices, payments  # noqa: F401
        from app.utils.seeder import seed_data_if_needed

        Base.metadata.create_all(bind=engine)
        db = SessionLocal()
        try:
            seed_data_if_needed(db)
        finally:
            db.close()
        _initialized = True


def get_db():
    init_db()
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def cleanup() -> None:
    """Dispose the engine. With an in-memory DB this drops the data, so the
    next access re-creates and re-seeds it."""
    global _initialized
    with _init_lock:
        engine.dispose()
        _initialized = False

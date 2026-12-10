import json
import logging
from datetime import date, datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.invoices import Invoice, InvoiceStatus
from app.models.payments import Payment
from app.schemas.assistant import AIAssistantRequest, AIAssistantResponse, ChatTurn
from app.services.gemini_client import ask_gemini, gemini_enabled
from app.utils.logger import assistant_history, log_event

logger = logging.getLogger(__name__)

router = APIRouter(tags=["AI Assistant"])


def get_accounting_context_from_db(db: Session) -> dict:
    invoices = db.query(Invoice).all()
    payments = db.query(Payment).all()

    return {
        "today": date.today().isoformat(),
        "invoices": [i.to_dict() for i in invoices],
        "payments": [p.to_dict() for p in payments],
    }


def build_ai_prompt(user_prompt: str, context: dict, history: list[ChatTurn]) -> str:
    history_text = "".join(f"{turn.role.capitalize()}: {turn.content}\n" for turn in history)

    return f"""
You are an AI accounting assistant.

Database context (JSON):
{json.dumps(context, default=str)}

Conversation history:
{history_text}

User question:
{user_prompt}

Give a concise, accurate answer based on context and conversation history.
"""


def mock_ai_answer(query: str, db: Session) -> str:
    """Rule-based fallback used when Gemini is not configured or fails."""
    q = query.lower()

    # Unpaid invoices rule
    if "unpaid" in q:
        unpaid = db.query(Invoice).filter(Invoice.status == InvoiceStatus.unpaid).all()
        total_unpaid = sum(i.amount_due for i in unpaid)
        return f"There are {len(unpaid)} unpaid invoices totaling {total_unpaid:.2f}."

    # Last 30 days payments
    if "last 30" in q or "30 days" in q:
        cutoff = date.today() - timedelta(days=30)
        pays = db.query(Payment).filter(Payment.created_at >= cutoff).all()
        total = sum(p.amount for p in pays)
        return f"Found {len(pays)} payments in the last 30 days totaling {total:.2f}."

    # Fallback summary
    payments_agg = db.query(func.sum(Payment.amount), func.count(Payment.id)).one()
    total_payments_amount = float(payments_agg[0] or 0.0)
    total_payments_count = int(payments_agg[1] or 0)
    unpaid_count = db.query(Invoice).filter(Invoice.status == InvoiceStatus.unpaid).count()

    return (
        f"Payments summary: {total_payments_count} transactions totaling {total_payments_amount:.2f}. "
        f"Unpaid invoices: {unpaid_count}."
    )


@router.post("/ai-assistant", response_model=AIAssistantResponse)
def ai_assistant(req: AIAssistantRequest, db: Session = Depends(get_db)):
    prompt_text = req.query.strip()
    if not prompt_text:
        raise HTTPException(status_code=422, detail="Query must not be empty")

    try:
        source = "mock"
        answer = None
        if gemini_enabled:
            try:
                context = get_accounting_context_from_db(db)
                answer = ask_gemini(build_ai_prompt(prompt_text, context, req.history[-10:]))
                source = "gemini"
            except Exception as e:
                logger.warning("Gemini request failed, using mock: %s", e)
                log_event("agent_error", "ai-assistant.gemini_failed", error=str(e))

        if answer is None:
            answer = mock_ai_answer(prompt_text, db)

        assistant_history.appendleft(
            {
                "ts": datetime.now(timezone.utc).isoformat(),
                "query": prompt_text,
                "answer": answer,
                "source": source,
            }
        )
        log_event("assistant", "ai-assistant.query", {"source": source})

        return {"answer": answer, "matched": source == "gemini", "source": source}

    except Exception as e:
        log_event("agent_error", "ai-assistant.failed", error=str(e))
        raise HTTPException(status_code=500, detail="AI Assistant failed")

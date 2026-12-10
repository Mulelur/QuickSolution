"""Optional Google Gemini client.

If GEMINI_API_KEY is not set (or the client cannot be created), `gemini_enabled`
is False and the assistant falls back to the rule-based mock.
"""

import logging
import os

from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)

API_KEY = os.getenv("GEMINI_API_KEY")
MODEL = os.getenv("GEMINI_MODEL") or "gemini-2.5-flash"
TIMEOUT_MS = 20_000  # keep well under serverless function limits

gemini_enabled = False
_client = None

if API_KEY:
    try:
        from google import genai
        from google.genai import types

        _client = genai.Client(
            api_key=API_KEY,
            http_options=types.HttpOptions(timeout=TIMEOUT_MS),
        )
        gemini_enabled = True
    except Exception:  # pragma: no cover - depends on environment
        logger.exception("Failed to initialise Gemini client; using mock assistant")
        gemini_enabled = False


def ask_gemini(prompt: str) -> str:
    """Return Gemini output text. Raises an exception on failure."""
    if not gemini_enabled or _client is None:
        raise RuntimeError("Gemini not available")

    response = _client.models.generate_content(model=MODEL, contents=prompt)
    text = (response.text or "").strip()
    if not text:
        raise RuntimeError("Gemini returned an empty response")
    return text

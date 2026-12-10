from fastapi.testclient import TestClient

from app.services import gemini_client
from main import app

client = TestClient(app)


def test_assistant_mock_unpaid(monkeypatch):
    monkeypatch.setattr("app.routers.assistant.gemini_enabled", False)
    response = client.post("/api/ai-assistant", json={"query": "How many unpaid invoices?"})
    assert response.status_code == 200
    data = response.json()
    assert data["source"] == "mock"
    assert data["matched"] is False
    assert "unpaid invoices" in data["answer"]


def test_assistant_falls_back_when_gemini_fails(monkeypatch):
    def boom(prompt: str) -> str:
        raise RuntimeError("upstream error")

    monkeypatch.setattr("app.routers.assistant.gemini_enabled", True)
    monkeypatch.setattr("app.routers.assistant.ask_gemini", boom)
    response = client.post(
        "/api/ai-assistant",
        json={
            "query": "Payments in the last 30 days?",
            "history": [{"role": "user", "content": "hi"}, {"role": "assistant", "content": "hello"}],
        },
    )
    assert response.status_code == 200
    assert response.json()["source"] == "mock"
    assert "last 30 days" in response.json()["answer"]


def test_assistant_rejects_empty_query():
    response = client.post("/api/ai-assistant", json={"query": ""})
    assert response.status_code == 422


def test_gemini_disabled_without_key():
    # The test environment has no GEMINI_API_KEY configured.
    if not gemini_client.API_KEY:
        assert gemini_client.gemini_enabled is False

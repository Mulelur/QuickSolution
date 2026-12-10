from fastapi.testclient import TestClient

from main import app

client = TestClient(app)


def test_health():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_data_is_seeded_without_lifespan():
    # Serverless instances may serve requests before/without lifespan events;
    # the DB must still be seeded lazily.
    response = client.get("/api/payments?page_size=100")
    assert response.status_code == 200
    assert response.json()["total"] == 25


def test_cors_allows_configured_origin():
    response = client.options(
        "/api/summary",
        headers={"Origin": "http://localhost:3000", "Access-Control-Request-Method": "GET"},
    )
    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == "http://localhost:3000"

from fastapi.testclient import TestClient

from app.main import app


def test_audit_endpoint_returns_placeholder_audit() -> None:
    client = TestClient(app)
    response = client.get("/api/v1/audit/1")
    assert response.status_code == 200
    payload = response.json()
    assert payload["product_id"] == 1
    assert payload["is_valid"] is True

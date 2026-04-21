from fastapi.testclient import TestClient

from app.main import app


def test_products_endpoint_returns_placeholder_product() -> None:
    client = TestClient(app)
    response = client.get("/api/v1/products/1")
    assert response.status_code == 200
    payload = response.json()
    assert payload["product_id"] == 1
    assert payload["status"] == "registered"

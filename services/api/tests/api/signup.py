"""Helpers of the sign-up tests (B-62)."""

from fastapi.testclient import TestClient
from httpx2 import Response

from tests.api.login import PASSWORD

NAME = "Happy Tails Ipoh"
EMAIL = "new@happy-tails.example"


def sign_up(
    client: TestClient, email: str = EMAIL, name: str = NAME, password: str = PASSWORD
) -> Response:
    body = {"shelter_name": name, "email": email, "password": password}
    return client.post("/auth/signup", json=body)


def new_shelter(client: TestClient) -> tuple[TestClient, str]:
    """A new client of the same app, logged in to a new shelter of a sign-up, and its slug."""
    other = TestClient(client.app, base_url=str(client.base_url))
    response = sign_up(other)
    assert response.status_code == 201
    return other, response.json()["shelter_id"]

"""B-249: the Idempotency-Key header has its own text for a donation and for a sponsorship."""

from typing import Any

from fastapi.testclient import TestClient

from app.main import app


def idempotency_header(path: str) -> dict[str, Any]:
    """The header parameter of a POST route in GET /openapi.json. It needs no database."""
    response = TestClient(app).get("/openapi.json")
    assert response.status_code == 200
    parameters = response.json()["paths"][path]["post"]["parameters"]
    headers: list[dict[str, Any]] = [p for p in parameters if p["name"] == "Idempotency-Key"]
    assert len(headers) == 1
    return headers[0]


def assert_required_uuid_header(header: dict[str, Any], description: str) -> None:
    """The contract and the full text. FastAPI writes the text on the header and on its schema."""
    assert (header["in"], header["required"]) == ("header", True)
    assert (header["schema"]["type"], header["schema"]["format"]) == ("string", "uuid")
    assert header["description"] == description
    assert header["schema"]["description"] == description


def test_the_sponsorship_header_says_a_new_uuid_for_each_sponsorship() -> None:
    assert_required_uuid_header(
        idempotency_header("/sponsorships"),
        "Use a new UUID for each sponsorship. Use the same UUID to repeat the same request.",
    )


def test_the_donation_header_still_says_donation() -> None:
    """Old behavior: this test also passes before B-249."""
    assert_required_uuid_header(
        idempotency_header("/donations"),
        "A new uuid for each donation. Send the same uuid again to repeat a request.",
    )

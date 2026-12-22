"""Contract tests: each response agrees with the OpenAPI schema of the app (criterion 1 of B-20)."""

from typing import Any

import pytest
from fastapi.testclient import TestClient
from jsonschema import Draft202012Validator, FormatChecker

from app.main import app

SPEC: dict[str, Any] = app.openapi()


def assert_agrees_with_the_schema(path: str, response: Any) -> None:
    """Validate the body against the schema of this path, method GET and the status code."""
    documented = SPEC["paths"][path]["get"]["responses"]
    assert str(response.status_code) in documented, response.status_code
    content = documented[str(response.status_code)]["content"]["application/json"]
    # The components are in the root, so that each $ref "#/components/..." resolves.
    schema = {**content["schema"], "components": SPEC["components"]}
    Draft202012Validator(schema, format_checker=FormatChecker()).validate(response.json())


@pytest.mark.parametrize(
    "params",
    [{}, {"q": "kucing", "locale": "ms"}, {"species": "dog", "location": "johor"}, {"q": "none"}],
)
def test_the_list_agrees_with_the_schema(client: TestClient, params: dict[str, str]) -> None:
    response = client.get("/campaigns", params=params)

    assert response.status_code == 200
    assert_agrees_with_the_schema("/campaigns", response)


@pytest.mark.parametrize("params", [{"cause": "toys"}, {"locale": "sv"}])
def test_a_wrong_list_parameter_agrees_with_the_schema(
    client: TestClient, params: dict[str, str]
) -> None:
    response = client.get("/campaigns", params=params)

    assert response.status_code == 422
    assert_agrees_with_the_schema("/campaigns", response)


@pytest.mark.parametrize("campaign_id", ["milo-vaccines", "putih-food", "no-such-campaign"])
def test_the_detail_agrees_with_the_schema(client: TestClient, campaign_id: str) -> None:
    response = client.get(f"/campaigns/{campaign_id}")

    assert_agrees_with_the_schema("/campaigns/{campaign_id}", response)


def test_the_schema_describes_the_parameters_of_the_list() -> None:
    parameters = {p["name"]: p for p in SPEC["paths"]["/campaigns"]["get"]["parameters"]}

    assert set(parameters) == {"q", "locale", "species", "location", "cause"}
    assert all(p["in"] == "query" and not p["required"] for p in parameters.values())
    assert parameters["locale"]["schema"]["enum"] == ["en", "ms"]


def test_the_schema_finds_an_extra_field() -> None:
    card = SPEC["components"]["schemas"]["CampaignCard"]

    assert card["additionalProperties"] is False
    assert "404" in SPEC["paths"]["/campaigns/{campaign_id}"]["get"]["responses"]


def test_the_schema_has_the_published_time() -> None:
    """B-73: each card and each campaign page gives the time when the campaign became public."""
    for name in ("CampaignCard", "CampaignDetail"):
        schema = SPEC["components"]["schemas"][name]
        assert "published_at" in schema["required"]
        assert schema["properties"]["published_at"] == {
            "type": "string",
            "format": "date-time",
            "title": "Published At",
        }

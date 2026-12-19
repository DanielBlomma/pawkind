from fastapi.testclient import TestClient

from app.seed import load_fixtures


def test_the_detail_gives_the_story_verification_updates_and_amounts(
    client: TestClient,
) -> None:
    fixture = load_fixtures()["campaigns"][0]

    response = client.get("/campaigns/milo-vaccines")

    assert response.status_code == 200
    detail = response.json()
    assert detail["id"] == "milo-vaccines"
    assert detail["story"] == fixture["story"]
    assert detail["purpose"] == fixture["purpose"]
    assert detail["verification"] == fixture["verification"]
    # The updates are newest first, as in the fixture.
    # A seed update has a text in each language, so it has no single language (B-32).
    assert detail["updates"] == [{**u, "locale": None} for u in fixture["updates"]]
    assert [u["date"] for u in detail["updates"]] == ["2026-12-12", "2026-12-05"]
    assert (detail["target"], detail["raised"]) == (500, 120)
    assert detail["animal"]["name"] == "Milo"
    assert detail["shelter"] == {
        "id": "paws-haven-kl",
        "name": "Paws Haven KL",
        "location": "kuala-lumpur",
    }


def test_a_campaign_without_updates_gives_an_empty_list(client: TestClient) -> None:
    assert client.get("/campaigns/putih-food").json()["updates"] == []


def test_an_unknown_id_gives_404(client: TestClient) -> None:
    response = client.get("/campaigns/no-such-campaign")

    assert response.status_code == 404
    assert response.json() == {"detail": "Campaign not found"}


def test_an_id_with_a_nul_character_gives_404(client: TestClient) -> None:
    # PostgreSQL text cannot have a NUL character. Before the fix, the query failed with 500.
    response = client.get("/campaigns/%00")

    assert response.status_code == 404
    assert response.json() == {"detail": "Campaign not found"}

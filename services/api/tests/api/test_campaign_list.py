from datetime import UTC, datetime
from typing import Any

from fastapi.testclient import TestClient

from app.campaigns.search import matches, normalize
from app.seed import demo_id

# The published demo campaigns in the fixture sequence (apps/web/lib/campaignFixtures).
PUBLISHED = [
    "milo-vaccines",
    "bella-leg-surgery",
    "coco-food",
    "lucky-rescue",
    "oyen-sterilisation",
    "putih-food",
    "rimau-eye-treatment",
    "max-sterilisation",
]


def ids(client: TestClient, **params: str) -> list[str]:
    response = client.get("/campaigns", params=params)
    assert response.status_code == 200
    return [item["id"] for item in response.json()]


def test_no_filter_gives_the_published_campaigns_in_the_fixture_sequence(
    client: TestClient,
) -> None:
    assert ids(client) == PUBLISHED


def test_each_filter_keeps_only_the_campaigns_with_its_value(client: TestClient) -> None:
    assert ids(client, species="dog") == [
        "bella-leg-surgery",
        "coco-food",
        "lucky-rescue",
        "max-sterilisation",
    ]
    assert ids(client, location="penang") == ["coco-food", "rimau-eye-treatment"]
    assert ids(client, cause="sterilisation") == ["oyen-sterilisation", "max-sterilisation"]
    both = ids(client, species="cat", location="selangor", cause="sterilisation")
    assert both == ["oyen-sterilisation"]
    assert ids(client, species="cat", cause="rescue") == []


def test_the_search_has_the_same_results_as_the_browse_page(client: TestClient) -> None:
    # The same cases as apps/web/tests/campaigns.test.ts.
    assert ids(client, q="  BELLA ", locale="en") == ["bella-leg-surgery"]
    assert ids(client, q="vaksin", locale="ms") == ["milo-vaccines"]
    assert ids(client, q="vaksin", locale="en") == []
    assert ids(client, q="stomach", locale="en") == ["coco-food"]
    assert ids(client, q="island animal", locale="ms") == ["coco-food", "rimau-eye-treatment"]
    assert ids(client, q="bélla", locale="en") == ["bella-leg-surgery"]
    assert ids(client, q="vaccines") == ["milo-vaccines"]  # The default locale is en.
    # JavaScript trim() removes U+FEFF and U+3000; Python strip() keeps U+FEFF.
    assert ids(client, q="\ufeffMilo\u3000") == ["milo-vaccines"]


def test_the_search_ignores_case_and_accents() -> None:
    assert normalize("Café") == "cafe"
    assert matches("cafe", ["Kucing di CAFÉ"])
    assert matches("CAFÉ", ["cafe"])
    assert matches("  ", ["any text"])
    assert matches("\ufeff\u00a0milo\u2000", ["Milo"])
    # JavaScript trim() keeps U+001C, so the query does not match.
    assert not matches("milo\u001c", ["Milo"])
    assert not matches("dog", ["cat"])


def test_an_unknown_filter_value_gives_422(client: TestClient) -> None:
    assert client.get("/campaigns", params={"species": "horse"}).status_code == 422
    # PawKind is for dogs and cats only (#2742).
    assert client.get("/campaigns", params={"species": "rabbit"}).status_code == 422
    assert client.get("/campaigns", params={"locale": "sv"}).status_code == 422


def test_a_card_has_the_data_of_the_browse_card(client: TestClient) -> None:
    card: dict[str, Any] = client.get("/campaigns").json()[0]
    # The seed gives a published time before the seed runs (B-73). test_published_time checks it.
    assert datetime.fromisoformat(card.pop("published_at")) < datetime.now(UTC)
    assert card == {
        "id": "milo-vaccines",
        "name": {"en": "Vaccines for Milo", "ms": "Vaksin untuk Milo"},
        "purpose": {
            "en": "Pays for Milo's first two vaccines and a health check.",
            "ms": "Membayar dua vaksin pertama dan pemeriksaan kesihatan untuk Milo.",
        },
        "cause": "medical",
        "target": 500,
        "raised": 120,
        "verified": True,
        "needs_extra_help": False,
        "animal": {
            "id": str(demo_id("animal", "milo")),
            "name": "Milo",
            "species": "cat",
            "image": "/demo/cat.svg",
        },
        "shelter": {"id": "paws-haven-kl", "name": "Paws Haven KL", "location": "kuala-lumpur"},
        # A seed campaign has its text in each language (B-66).
        "original_locale": None,
        "translated": False,
    }

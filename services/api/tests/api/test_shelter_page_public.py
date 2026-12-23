"""B-75 criterion 2: the public list and the public page of each approved shelter, with no login.

A shelter that waits for review, a rejected shelter and an unknown shelter give 404 and are not in
the list. The page shows only the team persons with consent.
"""

from fastapi.testclient import TestClient
from sqlalchemy import Engine

from tests.api.login import client_of
from tests.api.pages import OTHER, SHELTER, added, approved_new, page, set_status, upload
from tests.api.signup import new_shelter
from tests.api.test_shelter_donations_tenant import OWNER, SEED, SHELTERS

NOT_FOUND = (404, {"detail": "Shelter not found"})


def published(shelter: str) -> int:
    return sum(
        1 for c in SEED["campaigns"] if c["shelter"] == shelter and c["status"] == "published"
    )


def test_the_list_has_each_approved_shelter_with_its_place_and_published_campaigns(
    client: TestClient,
) -> None:
    response = client.get("/shelter-pages")

    assert response.status_code == 200
    expected = [
        {
            "id": s["slug"],
            "name": s["name"],
            "place": s["location"],
            "campaigns": published(s["slug"]),
        }
        for s in sorted(SEED["shelters"], key=lambda s: s["name"])
    ]
    assert response.json() == expected
    assert all(item["campaigns"] > 0 for item in expected)
    assert sum(published(s) for s in SHELTERS) < len(OWNER)  # A draft does not count.


def test_a_new_approved_shelter_with_no_campaign_is_in_the_list(
    client: TestClient, engine: Engine
) -> None:
    _, slug = approved_new(client, engine)

    found = [item for item in client.get("/shelter-pages").json() if item["id"] == slug]

    assert found == [{"id": slug, "name": "Happy Tails Ipoh", "place": None, "campaigns": 0}]
    body = client.get(f"/shelter-pages/{slug}").json()
    assert (body["place"], body["photo"], body["about"], body["team"], body["campaigns"]) == (
        None,
        None,
        None,
        [],
        [],
    )


def test_a_waiting_rejected_or_unknown_shelter_has_no_page_and_is_not_in_the_list(
    client: TestClient, engine: Engine
) -> None:
    _, waiting = new_shelter(client)
    set_status(engine, OTHER, "rejected")

    ids = {item["id"] for item in client.get("/shelter-pages").json()}

    assert ids == set(SHELTERS) - {OTHER}
    for slug in (waiting, OTHER, "no-such-shelter", "bad%00slug"):
        response = client.get(f"/shelter-pages/{slug}")
        assert (response.status_code, response.json()) == NOT_FOUND, slug
        response = client.get(f"/shelter-pages/{slug}/photos/00000000-0000-0000-0000-000000000000")
        assert (response.status_code, response.json()) == NOT_FOUND, slug


def test_the_page_has_the_name_place_photo_about_team_and_published_campaigns(
    client: TestClient,
) -> None:
    fixture = next(s for s in SEED["shelters"] if s["slug"] == SHELTER)

    body = client.get(f"/shelter-pages/{SHELTER}").json()

    assert body["id"] == SHELTER
    assert (body["name"], body["place"]) == (fixture["name"], fixture["location"])
    assert body["photo"] == f"/photos/shelters/{SHELTER}.jpg"  # A file of apps/web/public.
    assert body["about"] == fixture["about"]
    team = [(p["name"], p["role"], p["text"], p["consent"], p["demo"]) for p in body["team"]]
    assert team == [(p["name"], p["role"], p["text"], True, True) for p in fixture["team"]]
    assert all(p["photo"] is None for p in body["team"])
    campaigns = [c["id"] for c in body["campaigns"]]
    seed = [c["slug"] for c in SEED["campaigns"] if c["shelter"] == SHELTER]
    assert campaigns == [c for c in seed if c in campaigns]
    assert len(campaigns) == published(SHELTER)
    detail = client.get(f"/campaigns/{campaigns[0]}").json()
    assert {k: v for k, v in detail.items() if k in body["campaigns"][0]} == body["campaigns"][0]


def test_the_page_shows_only_the_persons_with_consent(client: TestClient, engine: Engine) -> None:
    member = client_of(client, engine, SHELTER)
    hidden = added(member, name="No Consent", consent=False)
    shown = added(member, name="With Consent", consent=True)
    hidden_photo = upload(member, page(SHELTER, f"/team/{hidden}/photo")).json()["photo"]
    shown_photo = upload(member, page(SHELTER, f"/team/{shown}/photo")).json()["photo"]

    team = client.get(f"/shelter-pages/{SHELTER}").json()["team"]

    assert [p["id"] for p in team if not p["demo"]] == [shown]
    assert [p["name"] for p in team if not p["demo"]] == ["With Consent"]
    public = team[-1]["photo"]
    assert public == f"/shelter-pages/{SHELTER}/photos/{shown_photo.rsplit('/', 1)[1]}"
    assert client.get(public).status_code == 200
    hidden_public = f"/shelter-pages/{SHELTER}/photos/{hidden_photo.rsplit('/', 1)[1]}"
    assert (client.get(hidden_public).status_code, client.get(hidden_public).json()) == (
        404,
        {"detail": "Photo not found"},
    )


def test_the_public_photo_of_a_shelter_is_the_uploaded_file(
    client: TestClient, engine: Engine
) -> None:
    member = client_of(client, engine, SHELTER)
    photo_id = upload(member, page(SHELTER, "/photo"), "PNG").json()["id"]

    body = client.get(f"/shelter-pages/{SHELTER}").json()

    assert body["photo"] == f"/shelter-pages/{SHELTER}/photos/{photo_id}"
    response = client.get(body["photo"])
    assert response.status_code == 200
    assert response.headers["content-type"] == "image/png"
    assert response.content.startswith(b"\x89PNG")
    assert client.get(f"/shelter-pages/{OTHER}/photos/{photo_id}").status_code == 404
    set_status(engine, SHELTER, "rejected")
    assert client.get(body["photo"]).status_code == 404

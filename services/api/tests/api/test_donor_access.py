"""B-119 criterion 4 (API): a donor reads only its own data, a donor gets 403 on each shelter
and moderator endpoint, and a shelter member or the moderator cannot read the data of a donor.
"""

import uuid

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import Engine

from app.main import app
from tests.api.donations import donate
from tests.api.donor_access import donor_routes, fill, staff_routes, uses_donor_only
from tests.api.donors import animals, browser, claim, donor_of, table_counts
from tests.api.login import client_of
from tests.api.signup import new_shelter

ROUTES = sorted((method, path) for method, path, _ in donor_routes(app))
LOGIN = (401, {"detail": "Login required"})
DONOR_ONLY = (403, {"detail": "Donor only"})
SHELTER = (403, {"detail": "No access to this shelter"})
MODERATOR_ONLY = (403, {"detail": "Moderator only"})
TOKEN = uuid.uuid4()


def test_each_donor_route_uses_donor_only() -> None:
    assert len(ROUTES) == 4
    for _, path, dependant in donor_routes(app):
        assert dependant is not None and uses_donor_only(dependant), path


def test_the_guard_finds_a_donor_route_without_the_dependency() -> None:
    bigger = FastAPI()
    bigger.router.routes.extend(app.routes)

    @bigger.get("/donor/notes")
    def notes() -> str:
        return ""

    found = [p for _, p, d in donor_routes(bigger) if d is None or not uses_donor_only(d)]
    assert found == ["/donor/notes"]


def donor_with_data(client: TestClient) -> tuple[TestClient, str]:
    """A donor with a donation, a claimed receipt and a follow, and the reference of the claim."""
    donor = donor_of(client, "owner@example.com")
    assert donate(donor, campaign_id="coco-food").status_code == 201
    reference = donate(donor, claim_token=str(TOKEN)).json()["reference"]
    assert donor.put("/donor/follows/rimau-eye-treatment").status_code == 204
    return donor, reference


@pytest.mark.parametrize(("method", "path"), ROUTES)
def test_only_a_donor_gets_access(
    client: TestClient, engine: Engine, method: str, path: str
) -> None:
    owner, reference = donor_with_data(client)
    before = animals(owner)
    url = path.replace("{campaign_id}", "rimau-eye-treatment")
    body = {"reference": reference, "claim_token": str(TOKEN)}
    refused = [
        (browser(client), LOGIN),
        (TestClient(app, base_url=str(client.base_url), cookies={"pawkind_session": "x"}), LOGIN),
        (client_of(client, engine, "selangor-stray-care"), DONOR_ONLY),
        (client_of(client, engine, None), DONOR_ONLY),
    ]
    counts = table_counts(engine)
    for who, expected in refused:
        response = who.request(method, url, json=body)
        assert (response.status_code, response.json()) == expected, url
    assert table_counts(engine) == counts
    assert animals(owner) == before


def test_a_donor_reads_and_changes_only_its_own_data(client: TestClient) -> None:
    owner, reference = donor_with_data(client)
    before = animals(owner)
    other = donor_of(client, "other@example.com")

    assert animals(other) == {"donations": [], "campaigns": []}
    assert other.delete("/donor/follows/rimau-eye-treatment").status_code == 204
    assert claim(other, reference, TOKEN).status_code == 409
    assert animals(owner) == before
    assert len(before["donations"]) == 2
    assert [c["id"] for c in before["campaigns"]] == [
        "milo-vaccines",
        "coco-food",
        "rimau-eye-treatment",
    ]


def test_a_donor_gets_403_on_each_shelter_and_moderator_endpoint(
    client: TestClient, engine: Engine
) -> None:
    donor, _ = donor_with_data(client)
    _, waiting = new_shelter(client)
    counts = table_counts(engine)
    routes = staff_routes(app)
    # 28 shelter routes (15 old, 1 of B-66, 8 of the shelter page, B-75, 1 of the Share kit,
    # B-139, 3 of the evidence file, B-156) and 9 moderator routes
    assert len(routes) == 37
    for method, path in routes:
        url = fill(path, "selangor-stray-care", waiting, "bella-leg-surgery", str(uuid.uuid4()))
        expected = MODERATOR_ONLY if path.startswith("/moderation/") else SHELTER
        for body in (None, {}, {"reason": "A reason."}):
            response = donor.request(method, url, json=body)
            assert (response.status_code, response.json()) == expected, (method, url, body)
        # Also the demo shelter, which each guest can read (#2302).
        demo = fill(path, "paws-haven-kl", waiting, "milo-vaccines", str(uuid.uuid4()))
        if path.startswith("/shelters/"):
            response = donor.request(method, demo, json={})
            assert (response.status_code, response.json()) == SHELTER, (method, demo)
    assert table_counts(engine) == counts


def test_a_guest_still_reads_the_demo_shelter(client: TestClient) -> None:
    """The demo shelter routes that docs/authz.md opens to each guest, but not to a donor."""
    guest, donor = browser(client), donor_of(client)
    for end in ("", "/milo-vaccines", "/milo-vaccines/donations", "/milo-vaccines/draft"):
        url = f"/shelters/paws-haven-kl/campaigns{end}"
        # 404: the shelter has no such campaign in the API. It is no refusal of access.
        assert guest.get(url).status_code in (200, 404), url
        assert (donor.get(url).status_code, donor.get(url).json()) == SHELTER, url

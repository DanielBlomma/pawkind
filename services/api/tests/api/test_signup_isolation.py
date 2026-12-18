"""B-62 criterion 4: a shelter of a sign-up cannot read or change the data of another shelter."""

from fastapi.testclient import TestClient
from sqlalchemy import Engine

from tests.api.login import client_of
from tests.api.signup import new_shelter
from tests.api.test_shelter_donations_tenant import OWNER, SHELTERS

NO_ACCESS = (403, {"detail": "No access to this shelter"})


def answer(client: TestClient, method: str, path: str) -> tuple[int, object]:
    response = client.request(method, path)
    return response.status_code, response.json() if response.content else None


def test_a_new_shelter_has_no_access_to_another_shelter(client: TestClient) -> None:
    member, _ = new_shelter(client)

    for campaign, owner in OWNER.items():
        path = f"/shelters/{owner}/campaigns/{campaign}/donations"
        if owner == "paws-haven-kl":
            assert answer(member, "GET", path)[0] == 200  # The demo shelter is open to read.
        else:
            assert answer(member, "GET", path) == NO_ACCESS, path
    for shelter in SHELTERS:
        assert answer(member, "POST", f"/shelters/{shelter}/publish") == NO_ACCESS, shelter


def test_another_shelter_has_no_access_to_a_new_shelter(client: TestClient, engine: Engine) -> None:
    _, slug = new_shelter(client)

    for shelter in SHELTERS:
        other = client_of(client, engine, shelter)
        assert answer(other, "POST", f"/shelters/{slug}/publish") == NO_ACCESS
        path = f"/shelters/{slug}/campaigns/milo-vaccines/donations"
        assert answer(other, "GET", path) == NO_ACCESS

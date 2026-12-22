"""B-119 criteria 1 and 2 (API): a donation without login works as before, and only the browser
that made the donation can put its receipt into a donor account.
"""

import uuid

from fastapi.testclient import TestClient
from sqlalchemy import Engine

from tests.api.donations import donate, new_records
from tests.api.donors import animals, claim, donor_link, donor_of, sign_up
from tests.api.login import client_of

UNKNOWN = (404, {"detail": "Receipt not found"})
TAKEN = (409, {"detail": "Receipt has another account"})


def answer(response: object) -> tuple[int, object]:
    return response.status_code, response.json()  # type: ignore[attr-defined]


def test_a_donation_without_login_works_as_before(client: TestClient, engine: Engine) -> None:
    key = uuid.uuid4()
    first, again = donate(client, key=key), donate(client, key=key)

    assert first.status_code == again.status_code == 201
    assert first.json() == again.json()
    receipt = {"reference", "campaign_id", "amount", "method", "created_at", "simulated"}
    assert set(first.json()) == receipt
    assert donor_link(engine, first.json()["reference"]) is None
    assert new_records(engine) == 1


def test_the_browser_signs_up_on_the_receipt_and_the_receipt_goes_into_the_account(
    client: TestClient, engine: Engine
) -> None:
    token = uuid.uuid4()
    receipt = donate(client, claim_token=str(token), amount=40).json()

    assert sign_up(client).status_code == 201
    assert claim(client, receipt["reference"], token).status_code == 204
    # A second claim of the same donor changes nothing.
    assert claim(client, receipt["reference"], token).status_code == 204

    assert donor_link(engine, receipt["reference"]) == "donor@example.com"
    (donation,) = animals(client)["donations"]
    assert (donation["reference"], donation["amount"]) == (receipt["reference"], 40)


def test_only_the_claim_token_of_the_browser_claims_the_receipt(
    client: TestClient, engine: Engine
) -> None:
    key, token = uuid.uuid4(), uuid.uuid4()
    reference = donate(client, key=key, claim_token=str(token)).json()["reference"]
    donor = donor_of(client)

    # The Idempotency-Key is in the URL of the review page, so it is no proof.
    for wrong in (key, uuid.uuid4()):
        assert answer(claim(donor, reference, wrong)) == UNKNOWN
    assert answer(claim(donor, uuid.uuid4(), token)) == UNKNOWN
    without_token = donate(client).json()["reference"]
    assert answer(claim(donor, without_token, token)) == UNKNOWN
    assert donor_link(engine, reference) is None
    assert animals(donor)["donations"] == []


def test_a_receipt_of_another_donor_stays_with_that_donor(
    client: TestClient, engine: Engine
) -> None:
    token = uuid.uuid4()
    reference = donate(client, claim_token=str(token)).json()["reference"]
    first = donor_of(client, "first@example.com")
    second = donor_of(client, "second@example.com")
    assert claim(first, reference, token).status_code == 204

    assert answer(claim(second, reference, token)) == TAKEN
    assert donor_link(engine, reference) == "first@example.com"
    assert animals(second)["donations"] == []


def test_a_repeat_with_another_claim_token_gives_409(client: TestClient, engine: Engine) -> None:
    key, token = uuid.uuid4(), uuid.uuid4()
    assert donate(client, key=key, claim_token=str(token)).status_code == 201

    for other in (str(uuid.uuid4()), None):
        response = donate(client, key=key, claim_token=other)
        assert response.status_code == 409, other
    assert donate(client, key=key, claim_token=str(token)).status_code == 201
    assert new_records(engine) == 1


def test_a_donation_of_a_logged_in_donor_goes_into_the_account_at_once(
    client: TestClient, engine: Engine
) -> None:
    donor = donor_of(client)
    key = uuid.uuid4()
    first, again = donate(donor, key=key, amount=30), donate(donor, key=key, amount=30)

    assert first.status_code == again.status_code == 201
    assert first.json() == again.json()
    assert donor_link(engine, first.json()["reference"]) == "donor@example.com"
    assert [d["reference"] for d in animals(donor)["donations"]] == [first.json()["reference"]]
    assert new_records(engine) == 1


def test_a_donation_of_a_shelter_member_goes_into_no_account(
    client: TestClient, engine: Engine
) -> None:
    member = client_of(client, engine, "selangor-stray-care")
    reference = donate(member).json()["reference"]

    assert donor_link(engine, reference) is None


def test_a_repeat_after_a_change_of_the_account_gives_409(
    client: TestClient, engine: Engine
) -> None:
    guest_key, donor_key = uuid.uuid4(), uuid.uuid4()
    guest = donate(client, key=guest_key).json()["reference"]
    assert sign_up(client).status_code == 201
    mine = donate(client, key=donor_key).json()["reference"]

    # The browser is now logged in: the receipt of the guest donation is not of this account.
    assert donate(client, key=guest_key).status_code == 409
    assert client.post("/auth/logout").status_code == 204
    # The browser is now a guest: the receipt of the donor is not of the guest.
    assert donate(client, key=donor_key).status_code == 409
    assert (donor_link(engine, guest), donor_link(engine, mine)) == (None, "donor@example.com")
    assert new_records(engine) == 2

"""Criterion 2 of B-21: the raised amount of the campaign changes by the donated amount."""

from fastapi.testclient import TestClient

from tests.api.donations import donate


def raised(client: TestClient, slug: str) -> tuple[float, float]:
    """The raised amount in the detail and in the list."""
    detail = client.get(f"/campaigns/{slug}").json()["raised"]
    listed = {c["id"]: c["raised"] for c in client.get("/campaigns").json()}
    return detail, listed[slug]


def test_the_raised_amount_starts_with_the_sum_of_the_demo_donations(client: TestClient) -> None:
    # The web fixture of milo-vaccines has the demo donations 50, 20 and 50.
    assert raised(client, "milo-vaccines") == (120, 120)
    assert raised(client, "putih-food") == (0, 0)


def test_one_donation_adds_its_amount_in_the_detail_and_in_the_list(client: TestClient) -> None:
    assert donate(client, amount=25.5).status_code == 201

    assert raised(client, "milo-vaccines") == (145.5, 145.5)
    assert raised(client, "bella-leg-surgery") == (1850, 1850)


def test_a_replay_and_a_rejected_request_do_not_change_the_raised_amount(
    client: TestClient,
) -> None:
    response = donate(client, amount=5)
    key = response.request.headers["Idempotency-Key"]
    donate(client, key=key, amount=5)
    donate(client, key=key, amount=6)
    donate(client, amount=4.99)

    assert raised(client, "milo-vaccines") == (125, 125)

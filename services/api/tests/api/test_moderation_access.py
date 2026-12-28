"""B-26 criterion 4: only the moderator can read the queue and the history, and decide.

A visitor without login, a member of an approved shelter and a member of a shelter that waits
for review get a refusal from each moderator endpoint, and the database does not change.
"""

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import Engine

from app.main import app
from tests.api.evidence import stored_file
from tests.api.login import client_of
from tests.api.moderation import REASON, moderator_of, state
from tests.api.moderation_access import fill, moderator_routes, uses_moderator_only
from tests.api.signup import new_shelter

ROUTES = sorted((method, path) for method, path, _ in moderator_routes(app))
LOGIN = (401, {"detail": "Login required"})
MODERATOR_ONLY = (403, {"detail": "Moderator only"})


def test_each_moderator_route_uses_moderator_only() -> None:
    assert len(ROUTES) == 9
    for _, path, dependant in moderator_routes(app):
        assert dependant is not None and uses_moderator_only(dependant), path


def test_the_guard_finds_a_moderator_route_without_the_dependency() -> None:
    bigger = FastAPI()
    bigger.router.routes.extend(app.routes)

    @bigger.get("/moderation/notes")
    def notes() -> str:
        return ""

    found = [p for _, p, d in moderator_routes(bigger) if d is None or not uses_moderator_only(d)]
    assert found == ["/moderation/notes"]


@pytest.mark.parametrize(("method", "path"), ROUTES)
def test_only_the_moderator_gets_access(
    client: TestClient, engine: Engine, method: str, path: str
) -> None:
    visitor = TestClient(app, base_url=str(client.base_url))
    forged = TestClient(app, base_url=str(client.base_url), cookies={"pawkind_session": "x"})
    member = client_of(client, engine, "selangor-stray-care")
    waiting, slug = new_shelter(client)
    if path.endswith("/evidence"):  # The file that the moderator reads at the end.
        stored_file(engine, client, "gebu-dental-care")
    url = fill(path, slug, "gebu-dental-care")
    before = state(engine)
    refused = [
        (visitor, LOGIN),
        (forged, LOGIN),
        (member, MODERATOR_ONLY),
        (waiting, MODERATOR_ONLY),
    ]
    for who, expected in refused:
        for body in ({"reason": REASON}, None, {}):
            response = who.request(method, url, json=body)
            assert (response.status_code, response.json()) == expected, (url, body)
    assert state(engine) == before
    # The same request of the moderator works, so the refusals above are of the role.
    moderator = moderator_of(client, engine)
    # A campaign approval takes the type of help (B-66), not a reason.
    body = {"cause": "medical"} if path.endswith("{campaign_id}/approve") else {"reason": REASON}
    assert moderator.request(method, url, json=body).status_code in (200, 204)

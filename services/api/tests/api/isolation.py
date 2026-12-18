"""The isolation check of each endpoint with data of one shelter (#2129, B-19 criterion 2).

tests/api/test_tenant_isolation.py runs each check, and fails when a scoped endpoint of the app
has no check here (criterion 3). A scoped endpoint uses ShelterScope or has {shelter_id}.
"""

from collections.abc import Callable

from fastapi import FastAPI
from fastapi.dependencies.models import Dependant
from fastapi.routing import iter_route_contexts
from fastapi.testclient import TestClient
from sqlalchemy import Engine

from app.auth.scope import DEMO_SHELTER, shelter_scope
from tests.api.login import client_of
from tests.api.test_shelter_donations_tenant import OWNER, SHELTERS

Check = Callable[[TestClient, Engine], None]


def uses_the_scope(dependant: Dependant) -> bool:
    return dependant.call is shelter_scope or any(map(uses_the_scope, dependant.dependencies))


def routes(app: FastAPI) -> list[tuple[str, str, Dependant | None]]:
    """(method, path, dependencies) of each route of the app.

    FastAPI 0.168 hides the routes of an included router in app.routes, but not in this list.
    """
    contexts = iter_route_contexts(app.routes)
    found = [(c.methods or set(), c.path or "", getattr(c, "dependant", None)) for c in contexts]
    return [(method, path, dependant) for methods, path, dependant in found for method in methods]


def scoped_routes(app: FastAPI) -> set[str]:
    """Each "METHOD /path" of the app that gives or changes data of one shelter."""
    return {
        f"{method} {path}"
        for method, path, dependant in routes(app)
        if "{shelter_id}" in path or (dependant is not None and uses_the_scope(dependant))
    }


def donations_check(client: TestClient, engine: Engine) -> None:
    """A member of shelter A reads no donation list of shelter B. Only the demo shelter is open."""
    for member_of in SHELTERS:
        member = client_of(client, engine, member_of)
        for shelter in SHELTERS:
            for campaign, owner in OWNER.items():
                path = f"/shelters/{shelter}/campaigns/{campaign}/donations"
                response = member.get(path)
                if shelter not in (member_of, DEMO_SHELTER):
                    expected = (403, {"detail": "No access to this shelter"})
                    assert (response.status_code, response.json()) == expected, path
                elif shelter != owner:
                    assert response.status_code == 404, path
                else:
                    assert response.status_code == 200, path
                    assert response.json()["campaign_id"] == campaign


ISOLATION_CHECKS: dict[str, Check] = {
    "GET /shelters/{shelter_id}/campaigns/{campaign_id}/donations": donations_check,
}

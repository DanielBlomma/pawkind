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
from starlette.routing import Mount

from app.auth.scope import DEMO_SHELTER, shelter_scope
from tests.api.isolation_campaigns import CAMPAIGN_CHECKS
from tests.api.isolation_evidence import EVIDENCE_CHECKS
from tests.api.isolation_pages import PAGE_CHECKS
from tests.api.isolation_photos import PHOTO_CHECKS
from tests.api.isolation_provenance import provenance_check
from tests.api.isolation_share_kit import share_kit_check
from tests.api.isolation_updates import updates_check
from tests.api.login import client_of
from tests.api.signup import new_shelter
from tests.api.test_shelter_donations_tenant import OWNER, SHELTERS

Check = Callable[[TestClient, Engine], None]


def uses_the_scope(dependant: Dependant) -> bool:
    return dependant.call is shelter_scope or any(map(uses_the_scope, dependant.dependencies))


def routes(app: FastAPI) -> list[tuple[str, str, Dependant | None]]:
    """(method, path, dependencies) of each route of the app.

    FastAPI 0.168 hides the routes of an included router in app.routes, but not in this list.
    The list does not look into a mounted app, so the guard refuses a mount (B-19 criterion 3).
    """
    contexts = list(iter_route_contexts(app.routes))
    mounts = [c.path for c in contexts if isinstance(c.original_route, Mount)]
    assert not mounts, f"The isolation guard cannot see the routes of a mounted app: {mounts}"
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


def publish_check(client: TestClient, engine: Engine) -> None:
    """A member publishes only for its own shelter (B-62). The demo shelter is not open for it."""
    members = [(client_of(client, engine, shelter), shelter, 204) for shelter in SHELTERS]
    new_member, new_slug = new_shelter(client)
    members.append((new_member, new_slug, 403))  # It waits for review.
    for member, member_of, own in members:
        for shelter in [*SHELTERS, new_slug]:
            response = member.post(f"/shelters/{shelter}/publish")
            expected = own if shelter == member_of else 403
            assert response.status_code == expected, (member_of, shelter)
            if shelter != member_of:
                assert response.json() == {"detail": "No access to this shelter"}


def place_check(client: TestClient, engine: Engine) -> None:
    """A member sets only the place of its own shelter (B-66). The demo shelter is not open."""
    for member_of in SHELTERS:
        member = client_of(client, engine, member_of)
        for shelter in SHELTERS:
            response = member.put(f"/shelters/{shelter}/place", json={"place": "perak"})
            if shelter == member_of:
                assert response.status_code == 200, (member_of, shelter)
            else:
                expected = (403, {"detail": "No access to this shelter"})
                assert (response.status_code, response.json()) == expected, (member_of, shelter)


ISOLATION_CHECKS: dict[str, Check] = {
    "GET /shelters/{shelter_id}/campaigns/{campaign_id}/donations": donations_check,
    "POST /shelters/{shelter_id}/publish": publish_check,
    "PUT /shelters/{shelter_id}/place": place_check,
    **CAMPAIGN_CHECKS,
    **PHOTO_CHECKS,
    **EVIDENCE_CHECKS,
    **PAGE_CHECKS,
    "POST /shelters/{shelter_id}/campaigns/{campaign_id}/updates": updates_check,
    "GET /shelters/{shelter_id}/campaigns/{campaign_id}/provenance": provenance_check,
    "GET /shelters/{shelter_id}/campaigns/{campaign_id}/share-kit": share_kit_check,
}

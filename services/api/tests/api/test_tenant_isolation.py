"""B-19 criteria 2 and 3: each scoped endpoint has an isolation check, and each check passes."""

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import Engine

from app.auth.scope import ShelterScope
from app.main import app
from tests.api.isolation import ISOLATION_CHECKS, routes, scoped_routes, uses_the_scope


def test_each_scoped_endpoint_has_an_isolation_check() -> None:
    missing = scoped_routes(app) - set(ISOLATION_CHECKS)
    assert not missing, f"Add an isolation check to tests/api/isolation.py for {missing}"
    assert set(ISOLATION_CHECKS) <= scoped_routes(app)


@pytest.mark.parametrize("route", sorted(ISOLATION_CHECKS))
def test_the_endpoint_is_isolated(client: TestClient, engine: Engine, route: str) -> None:
    ISOLATION_CHECKS[route](client, engine)


def test_the_guard_finds_a_new_scoped_endpoint() -> None:
    bigger = FastAPI()
    bigger.router.routes.extend(app.routes)

    @bigger.get("/my/notes")
    def notes(shelter: ShelterScope) -> str:
        return shelter

    @bigger.post("/shelters/{shelter_id}/notes")
    def add_note(shelter_id: str) -> str:
        return shelter_id

    new = {"GET /my/notes", "POST /shelters/{shelter_id}/notes"}
    assert scoped_routes(bigger) - set(ISOLATION_CHECKS) == new


def test_each_route_with_a_shelter_in_the_path_uses_the_scope() -> None:
    with_a_shelter = [(path, d) for _, path, d in routes(app) if "{shelter_id}" in path]
    assert with_a_shelter
    for path, dependant in with_a_shelter:
        assert dependant is not None and uses_the_scope(dependant), path

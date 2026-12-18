"""B-19 criterion 3 (tester): the guard also finds a scoped endpoint in a mounted app."""

import pytest
from fastapi import APIRouter, FastAPI

from app.auth.scope import ShelterScope
from app.main import app
from tests.api.isolation import ISOLATION_CHECKS, scoped_routes


def notes_app() -> FastAPI:
    notes = FastAPI()

    @notes.get("/shelters/{shelter_id}/private-notes")
    def private_notes(shelter: ShelterScope) -> str:
        return shelter

    return notes


def guard_fails(bigger: FastAPI) -> bool:
    """True when the guard does not accept the app: it raises, or it finds a route with no check."""
    try:
        return bool(scoped_routes(bigger) - set(ISOLATION_CHECKS))
    except AssertionError:
        return True


@pytest.mark.parametrize("through_a_router", [False, True])
def test_the_guard_fails_for_a_scoped_endpoint_in_a_mounted_app(through_a_router: bool) -> None:
    bigger = FastAPI()
    bigger.router.routes.extend(app.routes)
    if through_a_router:
        router = APIRouter()
        router.mount("/mounted", notes_app())
        bigger.include_router(router)
    else:
        bigger.mount("/mounted", notes_app())
    assert guard_fails(bigger)

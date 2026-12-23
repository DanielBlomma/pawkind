"""The access check of each /donor endpoint (B-119 criterion 4, #2129).

tests/api/test_donor_access.py fails when a route of /donor does not use DonorOnly.
"""

from fastapi import FastAPI
from fastapi.dependencies.models import Dependant

from app.donors.scope import donor_only
from tests.api.isolation import routes


def uses_donor_only(dependant: Dependant) -> bool:
    return dependant.call is donor_only or any(map(uses_donor_only, dependant.dependencies))


def donor_routes(app: FastAPI) -> list[tuple[str, str, Dependant | None]]:
    """(method, path, dependencies) of each route of /donor."""
    return [route for route in routes(app) if route[1].startswith("/donor/")]


def staff_routes(app: FastAPI) -> list[tuple[str, str]]:
    """(method, path) of each shelter route and each moderator route."""
    found = [(m, p) for m, p, _ in routes(app) if p.startswith(("/shelters/", "/moderation/"))]
    return sorted(found)


def fill(path: str, shelter: str, waiting: str, campaign: str, photo: str) -> str:
    """The path with real ids: a shelter of the seed, a shelter that waits for review (for the
    moderator routes), a campaign of the shelter and a photo id.
    """
    return (
        path.replace("{shelter_id}", shelter)
        .replace("{shelter_slug}", waiting)
        .replace("{campaign_id}", campaign)
        .replace("{photo_id}", photo)
    )

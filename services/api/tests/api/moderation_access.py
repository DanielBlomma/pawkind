"""The access check of each moderator endpoint (B-26 criterion 4, #2129).

The endpoints of /moderation are not scoped to one shelter: only the moderator can use them.
tests/api/test_moderation_access.py fails when a route of /moderation does not use ModeratorOnly.
"""

from fastapi import FastAPI
from fastapi.dependencies.models import Dependant

from app.moderation.scope import moderator_only
from tests.api.isolation import routes


def uses_moderator_only(dependant: Dependant) -> bool:
    return dependant.call is moderator_only or any(map(uses_moderator_only, dependant.dependencies))


def moderator_routes(app: FastAPI) -> list[tuple[str, str, Dependant | None]]:
    """(method, path, dependencies) of each route of /moderation."""
    return [route for route in routes(app) if route[1].startswith("/moderation")]


def fill(path: str, shelter: str, campaign: str) -> str:
    return path.replace("{shelter_slug}", shelter).replace("{campaign_id}", campaign)

"""B-19 criterion 1 (tester): docs/authz.md has a row for each endpoint of the API and each role."""

import re
from pathlib import Path

from app.main import app
from tests.api.isolation import routes

DOC = Path(__file__).resolve().parents[4] / "docs" / "authz.md"
HEADER = "| Endpoint | No login (donor, sponsor) | Shelter member of shelter A | Moderator |"


def matrix() -> list[list[str]]:
    """The cells of each row of the endpoint table."""
    lines = DOC.read_text().split(HEADER, 1)[1].strip().splitlines()[1:]
    rows = [line for line in lines[: next(i for i, x in enumerate(lines) if not x.startswith("|"))]]
    return [[cell.strip() for cell in row.strip("|").split("|")] for row in rows]


def endpoints() -> set[str]:
    """Each "METHOD /path" of the app. HEAD of a GET path is a part of that GET."""
    found = {f"{method} {path}" for method, path, _ in routes(app)}
    return {e for e in found if not (e.startswith("HEAD ") and "GET" + e[4:] in found)}


def test_each_endpoint_of_the_api_has_a_row_and_each_row_is_an_endpoint() -> None:
    named = {m for row in matrix() for m in re.findall(r"`([A-Z]+ /[^`]*)`", row[0])}
    assert endpoints() - named == set(), "Add these endpoints to docs/authz.md"
    assert named - endpoints() == set(), "These rows of docs/authz.md are not endpoints"


def test_each_row_gives_the_access_of_each_role() -> None:
    rows = matrix()
    assert len(rows) >= len(endpoints())
    for row in rows:
        assert len(row) == 4 and all(row), row

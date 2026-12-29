"""B-218: a request above 6 MB gets 413, and the API does not keep its body."""

import sys

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine

from tests.api.bodies import (
    EVIDENCE,
    MB,
    PHOTOS,
    SUGGESTION,
    form,
    pieces,
    request,
)
from tests.api.evidence import put
from tests.api.photos import image_bytes, own, upload, uploaded
from tests.api.shelter_campaigns import create, member

LIMIT = 6 * MB
PIECE = 64 * 1024
REFUSED = (413, {"detail": "Request too large: the maximum is 6 MB"})
FILE_TOO_LARGE = (413, {"detail": "File too large: the maximum is 5 MB"})
UPLOADS = pytest.mark.parametrize("route", [PHOTOS, EVIDENCE, SUGGESTION])
pytestmark = pytest.mark.skipif(sys.platform != "linux", reason="/proc is only on Linux")


@UPLOADS
@pytest.mark.parametrize("login", [False, True])
def test_a_large_content_length_is_refused_before_the_body(
    client: TestClient, engine: Engine, route: tuple[str, str], login: bool
) -> None:
    user = member(client, engine) if login else None
    body = form(LIMIT + 1)
    result = request(route, pieces(body), len(body), user)
    assert (result.answer, result.read, result.files) == (REFUSED, 0, set())


@UPLOADS
@pytest.mark.parametrize("login", [False, True])
def test_a_large_body_with_no_content_length_stops_at_the_limit(
    client: TestClient, engine: Engine, route: tuple[str, str], login: bool
) -> None:
    user = member(client, engine) if login else None
    result = request(route, pieces(form(20 * MB)), client=user)
    assert (result.answer, result.read) == (REFUSED, LIMIT + PIECE)
    assert len(result.files) == 1  # The test sees the temporary file of the upload.
    assert result.left == set()


@pytest.mark.parametrize("known_length", [False, True])
def test_a_body_of_exactly_6_mb_passes_the_limit(
    client: TestClient, engine: Engine, known_length: bool
) -> None:
    body = form(LIMIT)
    length = LIMIT if known_length else None
    result = request(PHOTOS, pieces(body), length, member(client, engine))
    assert (result.answer, result.read, result.left) == (FILE_TOO_LARGE, LIMIT, set())


def test_one_byte_more_than_6_mb_with_no_content_length_is_refused(client: TestClient) -> None:
    assert request(SUGGESTION, pieces(form(LIMIT + 1))).answer == REFUSED


@pytest.mark.parametrize("known_length", [False, True])
def test_a_large_json_body_is_refused(client: TestClient, known_length: bool) -> None:
    body = b'{"email": "' + b"x" * LIMIT + b'"}'
    length = len(body) if known_length else None
    result = request(("POST", "/auth/login"), pieces(body), length, content_type="application/json")
    assert result.answer == REFUSED


def test_a_refused_request_does_not_do_the_action_of_a_route_with_no_body(
    client: TestClient, engine: Engine
) -> None:
    user = member(client, engine)
    photo = uploaded(user)
    result = request(("DELETE", own(end=f"/{photo}")), [], LIMIT + 1, user)
    assert result.answer == REFUSED
    assert photo in [p["id"] for p in user.get(own()).json()]


def test_a_route_that_reads_no_body_gives_its_usual_answer(client: TestClient) -> None:
    result = request(("GET", "/health"), pieces(form(20 * MB)))
    assert (result.answer, result.read) == ((200, {"status": "ok"}), 0)


def test_a_photo_and_an_evidence_file_of_almost_5_mb_are_saved(
    client: TestClient, engine: Engine
) -> None:
    user = member(client, engine)
    photo = image_bytes("PNG")
    photo += b"\0" * (5 * MB - 1024 - len(photo))
    assert upload(user, photo).status_code == 201
    draft = create(user)["id"]
    assert put(user, draft, photo).status_code == 204


def test_a_photo_between_5_and_6_mb_keeps_its_answer(client: TestClient, engine: Engine) -> None:
    photo = image_bytes("PNG") + b"\0" * (5 * MB + MB // 2)
    response = upload(member(client, engine), photo)
    assert (response.status_code, response.json()) == FILE_TOO_LARGE

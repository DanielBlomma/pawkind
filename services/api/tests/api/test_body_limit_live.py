"""B-218: a raw client sends too much to a real server with a database and a real login."""

import sys
import tempfile
import time
from collections.abc import Callable, Iterator
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import URL, Engine

from tests.api.bodies import EVIDENCE, MB, PHOTOS, SUGGESTION, form
from tests.api.live import Answer, Wire, peak_memory, temporary_sizes
from tests.api.photos import SHELTER, image_bytes, own
from tests.api.shelter_campaigns import member
from tests.api.test_body_limit_server import Server

LIMIT = 6 * MB
REFUSED = (413, {"detail": "Request too large: the maximum is 6 MB"})
FILE_TOO_LARGE = (413, {"detail": "File too large: the maximum is 5 MB"})
PAGE_PHOTO = ("PUT", f"/shelters/{SHELTER}/page/photo")
LOGIN = ("POST", "/auth/login")
CHUNKED = "Transfer-Encoding: chunked"
JSON = "application/json"
ROUTES = pytest.mark.parametrize("route", [PHOTOS, EVIDENCE, PAGE_PHOTO, SUGGESTION])
LOGINS = pytest.mark.parametrize("login", [False, True])
pytestmark = pytest.mark.skipif(sys.platform != "linux", reason="/proc is only on Linux")


@pytest.fixture
def user(client: TestClient, engine: Engine) -> TestClient:
    return member(client, engine)


@pytest.fixture
def server(
    user: TestClient, migrated_db: URL, media: Path, monkeypatch: pytest.MonkeyPatch
) -> Iterator[Server]:
    """A server with the database, the photo folder and the login of the test."""
    monkeypatch.setenv("DATABASE_URL", migrated_db.render_as_string(False))
    monkeypatch.setenv("MEDIA_STORAGE", "local")
    monkeypatch.setenv("MEDIA_DIR", str(media))
    monkeypatch.setenv("RATE_LIMIT_FACTOR", "1000")
    with tempfile.TemporaryDirectory() as folder:
        server = Server(folder)
        try:
            server.wait()
            yield server
        finally:
            server.process.terminate()
            server.process.wait(timeout=30)


@pytest.fixture
def wire(server: Server, user: TestClient) -> Iterator[Callable[..., Wire]]:
    """Opens a connection to the server, with or without the login of the member."""
    opened = []
    cookie = "; ".join(f"{name}={value}" for name, value in user.cookies.items())

    def connect(login: bool = True) -> Wire:
        opened.append(Wire(server.uds, cookie if login else ""))
        return opened[-1]

    yield connect
    for one in opened:  # An open connection stops the end of the server.
        one.socket.close()


def wait_for_file(server: Server, size: int) -> None:
    deadline = time.monotonic() + 20
    while not any(found >= size for found in temporary_sizes(server.process.pid)):
        assert time.monotonic() < deadline, temporary_sizes(server.process.pid)
        time.sleep(0.02)


@ROUTES
@LOGINS
def test_the_api_does_not_ask_for_a_large_body(
    wire: Callable[..., Wire], server: Server, route: tuple[str, str], login: bool
) -> None:
    """Uvicorn sends 100 Continue when the app asks for the body. Here the first answer is 413."""
    client = wire(login)
    client.head(route, f"Content-Length: {LIMIT + 1}", "Expect: 100-continue")
    assert client.answer() == REFUSED
    assert temporary_sizes(server.process.pid) == []

    # A request of the maximum size gets the 100, so the check above can fail.
    other = wire(login)
    other.head(route, f"Content-Length: {LIMIT}", "Expect: 100-continue")
    assert other.answer() == (100, "")


@ROUTES
@LOGINS
def test_the_api_stops_at_the_limit_with_no_content_length(
    wire: Callable[..., Wire], server: Server, route: tuple[str, str], login: bool
) -> None:
    client = wire(login)
    client.head(route, CHUNKED)
    client.send(form(LIMIT + MB)[:LIMIT], chunks=True)
    wait_for_file(server, LIMIT - 1024)
    assert client.answer(0.5) is None  # Exactly 6 MB, and the API waits for more.
    client.send(b"x", chunks=True)
    assert client.answer() == REFUSED  # The client did not send the end of the body.
    assert temporary_sizes(server.process.pid) == []
    client.end()
    assert client.health() == (200, {"status": "ok"})


@pytest.mark.parametrize("chunks", [False, True])
@pytest.mark.parametrize("route", [PHOTOS, LOGIN])
def test_the_api_does_not_keep_the_rest_of_a_large_body(
    wire: Callable[..., Wire], server: Server, route: tuple[str, str], chunks: bool
) -> None:
    body = form(60 * MB) if route == PHOTOS else b'{"email": "' + b"x" * (60 * MB) + b'"}'
    client = wire()
    assert client.health() == (200, {"status": "ok"})
    before = peak_memory(server.process.pid)
    length = CHUNKED if chunks else f"Content-Length: {len(body)}"
    client.head(
        route, length, content_type=JSON if route == LOGIN else "multipart/form-data; boundary=B"
    )
    sent = LIMIT + 1 if chunks else 0
    client.send(body[:sent], chunks)
    assert client.answer() == REFUSED
    for start in range(sent, len(body), MB):
        client.send(body[start : start + MB], chunks)
        assert temporary_sizes(server.process.pid) == []
    if chunks:
        client.end()
    assert client.health() == (200, {"status": "ok"})
    # The JSON body stays in memory until the limit, and the parser of the form has some copies.
    assert peak_memory(server.process.pid) - before < 20 * MB


@pytest.mark.parametrize("chunks", [False, True])
def test_the_limit_is_exactly_6_mb(wire: Callable[..., Wire], chunks: bool) -> None:
    answers = []
    for size in (LIMIT, LIMIT + 1):
        client = wire()
        client.head(PHOTOS, CHUNKED if chunks else f"Content-Length: {size}")
        client.send(form(size), chunks)
        if chunks:
            client.end()
        answers.append(client.answer())
    assert answers == [FILE_TOO_LARGE, REFUSED]


def test_a_small_content_length_does_not_pass_a_body_in_chunks(wire: Callable[..., Wire]) -> None:
    client = wire()
    client.head(PHOTOS, "Content-Length: 100", CHUNKED)
    client.send(form(LIMIT + MB)[: LIMIT + 1], chunks=True)
    assert client.answer() == REFUSED


def test_a_false_small_content_length_saves_no_photo(
    wire: Callable[..., Wire], server: Server, user: TestClient
) -> None:
    """The API reads only the 1,000 bytes. The rest is not a correct request, so it gets 400."""
    before = user.get(own()).json()
    client = wire()
    client.head(PHOTOS, "Content-Length: 1000")
    client.send(form(20 * MB)[:1000])
    first = client.answer()
    assert first is not None and first[0] in (400, 422)
    client.send(b"x" * 1000 + b"\r\n\r\n")
    second = client.answer()
    assert second is not None and second[0] == 400
    while client.socket.recv(65536):  # It ends, because the API closes the connection.
        pass
    assert temporary_sizes(server.process.pid) == []
    assert user.get(own()).json() == before


@pytest.mark.parametrize("value", ["-1", "abc", "9" * 5000, "10\r\nContent-Length: 20"])
def test_a_content_length_that_is_not_valid_gets_400(wire: Callable[..., Wire], value: str) -> None:
    client = wire()
    client.head(PHOTOS, f"Content-Length: {value}")
    answer = client.answer()
    assert answer is not None and answer[0] == 400


def test_the_api_answers_during_many_large_requests(
    wire: Callable[..., Wire], server: Server
) -> None:
    body = form(30 * MB)

    def large(number: int) -> Answer | None:
        client, chunks = wire(), number % 2 == 0
        client.head(PHOTOS, CHUNKED if chunks else f"Content-Length: {len(body)}")
        client.send(body, chunks)
        if chunks:
            client.end()
        return client.answer(60)

    times = []
    with ThreadPoolExecutor(20) as pool:
        running = [pool.submit(large, number) for number in range(20)]
        while not all(one.done() for one in running):
            start = time.monotonic()
            assert wire(False).health() == (200, {"status": "ok"})
            times.append(time.monotonic() - start)
        assert [one.result() for one in running] == [REFUSED] * 20
    assert len(times) > 3 and max(times) < 2
    assert temporary_sizes(server.process.pid) == []


def test_an_upload_after_a_refused_request_is_saved(
    wire: Callable[..., Wire], user: TestClient
) -> None:
    photo = form(1).replace(b"\r\n\r\n", b"\r\n\r\n" + image_bytes("JPEG"), 1)
    saved = len(user.get(own()).json())
    client = wire()
    for same in (True, False):  # On the same connection, and on a new one.
        client.head(PHOTOS, f"Content-Length: {LIMIT + 1}")
        client.send(form(LIMIT + 1))
        assert client.answer() == REFUSED
        client = client if same else wire()
        client.head(PHOTOS, f"Content-Length: {len(photo)}")
        client.send(photo)
        answer = client.answer()
        assert answer is not None and answer[0] == 201
        assert answer[1]["id"] in [found["id"] for found in user.get(own()).json()]
    assert len(user.get(own()).json()) == saved + 2

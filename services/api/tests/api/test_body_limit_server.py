"""B-218: a client of a real server gets the 413, also when it still sends its body."""

import http.client
import json
import socket
import subprocess
import sys
import tempfile
import time
from collections.abc import Iterator

import pytest

from tests.api.bodies import EVIDENCE, FORM, MB, PHOTOS, SUGGESTION, form, pieces, temporary_files
from tests.api.test_species_model import API

BODY = form(30 * MB)
REFUSED = (413, {"detail": "Request too large: the maximum is 6 MB"})
pytestmark = pytest.mark.skipif(sys.platform != "linux", reason="/proc is only on Linux")


class Server:
    """The API in a new process. It uses a socket file, not a port, and no database."""

    def __init__(self, folder: str) -> None:
        self.uds = f"{folder}/api.sock"
        command = [sys.executable, "-m", "uvicorn", "app.main:app", "--uds", self.uds]
        # The capture files of pytest have no name too, so the process must not inherit them.
        output = subprocess.DEVNULL
        self.process = subprocess.Popen(command, cwd=API, stdout=output, stderr=output)

    def connect(self) -> http.client.HTTPConnection:
        connection = http.client.HTTPConnection("api", timeout=30)
        connection.sock = socket.socket(socket.AF_UNIX)
        connection.sock.settimeout(30)
        connection.sock.connect(self.uds)
        return connection

    def wait(self) -> None:
        deadline = time.monotonic() + 60
        while time.monotonic() < deadline and self.process.poll() is None:
            try:
                self.connect().close()
                return
            except (FileNotFoundError, ConnectionRefusedError):
                time.sleep(0.05)
        pytest.fail("The API did not start")


@pytest.fixture(scope="module")
def server() -> Iterator[Server]:
    with tempfile.TemporaryDirectory() as folder:
        server = Server(folder)
        try:
            server.wait()
            yield server
        finally:
            server.process.terminate()
            server.process.wait(timeout=30)


@pytest.mark.parametrize("route", [PHOTOS, EVIDENCE, SUGGESTION])
@pytest.mark.parametrize("known_length", [False, True])
def test_a_client_that_sends_all_of_a_large_body_gets_the_413(
    server: Server, route: tuple[str, str], known_length: bool
) -> None:
    connection = server.connect()
    headers = {"Content-Type": FORM}
    if known_length:
        headers["Content-Length"] = str(len(BODY))
    # With no Content-Length, http.client sends an iterable body in chunks.
    connection.request(*route, body=iter(pieces(BODY)), headers=headers)
    response = connection.getresponse()
    assert (response.status, json.loads(response.read())) == REFUSED
    assert temporary_files(server.process.pid) == set()

    # The API discarded the rest of the body, thus the next request on the connection is correct.
    connection.request("GET", "/health")
    assert connection.getresponse().status == 200
    connection.close()

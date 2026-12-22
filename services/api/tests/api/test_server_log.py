"""B-72 T2: the start command of the API image prints no clear IP address and no user agent."""

import json
import os
import socket
import subprocess
import sys
import time
import urllib.request
import uuid
from pathlib import Path

from sqlalchemy import URL, Engine
from sqlalchemy.orm import Session

from app.seed import seed
from tests.api.visits import AGENT, IP, SALT, rows, visit

API_DIR = Path(__file__).resolve().parents[2]


def free_port() -> int:
    """A port in the block of the agent (E2E_PORT_BASE), else a free port of the system."""
    if base := os.environ.get("E2E_PORT_BASE"):
        return int(base) + 30
    with socket.socket() as probe:
        probe.bind(("127.0.0.1", 0))
        return int(probe.getsockname()[1])


def start_command() -> list[str]:
    line = next(x for x in (API_DIR / "Dockerfile").read_text().splitlines() if x.startswith("CMD"))
    return list(json.loads(line.removeprefix("CMD")))


def call(port: int, path: str, body: object, headers: dict[str, str]) -> int:
    data = json.dumps(body).encode() if body is not None else None
    request = urllib.request.Request(f"http://127.0.0.1:{port}{path}", data, headers)
    request.add_header("Content-Type", "application/json")
    with urllib.request.urlopen(request, timeout=10) as answer:
        return int(answer.status)


def wait_for(port: int) -> None:
    for _ in range(100):
        try:
            call(port, "/health", None, {})
            return
        except OSError:
            time.sleep(0.2)
    raise AssertionError("The API did not start")


def test_the_api_image_command_prints_no_ip_address_and_no_user_agent(
    migrated_db: URL, engine: Engine
) -> None:
    with Session(engine) as session, session.begin():
        seed(session)
    port = free_port()
    path = f"{Path(sys.executable).parent}{os.pathsep}{os.environ['PATH']}"
    env = {**os.environ, "PORT": str(port), "PATH": path, "EVENT_IP_SALT": SALT}
    env["DATABASE_URL"] = migrated_db.render_as_string(False)
    server = subprocess.Popen(
        start_command(), cwd=API_DIR, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT
    )
    try:
        wait_for(port)
        headers = visit(uuid.uuid4()) | {"X-Forwarded-For": IP}
        donation = {"campaign_id": "milo-vaccines", "amount": 25}
        key = {"Idempotency-Key": str(uuid.uuid4())}
        assert call(port, "/donations", donation, headers | key) == 201
        share = {"kind": "share", "campaign_id": "milo-vaccines"}
        assert call(port, "/events", share, headers) == 204
        assert call(port, "/health", None, headers) == 200
        # The events are written after the answer.
        for _ in range(50):
            if len(rows(engine)) == 2:
                break
            time.sleep(0.1)
        assert len(rows(engine)) == 2
    finally:
        server.terminate()
        output = server.communicate(timeout=20)[0].decode()

    assert "Application startup complete" in output  # The test reads the output.
    assert IP not in output and AGENT not in output

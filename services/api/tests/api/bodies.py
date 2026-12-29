"""Helpers of the tests of the body limit (B-218): a request in chunks, straight to the ASGI app."""

import asyncio
import json
import os
from collections.abc import Iterable
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

from fastapi.testclient import TestClient
from starlette.types import Message

from app.main import app
from tests.api.photos import CAMPAIGN, SHELTER

MB = 1024 * 1024
FORM = "multipart/form-data; boundary=B"
START = (
    b'--B\r\nContent-Disposition: form-data; name="file"; filename="photo.jpg"\r\n'
    b"Content-Type: image/jpeg\r\n\r\n"
)
END = b"\r\n--B--\r\n"
PHOTOS = ("POST", f"/shelters/{SHELTER}/campaigns/{CAMPAIGN}/photos")
EVIDENCE = ("PUT", f"/shelters/{SHELTER}/campaigns/{CAMPAIGN}/evidence")
SUGGESTION = ("POST", "/species/suggestion")


def form(size: int) -> bytes:
    """A form with one file. The full body has this size."""
    return START + b"x" * (size - len(START) - len(END)) + END


def temporary_files(process: int | str = "self") -> set[str]:
    """The open temporary files of the process. On Linux they have no name, so /tmp has no list."""
    links = set()
    for number in Path(f"/proc/{process}/fd").iterdir():
        try:
            links.add(os.readlink(number))
        except FileNotFoundError:  # The process closed it after the list.
            continue
    return {link for link in links if link.endswith(" (deleted)")}


@dataclass
class Result:
    status: int = 0
    body: bytes = b""
    read: int = 0  # The bytes that the API asked for.
    files: set[str] = field(default_factory=set)  # The temporary files during the request.
    left: set[str] = field(default_factory=set)  # The temporary files after the answer.

    @property
    def answer(self) -> tuple[int, Any]:
        return self.status, json.loads(self.body)


def request(
    route: tuple[str, str],
    chunks: Iterable[bytes],
    length: int | None = None,
    client: TestClient | None = None,
    content_type: str = FORM,
) -> Result:
    """Send the chunks, with the login of the client. A length of None sends no Content-Length."""
    method, path = route
    headers = [(b"host", b"testserver"), (b"content-type", content_type.encode())]
    if length is not None:
        headers.append((b"content-length", str(length).encode()))
    if client is not None:
        cookies = "; ".join(f"{name}={value}" for name, value in client.cookies.items())
        headers.append((b"cookie", cookies.encode()))
    scope = {
        "type": "http",
        "asgi": {"version": "3.0"},
        "http_version": "1.1",
        "method": method,
        "scheme": "https",
        "path": path,
        "raw_path": path.encode(),
        "root_path": "",
        "query_string": b"",
        "headers": headers,
        "client": ("127.0.0.1", 1),
        "server": ("testserver", 443),
    }
    before, result, data = temporary_files(), Result(), iter(chunks)

    async def receive() -> Message:
        result.files |= temporary_files() - before
        chunk = next(data, None)
        result.read += len(chunk or b"")
        return {"type": "http.request", "body": chunk or b"", "more_body": chunk is not None}

    async def send(message: Message) -> None:
        result.status = message.get("status", result.status)
        result.body += message.get("body", b"")

    asyncio.run(app(scope, receive, send))
    result.left = temporary_files() - before
    return result


def pieces(body: bytes, size: int = 64 * 1024) -> list[bytes]:
    return [body[start : start + size] for start in range(0, len(body), size)]

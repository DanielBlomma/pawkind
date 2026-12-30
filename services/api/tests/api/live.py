"""A raw client of a real API server (B-218): it can stop in the middle of a request."""

import json
import os
import re
import socket
from pathlib import Path
from typing import Any

from tests.api.bodies import FORM

Answer = tuple[int, Any]
PIECE = 64 * 1024


def temporary_sizes(process: int) -> list[int]:
    """The size of each open file of the process that has no name."""
    sizes = []
    for link in Path(f"/proc/{process}/fd").iterdir():
        try:
            if os.readlink(link).endswith(" (deleted)"):
                sizes.append(link.stat().st_size)
        except FileNotFoundError:  # The process closed it after the list.
            continue
    return sizes


def peak_memory(process: int) -> int:
    """The largest memory of the process until now, in bytes."""
    found = re.search(r"VmHWM:\s+(\d+) kB", Path(f"/proc/{process}/status").read_text())
    assert found
    return int(found[1]) * 1024


class Wire:
    """One connection to the socket file of the server."""

    def __init__(self, uds: str, cookie: str = "") -> None:
        self.socket = socket.socket(socket.AF_UNIX)
        self.socket.connect(uds)
        self.cookie = cookie
        self.read = b""

    def head(self, route: tuple[str, str], *headers: str, content_type: str = FORM) -> None:
        lines = ["{} {} HTTP/1.1".format(*route), "Host: api", f"Content-Type: {content_type}"]
        if self.cookie:
            lines.append(f"Cookie: {self.cookie}")
        self.socket.sendall("\r\n".join([*lines, *headers, "", ""]).encode())

    def send(self, data: bytes, chunks: bool = False) -> None:
        self.socket.settimeout(30)
        view = memoryview(data)  # Many clients send the same body, so none of them copies it.
        for start in range(0, len(view), PIECE):
            piece = view[start : start + PIECE]
            self.socket.sendall(b"%x\r\n%b\r\n" % (len(piece), bytes(piece)) if chunks else piece)

    def end(self) -> None:
        """The end of a body in chunks."""
        self.socket.sendall(b"0\r\n\r\n")

    def answer(self, seconds: float = 10) -> Answer | None:
        """The next answer, also a 100 Continue. None when no answer comes in this time."""
        self.socket.settimeout(seconds)
        try:
            while b"\r\n\r\n" not in self.read:
                self.more()
            head, self.read = self.read.split(b"\r\n\r\n", 1)
            found = re.search(rb"content-length: (\d+)", head, re.IGNORECASE)
            length = int(found[1]) if found else 0
            while len(self.read) < length:
                self.more()
        except TimeoutError:
            return None
        body, self.read = self.read[:length], self.read[length:]
        kind = b"content-type: application/json" in head.lower()
        return int(head.split()[1]), json.loads(body) if kind else body.decode()

    def more(self) -> None:
        data = self.socket.recv(65536)
        assert data, "The server closed the connection"
        self.read += data

    def health(self) -> Answer | None:
        self.head(("GET", "/health"))
        return self.answer()

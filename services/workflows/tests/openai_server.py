"""A local HTTP server in place of the OpenAI API, for the tests of the real client."""

import json
import os
import threading
import time
from collections.abc import Iterator
from contextlib import contextmanager
from dataclasses import dataclass, field
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any


@dataclass
class Answer:
    status: int = 200
    body: bytes = b"{}"
    delay: float = 0.0
    # The time between two bytes of the body: each wait is short, but the full body is slow.
    drip: float = 0.0
    seen: list[dict[str, Any]] = field(default_factory=list)


def handler(answer: Answer) -> type[BaseHTTPRequestHandler]:
    class Handler(BaseHTTPRequestHandler):
        def do_POST(self) -> None:
            size = int(self.headers["Content-Length"])
            body = json.loads(self.rfile.read(size))
            answer.seen.append({"auth": self.headers["Authorization"], "body": body})
            time.sleep(answer.delay)
            self.send_response(answer.status)
            self.send_header("Content-Length", str(len(answer.body)))
            self.end_headers()
            try:
                for index in range(len(answer.body)):
                    self.wfile.write(answer.body[index : index + 1])
                    self.wfile.flush()
                    time.sleep(answer.drip)
            except OSError:
                pass  # The client closed the connection after its timeout.

        def log_message(self, *args: Any) -> None:
            pass

    return Handler


@contextmanager
def serve(answer: Answer) -> Iterator[str]:
    """Give the URL of the server while it runs."""
    # A sandbox can permit only the ports of its block (E2E_PORT_BASE). CI takes a free port.
    base = os.environ.get("E2E_PORT_BASE")
    port = int(base) + 20 if base else 0
    server = ThreadingHTTPServer(("127.0.0.1", port), handler(answer))
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        yield f"http://127.0.0.1:{server.server_address[1]}/v1/chat/completions"
    finally:
        server.shutdown()
        server.server_close()

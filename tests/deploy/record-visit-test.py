"""B-252: infra/record-visit.py against a local server with fixed pages. Run it from the repo root:

  python3 -I tests/deploy/record-visit-test.py

It never opens the live demo. For each visit, it compares all the requests that the server got with one GET.
"""

import json
import os
import re
import resource
import subprocess
import sys
import tempfile
import threading
import time
from contextlib import contextmanager
from datetime import UTC, datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
# In the factory, only the ports from E2E_PORT_BASE are open. Without it, the system gives a free port.
PORT = int(os.environ.get("E2E_PORT_BASE", "0"))
NO_CAMPAIGNS = {"en": "Sorry, we cannot show the campaigns now.", "ms": "Maaf, kami tidak dapat menunjukkan kempen sekarang."}
NO_SHELTERS = {
    "en": "Sorry, we cannot show the shelters now.",
    "ms": "Maaf, kami tidak dapat menunjukkan pusat perlindungan sekarang.",
}
failures = []


def check(name, passed, detail=""):
    print(f"{'ok  ' if passed else 'FAIL'} {name}{'' if passed else f': {detail}'}")
    if not passed:
        failures.append(name)


def page(language, campaigns=3, shelters=2, extra=""):
    """Discover with the HTML of the app. None is a list that the API did not give. Each page has the error texts in a script."""
    rows = f'<div class="map-error"><p role="status">{NO_SHELTERS[language]}</p></div>'
    if shelters is not None:
        row = '<li data-shelter="s{0}"><button type="button" class="map-row"><span class="map-row-name">Shelter {0}</span></button></li>'
        rows = f'<ol class="map-rows">{"".join(row.format(n) for n in range(shelters))}</ol>'
    amount = f'<p class="story-error">{NO_CAMPAIGNS[language]}</p>' if campaigns is None else "<p>RM 240</p>"
    card = f'<li class="browse-card"><h3><a class="browse-link" data-visit="click" href="/{language}/campaigns/c%d">Campaign</a></h3></li>'
    count = NO_CAMPAIGNS[language] if campaigns is None else f"{campaigns} campaigns"
    return (
        f'<!DOCTYPE html><html lang="{language}"><head><title>PawKind</title></head><body><div hidden=""><!--$--><!--/$--></div>'
        f'<section id="map">{rows}</section>'
        f'<section id="story"><a class="story-play" href="/{language}/campaigns/milo-vaccines">Milo</a>{amount}</section>'
        f'<section id="campaigns"><p role="status" class="browse-count">{count}</p>'
        f'<ul class="browse-list">{"".join(card % n for n in range(campaigns or 0))}</ul></section>{extra}'
        f"<script>self.__next_f.push([1,{json.dumps([NO_CAMPAIGNS[language], NO_SHELTERS[language]])}])</script></body></html>"
    ).encode()


HIDDEN = f'<div hidden=""><div>{NO_CAMPAIGNS["en"]}</div><a class="browse-link" href="/en/campaigns/x"></a></div>'
HIDDEN += f'<template><button class="map-row"></button>{NO_SHELTERS["en"]}</template>'
HIDDEN += '<img hidden><img hidden="" src="/x.png"/>'
HIDDEN += f'<p class="story-error"><script>{NO_CAMPAIGNS["en"]}</script></p>'
AFTER = f'<div hidden=""><div>x</div>x</div><img hidden><p class="story-error">{NO_CAMPAIGNS["en"]}</p>'
OTHER = '<a class="browse-link" href="/en/shelter/x">Shelter</a><a href="/en/campaigns/x">Campaign</a>'
OTHER += '<link rel="prefetch" class="browse-link" href="/en/campaigns/x">'
# A shelter can write the same words in its own texts.
WORDS = f'<p class="card-summary">{NO_CAMPAIGNS["en"]}</p><span class="map-row-name">{NO_SHELTERS["en"]}</span>'
WORDS += f'<div class="map-error"></div><p role="status">{NO_SHELTERS["en"]}</p>'
WORDS += f'<section class="map-error"><section></section></section><p role="status">{NO_SHELTERS["en"]}</p>'
NESTED = f'<div class="map-error"><div></div><p role="status">{NO_SHELTERS["en"]}</p></div>'


class Server(BaseHTTPRequestHandler):
    """Each request goes into the list, with its method and its path."""

    def parse_request(self):
        parsed = super().parse_request()
        if parsed:
            self.server.requests.append(f"{self.command} {self.path}")
        return parsed

    def do_GET(self):
        self.server.during()
        answer = self.server.answer
        if answer == "silent":
            self.server.stop.wait()
        elif answer == "slow":
            self.send_response(200)
            self.end_headers()
            while not self.server.stop.wait(0.3):
                self.wfile.write(b" ")
        elif answer != "closed":
            status, body, missing, wait = answer
            time.sleep(wait)
            self.send_response(status)
            if status == 307:
                self.send_header("Location", "/ms")
            self.send_header("Content-Length", str(len(body) + missing))
            self.end_headers()
            self.wfile.write(body)

    def log_message(self, *_):
        pass


@contextmanager
def serve(answer, during=lambda: None):
    """A server that gives the answer. It runs the function during before each answer."""
    server = ThreadingHTTPServer(("127.0.0.1", PORT), Server)
    server.daemon_threads = True
    server.requests, server.answer, server.stop, server.during = [], answer, threading.Event(), during
    threading.Thread(target=server.serve_forever, args=(0.02,)).start()
    try:
        yield server, f"http://127.0.0.1:{server.server_port}"
    finally:
        server.stop.set()
        server.shutdown()
        server.server_close()


def record(url, *options, file_limit=None):
    """Run the command. It gives the exit status, the output and the errors. file_limit is the maximum size of a file."""
    command = [sys.executable, "-I", ROOT / "infra/record-visit.py", url, *options]
    limit = file_limit and (lambda: resource.setrlimit(resource.RLIMIT_FSIZE, (file_limit, file_limit)))
    try:
        done = subprocess.run(command, capture_output=True, text=True, timeout=15, preexec_fn=limit)
    except subprocess.TimeoutExpired:
        return None, "", "the command did not end in 15 seconds"
    return done.returncode, done.stdout, done.stderr


def visit(name, answer, want, path="/en", saved=None):
    """One visit. want has the exit status and the values of the record. saved is the HTML of the file, or None for no file."""
    with serve(answer) as (server, root), tempfile.TemporaryDirectory() as folder:
        url = root + path
        before, start = datetime.now(UTC), time.monotonic()
        code, output, errors = record(url, "--save", f"{folder}/page.html", "--timeout", "2")
        total = time.monotonic() - start
        file = Path(folder, "page.html")
        html = file.read_bytes() if file.exists() else None
    got = json.loads(output) if output.count("\n") == 1 else {}
    detail = f"exit {code}, {output}{errors}"
    values = {"exit": code, **{key: got.get(key) for key in want if key not in ("exit", "failure")}}
    cause = got.get("failure") or ""
    same = values == {key: value for key, value in want.items() if key != "failure"} and got.get("file_error") is None
    check(f"{name}: the result", same and bool(cause) == bool(want["failure"]) and want["failure"] in cause, detail)
    at = datetime.fromisoformat(got["time"]) if got else before
    limits = -0.001 <= (at - before).total_seconds() <= total and 0 < got.get("seconds", 0) <= total
    check(f"{name}: the UTC time, the address and the duration", limits and at.tzinfo == UTC and got.get("url") == url, detail)
    check(f"{name}: the file", html == saved, html)
    check(f"{name}: one GET", server.requests == [f"GET {path}"], server.requests)
    return got


def shown(name, html, campaigns, shelters, load_errors=(), path="/en", wait=0):
    good = campaigns and shelters and not load_errors
    want = {"exit": 0 if good else 1, "status": 200, "campaigns": campaigns, "shelters": shelters}
    return visit(name, (200, html, 0, wait), want | {"load_errors": list(load_errors), "failure": ""}, path, html)


def failed(name, answer, status, failure, saved=None):
    want = {"exit": 1, "status": status, "campaigns": None, "shelters": None, "load_errors": None, "failure": failure}
    return visit(name, answer, want, saved=saved)


for language in ("en", "ms"):
    path = f"/{language}"
    # The error texts are in the script of each page, also of the good page.
    shown(f"a good page {path}", page(language), 3, 2, path=path)
    shown(f"a campaign error {path}", page(language, campaigns=None), 0, 2, ["Browse.loadError"], path)
    shown(f"a shelter error {path}", page(language, shelters=None), 3, 0, ["DiscoverMap.error"], path)
    both = ["Browse.loadError", "DiscoverMap.error"]
    shown(f"the two errors {path}", page(language, None, None), 0, 0, both, path)
    shown(f"only the link of Milo's story {path}", page(language, campaigns=0), 0, 2, path=path)
shown("no shelter and no error", page("en", shelters=0), 3, 0)
shown("hidden content", page("en", extra=HIDDEN), 3, 2)
shown("an error after hidden content", page("en", extra=AFTER), 3, 2, ["Browse.loadError"])
shown("links that are not campaign cards", page("en", extra=OTHER), 3, 2)
shown("a map error after a different element", page("en", extra=NESTED), 3, 2, ["DiscoverMap.error"])
shown("the error texts in the words of a shelter", page("en", extra=WORDS), 3, 2)
shown("an address with a query", page("en"), 3, 2, path="/en?visit=1")
slow = shown("an answer after 1 second", page("en"), 3, 2, wait=1)
check("an answer after 1 second: the duration has the wait", 1 <= slow["seconds"] < 2, slow)

# The body of each failed answer is a good page. Thus only the failure can give the null values.
failed("status 500", (500, page("en"), 0, 0), 500, "the status is 500", page("en"))
failed("a redirect", (307, page("en"), 0, 0), 307, "the status is 307", page("en"))
failed("a server that does not answer", "silent", None, "no complete answer before the time limit")
failed("an answer that never ends", "slow", 200, "no complete answer before the time limit")
failed("a closed connection", "closed", None, "RemoteDisconnected")
failed("an incomplete page", (200, page("en"), 9, 0), 200, "IncompleteRead")

# A wrong command sends no request and prints no record.
with serve((200, page("en"), 0, 0)) as (server, root), tempfile.TemporaryDirectory() as folder:
    url = f"{root}/en"
    old = Path(folder, "old.html")
    old.write_text("the first visit")
    for name, text, command in (
        ("a file that exists", "--save needs a new file", (url, "--save", str(old))),
        ("a folder that does not exist", "--save needs a new file", (url, "--save", f"{folder}/no/page.html")),
        ("an address with no scheme", "argument url", (url.removeprefix("http://"),)),
        ("an address with a space", "argument url", (f"{url}?a b",)),
        ("an address with a tab", "argument url", (f"{url}?a\tb",)),
        ("an address with a letter that is not ASCII", "argument url", (f"{url}?é",)),
        ("an address with an empty part in the name", "argument url", ("http://a..b/en",)),
        ("a time limit of 0", "argument --timeout", (url, "--timeout", "0")),
        ("a time limit that is too large", "argument --timeout", (url, "--timeout", str(2**31))),
    ):
        code, output, errors = record(*command)
        check(f"{name}: refused", code == 2 and not output and re.search(f"error: {text}", errors), output + errors)
    check("the old file did not change", old.read_text() == "the first visit")
    check("a wrong command sends no request", server.requests == [], server.requests)
    # The same address works, so the refusal is the cause that no request came.
    code, output, errors = record(url, "--timeout", str(2**31 - 1))
    check("the same address is correct without the mistakes", code == 0 and server.requests == ["GET /en"], output + errors)



def bad_file(name, missing, file_errors, change=None, file_limit=None, left=None):
    """The file of --save has a fault. change(file) runs during the visit. The record of the visit must stay.

    left is the text of the file after the visit, or None for no file.
    """
    with tempfile.TemporaryDirectory() as folder:
        file = Path(folder, "page.html")
        with serve((200, page("en"), missing, 0), lambda: change and change(file)) as (server, root):
            code, output, errors = record(f"{root}/en", "--save", str(file), file_limit=file_limit)
        got = json.loads(output) if output else {}
        values = [got.get(key) for key in ("status", "campaigns", "shelters", "load_errors")]
        kept = code == 1 and values == ([200, None, None, None] if missing else [200, 3, 2, []])
        kept = kept and bool(got["failure"]) == bool(missing)
        check(f"{name}: the record", kept and all(text in (got["file_error"] or "") for text in file_errors), output + errors)
        text = file.read_text() if file.exists() else None
        check(f"{name}: the file", text == left, text)
        check(f"{name}: one GET", server.requests == ["GET /en"], server.requests)


def replace(file):
    file.unlink()
    file.write_text("a different file")


def lock(file):
    """The command cannot remove a file from this folder. The user root can, thus do not run the test as root."""
    file.parent.chmod(0o500)


bad_file("a file that cannot be complete", 0, ["File too large"], file_limit=64)
bad_file("a partial file that cannot be removed", 0, ["File too large", "PermissionError"], lock, 64, page("en").decode()[:64])
# 9 bytes of the page are missing in the answer.
for name, missing in ("a complete page", 0), ("an incomplete page", 9):
    bad_file(f"{name}, and the file disappears", missing, ["FileNotFoundError"], Path.unlink)
    bad_file(f"{name}, and a different file replaces it", missing, ["a different file replaced"], replace, left="a different file")
bad_file("an incomplete page, and the file cannot be removed", 9, ["PermissionError"], lock, left="")

server = ThreadingHTTPServer(("127.0.0.1", PORT), Server)
server.server_close()
code, output, _ = record(f"http://127.0.0.1:{server.server_port}/en")
got = json.loads(output)
refused = code == 1 and got["status"] is None and got["campaigns"] is None and "ConnectionRefusedError" in got["failure"]
check("no server at the address is a failure", refused, output)
sys.exit(f"{len(failures)} checks failed" if failures else 0)

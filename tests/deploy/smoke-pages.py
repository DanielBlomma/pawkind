"""B-136: infra/smoke-check.sh fails when one main page is broken, and names the address and the missing part.

k2-smoke.sh runs this test. A small proxy stands before the running web app. The first part of the path is the number
of the case. The proxy breaks one page of the case and gives all other requests to the web app or the API. It accepts only GET.
  python3 -I tests/deploy/smoke-pages.py WEB_URL API_URL WEB_WITHOUT_API_URL PROXY_PORT [SMOKE_SCRIPT]
WEB_WITHOUT_API_URL is a web app that cannot reach the API: its pages show their real load errors.
"""

import os
import re
import shutil
import subprocess
import sys
import tempfile
import threading
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

WEB, API, WEB_WITHOUT_API, PORT = sys.argv[1:5]
SCRIPT = sys.argv[5] if len(sys.argv) > 5 else "infra/smoke-check.sh"
HTML = "text/html; charset=utf-8"

CAMPAIGN = "/en/campaigns/[^/]+"
# The path of each page and its parts, as patterns. A page that does not work never has the first part.
PAGES = {
    "/ms": ['class="browse-link"', ">PawKind ialah demo. Semua bayaran ialah simulasi"],
    CAMPAIGN: ['href="/en/campaigns/[^/"]+/donate"'],
    f"{CAMPAIGN}/donate": ['name="amount"', 'href="/en/campaigns/[^/"]+"'],
    "/en/shelters/demo": ['class="shelter-donations"'],
    "/en/moderation/demo": ['moderation-item"'],
    "/en/sponsors": ['sponsor-list"'],
}
# The moderator demo and the donation page of a demo campaign also work without the API.
NEED_API = ["/ms", CAMPAIGN, "/en/shelters/demo", "/en/sponsors"]


def fetch(url):
    """The status, the content type and the body of a page."""
    try:
        answer = urllib.request.urlopen(url, timeout=30)
    except urllib.error.HTTPError as error:
        answer = error
    with answer:
        return answer.status, answer.headers.get("Content-Type", ""), answer.read()


# Each fault gives the answer for the path of the broken page: the status, the content type and the body. A fourth
# value cuts the answer short: the connection closes before the end.
def server_error(_):
    return 500, HTML, b"Internal Server Error"


def redirect(_):
    return 302, HTML, b""


def empty_page(_):
    return 200, HTML, b""


def error_page(_):
    return 200, HTML, fetch(f"{WEB}/en/no-such-page")[2]


def load_error(path):
    return fetch(WEB_WITHOUT_API + path)


def works(path):
    return fetch((API if path == "/health" else WEB) + path)


def created(path):
    return 201, *works(path)[1:]


def only_a_comment(path):
    """A page that shows an error. The page that works is there only in a comment, thus a visitor does not see it."""
    status, kind, body = works(path)
    hidden = re.sub(r"<!--|-->", "", body.decode())
    return status, kind, f"<!DOCTYPE html><html><body><h1>Something went wrong</h1><!-- {hidden} --></body></html>".encode()


def cut_short(path):
    return *works(path), "cut"


def plain_text(path):
    return 200, "text/plain; charset=utf-8", works(path)[2]


def other_html_type(path):
    return 200, "Text/HTML\t; charset=utf-8", works(path)[2]


def unavailable(_):
    return 503, HTML, b"Service Unavailable"


def first(one, then):
    """The fault "one" for the first request of a page, and "then" for each request after it."""
    asked = set()

    def one_then(path):
        fault = then if path in asked else one
        asked.add(path)
        return fault(path)

    return one_then


def without(part):
    def page_without_part(path):
        status, kind, body = works(path)
        return status, kind, re.sub(part, "", body.decode()).encode()

    return page_without_part


def cases_of(page, parts):
    """The cases of one page: the name, the page, the fault and the pattern of the message after the address."""
    missing = f" does not contain {parts[0]}"
    yield f"{page}: status 500", page, server_error, r" did not give a complete page with 200 \(the last status is 500\)"
    yield f"{page}: cut short", page, cut_short, " did not give a complete page "
    yield f"{page}: cut short, then the error page", page, first(cut_short, error_page), missing
    yield f"{page}: plain text", page, plain_text, " gave the content type 'text/plain' "
    yield f"{page}: a redirect to the page that works", page, redirect, " gave 302 "
    yield f"{page}: empty, with 200", page, empty_page, missing
    yield f"{page}: the error page, with 200", page, error_page, missing
    yield f"{page}: its parts only in a comment", page, only_a_comment, missing
    if page in NEED_API:
        yield f"{page}: its load error, with 200", page, load_error, missing
    for part in parts:
        yield f"{page}: without {part}", page, without(part), f" does not contain {part}"


# The script must pass a case without a pattern of the message.
CASES = [
    ("no broken page", None, None, None),
    ("each page gives 503 one time, then works", "|".join(PAGES), first(unavailable, works), None),
    ("each page is cut short one time, then works", "|".join(PAGES), first(cut_short, works), None),
    ("each page has its HTML type in capital letters and with a tab", "|".join(PAGES), other_html_type, None),
    (
        "/en: cut short, then no campaign card",
        "/en",
        first(cut_short, without('class="browse-link"')),
        " has no campaign card with a link",
    ),
]
# Each address must give 200. A different status of success is also a fault.
for an_address in ("/health", "/en", *PAGES):
    CASES.append((f"{an_address}: status 201", an_address, created, " .*200"))
CASES.append(("/en: its parts only in a comment", "/en", only_a_comment, " (does not contain|has no|links no) "))
for a_page, its_parts in PAGES.items():
    CASES += cases_of(a_page, its_parts)


# Each request that does not only read: a different method than GET, or a request with a body.
writes = []


class Proxy(BaseHTTPRequestHandler):
    def parse_request(self):
        good = super().parse_request()
        if good and (self.command != "GET" or self.headers.get("Content-Length") or self.headers.get("Transfer-Encoding")):
            writes.append(self.requestline)
        return good

    def do_GET(self):
        number, path = re.fullmatch(r"/(\d+)(/.*)", self.path).groups()
        _, page, fault, _ = CASES[int(number)]
        broken = page and re.fullmatch(page, path)
        status, kind, body, *cut = fault(path) if broken else works(path)
        self.send_response(status)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(body) + len(cut)))
        if status == 302:
            self.send_header("Location", WEB + path)
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *_):
        pass


# Each curl call of the script goes to a log. Only these options are permitted, because they only read. The number is the
# number of values of the option.
READ_OPTIONS = {"--silent": 0, "--show-error": 0, "--fail": 0, "--location": 0, "--retry-all-errors": 0, "--output": 1}
READ_OPTIONS |= {"--write-out": 1, "--retry": 1, "--retry-delay": 1, "--max-time": 1}
BIN = tempfile.TemporaryDirectory()
(CURL := Path(BIN.name, "curl")).write_text(f"""#!/bin/sh
printf '%s\\037' "$@" >> "$CURL_LOG"
echo >> "$CURL_LOG"
exec {shutil.which("curl")} "$@"
""")
CURL.chmod(0o755)


def not_a_read(call, web):
    """The parts of a curl call that are not a permitted option or an address of the test proxy."""
    args, wrong = call.split("\037")[:-1], []
    while args:
        arg = args.pop(0)
        if arg in READ_OPTIONS:
            del args[: READ_OPTIONS[arg]]
        elif not arg.startswith(f"{web}/"):
            wrong.append(arg)
    return wrong


def run(number):
    name, page, _, want = CASES[number]
    web = f"http://127.0.0.1:{PORT}/{number}"
    log = Path(BIN.name, str(number))
    env = {**os.environ, "PATH": f"{BIN.name}:{os.environ['PATH']}", "CURL_LOG": str(log)}
    result = subprocess.run(["sh", SCRIPT, web, web], capture_output=True, text=True, env=env)
    calls = log.read_text().splitlines() if log.exists() else []
    writes.extend(f"curl {part}" for call in calls for part in not_a_read(call, web))
    if not calls:
        writes.append("no curl call in the log")
    failures = [line for line in result.stderr.splitlines() if line.startswith("Smoke check failed: ")]
    if want is None:
        good = result.returncode == 0 and not failures
    else:
        good = result.returncode != 0 and len(failures) == 1 and bool(re.search(web + page + want, failures[0]))
    print(f"{'ok  ' if good else 'FAIL'} {name}: exit {result.returncode} {' '.join(failures)}", flush=True)
    return good


server = ThreadingHTTPServer(("127.0.0.1", int(PORT)), Proxy)
threading.Thread(target=server.serve_forever, daemon=True).start()
# A case with status 500 or a page that is cut short takes 25 s, because the script tries again. Thus the cases run at the same time.
with ThreadPoolExecutor(16) as pool:
    results = list(pool.map(run, range(len(CASES))))
print(f"{sum(results)} of {len(results)} page cases are correct")
print("FAIL the smoke check sent requests that do not only read: " + "; ".join(writes[:3]) if writes else "ok   each request is GET with no body, and goes to the test proxy")
sys.exit(0 if all(results) and not writes else 1)

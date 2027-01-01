"""B-252: record one visit to Discover (/en or /ms) of a running PawKind. Run it from the repo root:

  python3 -I infra/record-visit.py https://WEB_ADDRESS/en --save visit-1.html

It sends exactly one GET. It follows no redirect, tries nothing again and changes no data. It prints one line of JSON:

  time         the UTC time of the request
  url          the address
  status       the HTTP status, or null when no answer came
  seconds      the time from the start of the request to the last byte or the failure
  campaigns    the number of campaign cards on the page
  shelters     the number of shelters in the list next to the map
  load_errors  the load errors that a visitor sees: Browse.loadError (campaigns), DiscoverMap.error (shelters)
  failure      why the request failed, or null. After a failure, the three values of the page are null, not 0.
  file_error   why --save could not keep the HTML, or null

--save keeps the HTML of each complete answer, also of a status 500. Without a complete answer, there is no file.
The exit status is 0 only when the page shows campaigns and shelters and no load error, and the file is correct. It is
1 for each other visit, and 2 when the command is wrong. A wrong command sends no request.
"""

import argparse
import http.client
import json
import re
import signal
import sys
import time
from datetime import UTC, datetime
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit

MESSAGES = Path(__file__).resolve().parents[1] / "apps/web/messages"
LOAD_ERRORS = (("Browse", "loadError"), ("DiscoverMap", "error"))
CAMPAIGN = re.compile(r"/(en|ms)/campaigns/[^/]+")
NOT_SHOWN = {"head", "script", "style", "template", "noscript"}
# These elements have no end tag and no content.
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"}


class Page(HTMLParser):
    """The parts of the page that a visitor sees. The scripts have the error texts also when the page shows no error."""

    def __init__(self, html):
        super().__init__()
        self.campaigns = self.shelters = 0
        # The text of each place that can show a load error (BrowsePage, StoryAmount and MapError in apps/web/components).
        self.messages = []
        self.place, self.in_map_error = None, False
        # The element that is not shown now, and how many elements with its name are open in it.
        self.hidden, self.depth = None, 0
        self.feed(html)
        self.close()

    def handle_starttag(self, tag, attrs):
        if self.hidden:
            self.depth += tag == self.hidden
            return
        attrs = dict(attrs)
        if tag in NOT_SHOWN or "hidden" in attrs:
            if tag not in VOID:
                self.hidden, self.depth = tag, 1
            return
        classes = (attrs.get("class") or "").split()
        # A campaign card, as in infra/smoke-check.sh. The link of Milo's story is there also when the API fails.
        card = tag == "a" and "browse-link" in classes
        self.campaigns += card and bool(CAMPAIGN.fullmatch(attrs.get("href") or ""))
        self.shelters += "map-row" in classes
        if "map-error" in classes:
            self.in_map_error = True
        if tag == "p":
            self.open_message(classes, attrs.get("role"))

    def open_message(self, classes, role):
        if "browse-count" in classes or "story-error" in classes:
            self.place = "Browse.loadError"
        elif self.in_map_error and role == "status":
            self.place = "DiscoverMap.error"
        else:
            return
        self.messages.append((self.place, ""))

    def handle_endtag(self, tag):
        if tag == self.hidden:
            self.depth -= 1
            if not self.depth:
                self.hidden = None
        elif self.hidden:
            return
        elif tag == "p":
            self.place = None
        elif tag == "div":
            # The map error has no other div in it.
            self.in_map_error = False

    def handle_data(self, data):
        if self.place and not self.hidden:
            place, text = self.messages[-1]
            self.messages[-1] = (place, text + data)


def error_texts():
    """Each load error with its text in English and in Malay."""
    languages = [json.loads((MESSAGES / f"{language}.json").read_text("utf-8")) for language in ("en", "ms")]
    return {f"{part}.{key}": [words[part][key] for words in languages] for part, key in LOAD_ERRORS}


def out_of_time(*_):
    raise TimeoutError("no complete answer before the time limit")


def get(url, limit):
    """Send one GET. It gives the status or None, the body or None, and the cause of a failure or None."""
    connect = http.client.HTTPSConnection if url.scheme == "https" else http.client.HTTPConnection
    connection = connect(url.hostname, url.port)
    status = None
    # One limit for all of the visit. The timeout of a socket starts again with each part of the answer.
    signal.signal(signal.SIGALRM, out_of_time)
    signal.alarm(limit)
    try:
        connection.request("GET", (url.path or "/") + (f"?{url.query}" if url.query else ""))
        response = connection.getresponse()
        status = response.status
        body = response.read()
    except (OSError, http.client.HTTPException) as error:
        return status, None, f"{type(error).__name__}: {error}"
    finally:
        signal.alarm(0)
        connection.close()
    return status, body, None if status == 200 else f"the status is {status}, not 200"


def address(text):
    # urlsplit removes some control characters. Thus they, a space and a letter that is not ASCII are refused first.
    if not re.fullmatch("[!-~]+", text):
        raise ValueError
    url = urlsplit(text)
    if url.scheme not in ("http", "https") or not url.hostname or url.port == 0:
        raise ValueError
    url.hostname.encode("idna")
    return url


def time_limit(text):
    # The largest number that signal.alarm accepts.
    if not 1 <= int(text) <= 2**31 - 1:
        raise ValueError
    return int(text)


def keep(file, path, body):
    """Write the page to the new file. It gives the cause of an error, or None. It leaves no empty or partial file."""
    try:
        with file:
            file.write(body or b"")
    except OSError as error:
        path.unlink()
        return f"{type(error).__name__}: {error}"
    if body is None:
        path.unlink()
    return None


def main():
    parser = argparse.ArgumentParser(description="Record one visit to Discover with one GET.")
    parser.add_argument("url", type=address, help="the address of the page")
    parser.add_argument("--save", type=Path, metavar="FILE", help="a new file for the HTML")
    parser.add_argument("--timeout", type=time_limit, default=120, metavar="SECONDS", help="the time limit (default 120)")
    options = parser.parse_args()
    # Read and make the files before the request. Thus a wrong file does not waste the first visit after a pause.
    errors = error_texts()
    file = None
    if options.save:
        try:
            # A later visit cannot replace the proof of an earlier visit.
            file = options.save.open("xb")
        except OSError as error:
            parser.error(f"--save needs a new file: {error}")

    now, start = datetime.now(UTC), time.monotonic()
    status, body, failure = get(options.url, options.timeout)
    seconds = round(time.monotonic() - start, 3)
    file_error = keep(file, options.save, body) if file else None
    visit = {"time": now.isoformat(timespec="milliseconds"), "url": options.url.geturl(), "status": status}
    visit |= {"seconds": seconds, "campaigns": None, "shelters": None, "load_errors": None, "failure": failure}
    visit["file_error"] = file_error
    if not failure:
        page = Page(body.decode("utf-8", "replace"))
        shown = [key for key, texts in errors.items() if any((key, text) in page.messages for text in texts)]
        visit |= {"campaigns": page.campaigns, "shelters": page.shelters, "load_errors": shown}
    print(json.dumps(visit))
    return 0 if visit["campaigns"] and visit["shelters"] and not visit["load_errors"] and not file_error else 1


if __name__ == "__main__":
    sys.exit(main())

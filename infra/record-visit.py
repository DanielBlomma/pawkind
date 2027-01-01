"""B-252: record one visit to Discover (/en or /ms) of a running PawKind. Run it from any folder:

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

--save keeps the HTML of each complete answer, also of a status 500. The exit status is 0 only when the page shows campaigns and shelters and no load error. It is 1 for each other visit,
and 2 when the command is wrong. A wrong command sends no request.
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


class Page(HTMLParser):
    """The parts of the page that a visitor sees. The scripts have the error texts also when the page shows no error."""

    def __init__(self, html):
        super().__init__()
        self.campaigns = self.shelters = 0
        self.text = ""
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
            self.hidden, self.depth = tag, 1
            return
        classes = (attrs.get("class") or "").split()
        # A campaign card, as in infra/smoke-check.sh. The link of Milo's story is there also when the API fails.
        self.campaigns += "browse-link" in classes and bool(CAMPAIGN.fullmatch(attrs.get("href") or ""))
        self.shelters += "map-row" in classes

    def handle_endtag(self, tag):
        if tag == self.hidden:
            self.depth -= 1
            if not self.depth:
                self.hidden = None

    def handle_data(self, data):
        if not self.hidden:
            self.text += data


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
    url = urlsplit(text)
    if url.scheme not in ("http", "https") or not url.hostname or url.port == 0 or not text.isascii():
        raise ValueError
    return url


def time_limit(text):
    if int(text) < 1:
        raise ValueError
    return int(text)


def main():
    parser = argparse.ArgumentParser(description="Record one visit to Discover with one GET.")
    parser.add_argument("url", type=address, help="the address of the page")
    parser.add_argument("--save", type=Path, metavar="FILE", help="a new file for the HTML")
    parser.add_argument("--timeout", type=time_limit, default=120, metavar="SECONDS", help="the time limit (default 120)")
    options = parser.parse_args()
    # Read and make the files before the request. Thus a wrong file does not waste the first visit after a pause.
    errors = error_texts()
    if options.save:
        try:
            # A later visit cannot replace the proof of an earlier visit.
            options.save.touch(exist_ok=False)
        except OSError as error:
            parser.error(f"--save needs a new file: {error}")

    now, start = datetime.now(UTC), time.monotonic()
    status, body, failure = get(options.url, options.timeout)
    seconds = round(time.monotonic() - start, 3)
    if options.save:
        # Without a complete answer there is no page, thus there is no file.
        options.save.unlink() if body is None else options.save.write_bytes(body)
    visit = {"time": now.isoformat(timespec="milliseconds"), "url": options.url.geturl(), "status": status}
    visit |= {"seconds": seconds, "campaigns": None, "shelters": None, "load_errors": None, "failure": failure}
    if not failure:
        page = Page(body.decode("utf-8", "replace"))
        shown = [key for key, texts in errors.items() if any(text in page.text for text in texts)]
        visit |= {"campaigns": page.campaigns, "shelters": page.shelters, "load_errors": shown}
    print(json.dumps(visit))
    return 0 if visit["campaigns"] and visit["shelters"] and not visit["load_errors"] else 1


if __name__ == "__main__":
    sys.exit(main())

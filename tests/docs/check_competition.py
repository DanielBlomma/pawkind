#!/usr/bin/env python3
"""Checks docs/competition.md, the record of the official Kaggle competition facts (B-3).

The script fails (exit 1) when the file is missing, when a required fact is missing, when a fact row
has an empty value, no source link or a wrong status, when a confirmed fact has a link that is not an
official Kaggle page, when a provisional fact is not in the list "Daniel must confirm", or when a
Swedish time is not the UTC time converted to Europe/Stockholm.

Run from the repository root: python3 tests/docs/check_competition.py [path]
It uses no network. The values themselves are compared with the Kaggle pages by a person.
"""

from __future__ import annotations

import re
import sys
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

STATUSES = {"confirmed", "provisional"}
OFFICIAL_LINK = re.compile(
    r"^https://www\.kaggle\.com/competitions/"
    r"(petfinder-ai-fur-good|petfinder-pawpularity-score)/(overview|rules|data)$"
)
LINK = re.compile(r"\[[^\]]+\]\(([^)\s]*)\)")

# Facts from plan sections 1 and 11 and from the task. Each regex must match one fact row
# (lower case). The fact row also needs a value, a source link and a status.
REQUIRED = {
    "final submission deadline in UTC": r"deadline.*\d{1,2}:\d{2} utc",
    "final submission deadline in Swedish time": r"swedish time.*\d{1,2}:\d{2} (cet|cest)",
    "entry deadline": r"entry deadline",
    "total prizes": r"total prizes \| usd [\d,]+",
    "maximum team size": r"team size \| \d+",
    "eligibility": r"^\| eligibility \|",
    "weight Data Science & Modeling": r"data science & modeling \| \d+%",
    "weight Impact & Viability": r"impact & viability \| \d+%",
    "weight Functionality & User Experience": r"functionality & user experience \| \d+%",
    "weight Operating Cost & Margin": r"operating cost & margin \| \d+%",
    "weight Writeup & Demo Video": r"writeup & demo video \| \d+%",
    "write-up word limit": r"write-?up.*[\d,]+ words",
    "cover image and product screenshots": r"cover image.*screenshots",
    "video length on YouTube": r"\d+ minutes.*youtube",
    "public notebook that runs end to end": r"public.*notebook.*end to end",
    "live demo through judging": r"live demo.*judging",
    "public GitHub repository": r"public (github )?repository",
    "setup and architecture documents": r"setup and architecture",
    "allowed licenses": r"osi.*license",
    "payment simulation": r"simulated",
    "funding flow": r"funding flow|how money gets to",
    "model validation": r"model .*validat|validat.* model",
    "cost for each 1,000 active users": r"1,000 (active )?users",
    "data provenance": r"provenance",
    "disclosure rules": r"disclosure",
    "final submission status and release version": r"release version",
    "allowed datasets": r"starter datasets",
    "external data": r"\| external data \|",
    "external models": r"external models",
    "no scraping of the live PetFinder.my site": r"scrap",
    "notebook limits": r"runtime",
    "notebook publication": r"automatic publication",
    "license of the Pawpularity data": r"license of the data \|",
    "allowed use of the Pawpularity data": r"\| allowed use \|",
    # Fur Good rule C.6.b: each participant licenses the submission and the source code, not only the winners.
    "participant license (rule C.6.b)": (
        r"\| each participant licenses (the|its|their) submission and (the )?source code[^|]*osi[^|]*\|.*c\.6\.b"
    ),
}

# Each provisional fact (the start of its fact name, lower case) and the title of its item in "Daniel must confirm".
# A new provisional fact fails until it is added here and to the list.
DANIEL_ITEMS = {
    "anticipated winners announcement": "end of judging",
    "entry deadline and team merger deadline": "entry deadline and team merger deadline",
    "how long the live demo stays online": "end of judging",
    "runtime, accelerator and internet limits": "notebook limits",
    "files in the starter folders": "files in the starter data folders",
    "pawpularity photos in the public live demo": "pawpularity photos in the public live demo",
    "a model trained on the pawpularity data": "a model trained on the pawpularity data",
}

DATE = r"(\d{1,2} [A-Z][a-z]+ \d{4} \d{2}:\d{2})"
UTC_SWEDISH_PAIR = re.compile(DATE + r" UTC \(" + DATE + r" (CET|CEST)\)")


def cells(line: str) -> list[str]:
    return [c.strip() for c in line.strip().strip("|").split("|")]


def stockholm(utc_text: str) -> tuple[str, str]:
    utc = datetime.strptime(utc_text, "%d %B %Y %H:%M").replace(tzinfo=ZoneInfo("UTC"))
    local = utc.astimezone(ZoneInfo("Europe/Stockholm"))
    return f"{local.day} {local:%B %Y %H:%M}", local.tzname() or ""


def check(text: str) -> list[str]:
    errors: list[str] = []
    lines = text.splitlines()

    # The fact rows: the rows of each table whose last column is "Status".
    rows: list[tuple[int, str, list[str]]] = []  # (line number, line, cells)
    in_fact_table = False
    for number, line in enumerate(lines, start=1):
        if not line.startswith("|"):
            in_fact_table = False
            continue
        row = cells(line)
        if row[-1] == "Status":
            in_fact_table = True
            continue
        if in_fact_table and not set(line) <= set("|-: "):
            rows.append((number, line, row))

    if not rows:
        errors.append("no fact table with a Status column")

    for number, _, row in rows:
        where = f"line {number} ({row[0]!r})"
        if len(row) != 4:
            errors.append(f"{where}: {len(row)} columns, expected 4 (fact, value, source, status)")
            continue
        fact, value, source, status = row
        if not fact or not value:
            errors.append(f"{where}: the fact or the value is empty")
        if status not in STATUSES:
            errors.append(f"{where}: status {status!r} is not confirmed or provisional")
        links = LINK.findall(source)
        if not links:
            errors.append(f"{where}: the source has no link")
        if status == "confirmed":
            for link in links:
                if not OFFICIAL_LINK.match(link):
                    errors.append(f"{where}: confirmed fact with a link that is not an official Kaggle page: {link}")

    lower_rows = [line.lower() for _, line, _ in rows]
    for name, pattern in REQUIRED.items():
        if not any(re.search(pattern, row) for row in lower_rows):
            errors.append(f"required fact missing: {name}")

    # "Daniel must confirm": each provisional fact has its item in the list.
    match = re.search(r"^## Daniel must confirm\n(.*?)(?=^## |\Z)", text, re.M | re.S)
    if not match:
        errors.append('the list "Daniel must confirm" is missing')
    else:
        titles = [t.strip().rstrip(".").lower() for t in re.findall(r"^\d+\. \*\*(.+?)\*\*", match.group(1), re.M)]
        for number, _, row in rows:
            if row[-1] != "provisional":
                continue
            item = next((v for k, v in DANIEL_ITEMS.items() if row[0].lower().startswith(k)), None)
            if item is None:
                errors.append(f"line {number} ({row[0]!r}): provisional fact that this script does not know; add it to DANIEL_ITEMS")
            elif item not in titles:
                errors.append(f'line {number} ({row[0]!r}): provisional fact without the item "{item}" in "Daniel must confirm"')
        if not titles:
            errors.append('the list "Daniel must confirm" has no items')

    # Swedish time: calculated again from the UTC time.
    for number, line in enumerate(lines, start=1):
        for utc_text, swedish_text, zone in UTC_SWEDISH_PAIR.findall(line):
            if (swedish_text, zone) != stockholm(utc_text):
                errors.append(f"line {number}: {utc_text} UTC is {stockholm(utc_text)}, not {swedish_text} {zone}")
    deadline = next((r for _, _, r in rows if r[0].lower().startswith("final submission deadline (utc)")), None)
    swedish = next((r for _, _, r in rows if r[0].lower().startswith("final submission deadline (swedish")), None)
    if deadline and swedish:
        utc_found = re.search(DATE + " UTC", deadline[1])
        swedish_found = re.search(DATE + r" (CET|CEST)", swedish[1])
        if not utc_found or not swedish_found:
            errors.append("the deadline rows have no time in the form '28 February 2027 23:59 UTC' and '... CET'")
        elif (swedish_found.group(1), swedish_found.group(2)) != stockholm(utc_found.group(1)):
            errors.append(f"Swedish deadline {swedish_found.group(0)} is not {stockholm(utc_found.group(1))}")
    else:
        errors.append("the rows 'Final submission deadline (UTC)' and 'Final submission deadline (Swedish time)' are missing")

    # The Swedish time is a calculation: the status definition must allow it as confirmed.
    definition = re.search(r"^- \*\*Status `confirmed`:\*\*(.*?)(?=^- \*\*|^$)", text, re.M | re.S)
    if not definition or not re.search(r"convert|calculat", definition.group(1), re.I):
        errors.append("the definition of status confirmed does not allow a value converted from a confirmed UTC time")

    return errors


def main() -> int:
    path = Path(sys.argv[1] if len(sys.argv) > 1 else "docs/competition.md")
    if not path.is_file():
        print(f"FAIL: {path} does not exist")
        return 1
    errors = check(path.read_text(encoding="utf-8"))
    for error in errors:
        print(f"FAIL: {error}")
    if errors:
        return 1
    print(f"ok: {path}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

#!/usr/bin/env python3
"""Checks docs/submission-checklist.md, the status of each part of the Kaggle submission (B-137).

The script fails (exit 1) when the file is missing or in these cases:
- An item of plan section 11 has no row, or an item has more than one row.
- A row does not have five filled cells: item, status, official rule, proof and next step.
- A status is not done, not done or Daniel confirms.
- A row has no link to an official Fur Good page in the cell of the official rule.
- A done row has no link to its proof. An official Kaggle page is a rule, not a proof.
- A link is empty, a web link has no host, or a link to a file has no file in the repo or no such heading.

A table, a link or a heading in code or in a comment does not count, because a reader does not see it as one.

Run from the repository root: python3 tests/docs/check_submission.py [path]
It uses no network. A person opens the web links and compares each status with its proof.
"""

from __future__ import annotations

import re
import sys
from pathlib import Path
from urllib.parse import urlsplit

HEADER = ["Item", "Status", "Official rule", "Proof", "Next step"]
STATUSES = {"done", "not done", "Daniel confirms"}
OFFICIAL_LINK = re.compile(r"^https://www\.kaggle\.com/competitions/petfinder-ai-fur-good/(overview|rules|data)$")
LINK = re.compile(r"\[[^\]]+\]\(([^)\s]*)\)")

# Each line of the checklist in plan section 11, word for word, and the items in it. Each item has its own row.
PLAN_SECTION_11 = {
    "One Kaggle write-up (reported maximum 1,500 words)": ["Kaggle write-up"],
    "Cover image and product screenshots": ["Cover image", "Product screenshots"],
    "Demo video (reported maximum 3 minutes, hosted on YouTube)": ["Demo video"],
    "Public Kaggle notebook, runs end to end, metrics/baselines/error analysis": [
        "Public Kaggle notebook",
        "Notebook runs end to end",
        "Notebook metrics",
        "Notebook baselines",
        "Notebook error analysis",
    ],
    "Working judge-accessible live demo kept available during required judging period": [
        "Working live demo for the judges",
        "Live demo available during judging",
    ],
    "Public GitHub repository for non-notebook code, setup/architecture documentation and allowed licenses": [
        "Public GitHub repository",
        "Setup documentation",
        "Architecture documentation",
        "Allowed licenses",
    ],
    "Explicit payment simulation, funding flow, model validation and costs per 1,000 active users": [
        "Payment simulation",
        "Funding flow",
        "Model validation",
        "Cost for each 1,000 active users",
    ],
    "Dataset and asset provenance, compliance with no-scraping restrictions and any licensing/disclosure rules": [
        "Dataset provenance",
        "Asset provenance",
        "No scraping",
        "Licensing rules",
        "Disclosure rules",
    ],
    "Final submission status confirmed and release version recorded": ["Final submission status", "Release version"],
}


def visible_lines(text: str) -> list[str]:
    """The lines of a Markdown text. The lines of a code block or a comment are empty, so the line numbers stay."""
    text = re.sub(r"<!--.*?(-->|\Z)", lambda match: "\n" * match.group().count("\n"), text, flags=re.S)
    lines = []
    fence = ""
    for line in text.splitlines():
        mark = re.match(r" {0,3}(`{3,}|~{3,})", line)
        if fence:
            if line.strip().startswith(fence) and not line.strip().strip(fence[0]):
                fence = ""
            lines.append("")
        elif mark:
            fence = mark.group(1)
            lines.append("")
        else:
            lines.append(line)
    return lines


def links(text: str) -> list[str]:
    """The destination of each link that is not in inline code."""
    return LINK.findall(re.sub(r"(`+).*?\1", "code", text))


def is_official(link: str) -> bool:
    """True for an official Fur Good page, also with a query or a fragment."""
    return bool(OFFICIAL_LINK.match(re.split(r"[?#]", link)[0].rstrip("/")))


def cells(line: str) -> list[str]:
    return [c.strip() for c in line.strip().removeprefix("|").removesuffix("|").split("|")]


def is_separator(line: str) -> bool:
    row = cells(line)
    return len(row) == len(HEADER) and all(re.fullmatch(r":?-+:?", cell) for cell in row)


def item_rows(lines: list[str]) -> list[tuple[int, list[str]]]:
    """The line number and the cells of each row in the tables with the header and the separator of the checklist."""
    rows = []
    in_table = False
    for index, line in enumerate(lines):
        if not line.startswith("|"):
            in_table = False
        elif cells(line) == HEADER:
            in_table = is_separator("".join(lines[index + 1 : index + 2]))
        elif in_table and not is_separator(line):
            rows.append((index + 1, cells(line)))
    return rows


def check_row(row: list[str]) -> list[str]:
    if len(row) != len(HEADER):
        return [f"{len(row)} cells, expected {len(HEADER)}"]
    errors = [f"the cell {name!r} is empty" for name, cell in zip(HEADER, row, strict=True) if not cell]
    _, status, rule, proof, _ = row
    if status not in STATUSES:
        errors.append(f"status {status!r} is not one of {sorted(STATUSES)}")
    if not any(is_official(link) for link in links(rule)):
        errors.append("no link to the official rule")
    if status == "done" and all(is_official(link) for link in links(proof)):
        errors.append("done, but no link to the proof")
    return errors


def anchors(path: Path) -> set[str]:
    """The anchors that GitHub makes from the headings of a Markdown file."""
    text = "\n".join(visible_lines(path.read_text(encoding="utf-8")))
    headings = re.findall(r"^#+ (.+?)\s*$", text, re.M)
    return {re.sub(r"[^\w\- ]", "", heading.lower()).replace(" ", "-") for heading in headings}


def check_link(document: Path, link: str) -> str | None:
    """The error of a link, or None. The document is in a folder in the root of the repo."""
    if link.startswith("https://"):
        return None if urlsplit(link).hostname else f"the link {link!r} has no host"
    if not link:
        return "a link is empty"
    name, _, anchor = link.partition("#")
    document = document.resolve()
    target = (document.parent / name).resolve() if name else document
    if not target.is_file() or not target.is_relative_to(document.parent.parent):
        return f"the link {link!r} has no file in the repo"
    if anchor and anchor not in anchors(target):
        return f"the link {link!r} has no heading"
    return None


def check(document: Path) -> list[str]:
    lines = visible_lines(document.read_text(encoding="utf-8"))
    rows = item_rows(lines)
    names = [row[0] for _, row in rows]
    errors = []
    for source, items in PLAN_SECTION_11.items():
        errors += [f"item {item!r} is missing (plan section 11: {source!r})" for item in items if item not in names]
    errors += [f"item {name!r} has {names.count(name)} rows" for name in sorted(set(names)) if names.count(name) > 1]
    for number, row in rows:
        errors += [f"line {number} ({row[0]!r}): {error}" for error in check_row(row)]
    for number, line in enumerate(lines, start=1):
        broken = [check_link(document, link) for link in links(line)]
        errors += [f"line {number}: {error}" for error in broken if error]
    return errors


def main() -> int:
    path = Path(sys.argv[1] if len(sys.argv) > 1 else "docs/submission-checklist.md")
    if not path.is_file():
        print(f"FAIL: {path} does not exist")
        return 1
    errors = check(path)
    for error in errors:
        print(f"FAIL: {error}")
    if errors:
        return 1
    print(f"ok: {path}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

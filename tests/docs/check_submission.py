"""Checks docs/submission-checklist.md, the status of each part of the Kaggle submission (B-137).

The script fails (exit 1) when the file is missing or in these cases:
- An item of plan section 11 has no row, or an item has more than one row.
- One of the five cells of a row is empty: item, status, official rule, proof and next step.
- A status is not done, not done or Daniel confirms.
- A row has no link to an official Fur Good page in the cell of the official rule.
- A done row has no link to its proof. An official Kaggle page and the checklist itself are not a proof.
- A link is not a valid https address or a file in the repo, or its heading does not exist.

Run from the repository root: uv run --locked --project ml python tests/docs/check_submission.py [path]
The Markdown parser of the ML environment reads the document, so only the tables and links that a reader sees count.
The check uses no network. A person opens the web links and compares each status with its proof.
"""

from __future__ import annotations

import re
import sys
from itertools import pairwise
from pathlib import Path
from urllib.parse import SplitResult, unquote, urlsplit

from markdown_it import MarkdownIt
from markdown_it.token import Token

HEADER = ["Item", "Status", "Official rule", "Proof", "Next step"]
STATUSES = {"done", "not done", "Daniel confirms"}
OFFICIAL_PATHS = {f"/competitions/petfinder-ai-fur-good/{page}" for page in ("overview", "rules", "data")}
OFFICIAL_PAGES = {f"https://www.kaggle.com{path}" for path in OFFICIAL_PATHS}
HOST = re.compile(r"[a-z0-9-]+(\.[a-z0-9-]+)+")
MARKDOWN = MarkdownIt("commonmark").enable("table")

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


def parse(path: Path) -> list[Token]:
    return MARKDOWN.parse(path.read_text(encoding="utf-8", errors="replace"))


def visible_text(parts: list[Token] | None) -> str:
    return "".join(part.content for part in parts or [] if part.type in ("text", "code_inline")).strip()


def links(tokens: list[Token]) -> list[str]:
    """The address of each link that has a visible text."""
    found = []
    for parts in [token.children or [] for token in tokens]:
        starts = [index for index, part in enumerate(parts) if part.type == "link_open"]
        ends = [index for index, part in enumerate(parts) if part.type == "link_close"]
        pairs = zip(starts, ends, strict=True)
        found += [str(parts[start].attrs["href"]) for start, end in pairs if visible_text(parts[start:end])]
    return found


def item_rows(tokens: list[Token]) -> list[list[Token]]:
    """The cells of each row in the tables with the header of the checklist."""
    tables: list[list[list[Token]]] = []
    in_table = False
    for token in tokens:
        if token.type in ("table_open", "table_close"):
            in_table = token.type == "table_open"
            tables += [[]] if in_table else []
        elif token.type == "tr_open":
            tables[-1].append([])
        elif in_table and token.type == "inline":
            tables[-1][-1].append(token)
    return [
        row for header, *rows in tables if [visible_text(cell.children) for cell in header] == HEADER for row in rows
    ]


def split_address(link: str) -> SplitResult | None:
    """The parts of an address, or None when the address or its port is not valid."""
    try:
        address = urlsplit(link)
        return address if address.port is None or address.port else None
    except ValueError:
        return None


def is_rule_page(link: str) -> bool:
    """True for an official Fur Good page, also when its address has a different form."""
    address = split_address(link)
    hosts = ("www.kaggle.com", "kaggle.com")
    return address is not None and address.hostname in hosts and address.path.rstrip("/") in OFFICIAL_PATHS


def repo_file(document: Path, path: str) -> Path | None:
    """The file of a relative path, or None. The document is in a folder in the root of the repo."""
    document = document.resolve()
    try:
        target = (document.parent / (path or document.name)).resolve()
        in_repo = target.is_file() and target.is_relative_to(document.parent.parent)
    except (OSError, ValueError):
        return None
    return target if in_repo and not path.startswith("/") else None


def is_proof(document: Path, link: str) -> bool:
    """False for an official page, and for a link to the checklist itself without a heading, for example #."""
    address = split_address(link)
    if address is None or address.netloc or address.fragment:
        return not is_rule_page(link)
    return repo_file(document, unquote(address.path)) != document.resolve()


def check_row(document: Path, row: list[Token]) -> list[str]:
    texts = [visible_text(cell.children) for cell in row]
    errors = [f"the cell {name!r} is empty" for name, text in zip(HEADER, texts, strict=True) if not text]
    status = texts[1]
    if status not in STATUSES:
        errors.append(f"status {status!r} is not one of {sorted(STATUSES)}")
    if OFFICIAL_PAGES.isdisjoint(links([row[2]])):
        errors.append("no link to the official rule")
    if status == "done" and not any(is_proof(document, link) for link in links([row[3]])):
        errors.append("done, but no link to the proof")
    return errors


def anchors(path: Path) -> set[str]:
    """The anchors that GitHub makes from the headings of a Markdown file."""
    headings = [visible_text(after.children) for token, after in pairwise(parse(path)) if token.type == "heading_open"]
    return {re.sub(r"[^\w\- ]", "", heading.lower()).replace(" ", "-") for heading in headings}


def check_link(document: Path, link: str) -> str | None:
    """The error of a link, or None."""
    address = split_address(link)
    if address and address.scheme == "https" and HOST.fullmatch(address.hostname or ""):
        return None
    if not link or address is None or address.scheme or address.netloc:
        return f"the link {link!r} is not a valid https address or a file"
    target = repo_file(document, unquote(address.path))
    if target is None:
        return f"the link {link!r} has no file in the repo"
    if address.fragment and (target.suffix != ".md" or unquote(address.fragment) not in anchors(target)):
        return f"the link {link!r} has no heading"
    return None


def check(document: Path) -> list[str]:
    tokens = parse(document)
    rows = item_rows(tokens)
    names = [visible_text(row[0].children) for row in rows]
    errors = []
    for source, items in PLAN_SECTION_11.items():
        errors += [f"item {item!r} is missing (plan section 11: {source!r})" for item in items if item not in names]
    errors += [f"item {name!r} has {names.count(name)} rows" for name in sorted(set(names)) if names.count(name) > 1]
    for name, row in zip(names, rows, strict=True):
        errors += [f"item {name!r}: {error}" for error in check_row(document, row)]
    errors += [error for link in links(tokens) if (error := check_link(document, link))]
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

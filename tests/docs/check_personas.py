#!/usr/bin/env python3
"""Checks docs/personas.md and docs/task-scripts.md, the personas, task scripts and data plan (B-4).

The script fails (exit 1) when a file is missing or a required part is missing or empty:
- K1: the four personas, each with a numbered P0 journey and the P1 items of plan section 2.
- K2: the task scripts for donor, shelter and sponsor, each with a start state, numbered steps and a
  success condition.
- K3: one scenario, with steps and a success condition, for each row of the accessibility table of
  plan section 3.
- K4: the data table of the consent and data plan, with a data item, a storage location and a retention
  time in each row, and a row for the settings that the prototype keeps in localStorage.
- K5: the rule that age, disability and nationality never decide what the user sees.
- No card number, and the donor and sponsor success conditions say "Simulated".

Run from the repository root: python3 tests/docs/check_personas.py [personas.md] [task-scripts.md]
It uses no network. A person compares the content with the plan.
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

# Plan section 2: each persona and the P1 items that wait (lower case).
PERSONAS = {
    "Donor": ["recurring sponsorship", "curated updates", "preference-based matching"],
    "Shelter or rescuer": ["voice capture", "multilingual draft review", "bulk campaigns"],
    "Company sponsor": ["recurring portfolios", "employee matching"],
    "Administrator": ["advanced moderation workflows"],
}

TASK_SCRIPTS = {"TS-1": "Donor", "TS-2": "Shelter", "TS-3": "Company sponsor"}
TASK_PARTS = ["Start state", "Expected steps", "Success condition"]

# Plan section 3, "Accessibility by Design": the rows of the table.
ACCESSIBILITY_ROWS = [
    "Low vision and color vision",
    "Text scaling and reflow",
    "Blind users",
    "Motor needs",
    "Cognitive needs / older users",
    "Younger users",
    "Hearing needs",
    "Sensory needs",
    "Language and script",
]

RULE = re.compile(r"age, disability and nationality never decide what the user sees", re.I)
# A card number: 13 to 19 digits, also with spaces or hyphens between the groups.
CARD = re.compile(r"(?<![\d])(?:\d[ -]?){12,18}\d(?![\d])")
REAL_PAYMENT = re.compile(r"enter (your|a) (real )?card (number|data|details)|pay with (your|a) real", re.I)


def section(text: str, heading: str, level: int) -> str | None:
    """The text under a heading that starts with `heading`, to the next heading of the same or a higher level."""
    hashes = "#" * level
    match = re.search(
        rf"^{hashes} (?:\d+\. )?{re.escape(heading)}[^\n]*\n(.*?)(?=^#{{1,{level}}} |\Z)", text, re.M | re.S
    )
    return match.group(1) if match else None


def bold_part(text: str, name: str) -> str:
    """The text after a bold line such as **Start state**, to the next bold line or heading."""
    match = re.search(rf"^\*\*{re.escape(name)}[^*\n]*\*\*[^\n]*\n(.*?)(?=^\*\*|^#|\Z)", text, re.M | re.S)
    return match.group(1).strip() if match else ""


def numbered(text: str) -> int:
    return len(re.findall(r"^\d+\. \S", text, re.M))


def check_personas(text: str) -> list[str]:
    errors = []
    for name, p1_items in PERSONAS.items():
        body = section(text, name, 2)
        if body is None:
            errors.append(f"persona {name!r}: no section")
            continue
        journey = section(body, "P0 journey", 3)
        if journey is None or numbered(journey) < 2:
            errors.append(f"persona {name!r}: no P0 journey with numbered steps")
        waiting = section(body, "P1 items that wait", 3)
        if waiting is None:
            errors.append(f"persona {name!r}: no 'P1 items that wait'")
            continue
        for item in p1_items:
            if item not in waiting.lower():
                errors.append(f"persona {name!r}: P1 item {item!r} is missing")
    rules = section(text, "Rules for all personas", 2)
    if rules is None or not RULE.search(" ".join(rules.split())):
        errors.append("the rule 'Age, disability and nationality never decide what the user sees' is missing")
    return errors


def check_task_scripts(text: str) -> list[str]:
    errors = []
    for code, persona in TASK_SCRIPTS.items():
        body = section(text, f"{code} {persona}", 3)
        if body is None:
            errors.append(f"task script {code} {persona}: no section")
            continue
        for part in TASK_PARTS:
            content = bold_part(body, part)
            if not content:
                errors.append(f"task script {code}: {part!r} is missing or empty")
            elif part == "Expected steps" and numbered(content) < 2:
                errors.append(f"task script {code}: the expected steps are not numbered")
        if code != "TS-2" and "Simulated" not in bold_part(body, "Success condition"):
            errors.append(f"task script {code}: the success condition does not say 'Simulated'")

    for row in ACCESSIBILITY_ROWS:
        found = re.search(rf"^### (A-\d+ {re.escape(row)})\s*$", text, re.M)
        body = section(text, found.group(1), 3) if found else None
        if body is None:
            errors.append(f"accessibility row {row!r}: no scenario")
            continue
        for field in ("Steps", "Success condition"):
            match = re.search(rf"^\*\*{field}:\*\*(.*?)(?=^\*\*|^#|\Z)", body, re.M | re.S)
            if not match or not match.group(1).strip():
                errors.append(f"accessibility row {row!r}: the scenario has no {field!r} or it is empty")

    plan = section(text, "Consent and data plan", 2)
    table_rows = []
    if plan is not None:
        header: list[str] = []
        columns: list[int] = []
        for line in plan.splitlines():
            if not line.startswith("|"):
                header = []
                continue
            row = [c.strip() for c in line.strip().strip("|").split("|")]
            if not header:
                header = [c.lower() for c in row]
                wanted = ("data", "storage location", "retention time")
                columns = [header.index(c) for c in wanted] if set(wanted) <= set(header) else []
            elif columns and not set(line) <= set("|-: "):
                table_rows.append(row)
                if len(row) != len(header) or any(not row[i] for i in columns):
                    errors.append(f"data plan row {row[0]!r}: the data, storage location or retention time is empty")
    if not table_rows:
        errors.append("the consent and data plan has no table with Data, Storage location and Retention time")
    elif not any("localstorage" in line.lower() for line in map(" | ".join, table_rows)):
        errors.append("the data plan has no row for the settings that the prototype keeps in localStorage")
    return errors


def main() -> int:
    personas = Path(sys.argv[1] if len(sys.argv) > 1 else "docs/personas.md")
    scripts = Path(sys.argv[2] if len(sys.argv) > 2 else "docs/task-scripts.md")
    errors = []
    for path in (personas, scripts):
        if not path.is_file():
            errors.append(f"{path} does not exist")
    if not errors:
        persona_text = personas.read_text(encoding="utf-8")
        script_text = scripts.read_text(encoding="utf-8")
        errors += check_personas(persona_text)
        errors += check_task_scripts(script_text)
        for path, text in ((personas, persona_text), (scripts, script_text)):
            for number, line in enumerate(text.splitlines(), start=1):
                if CARD.search(line):
                    errors.append(f"{path} line {number}: a card number")
                if REAL_PAYMENT.search(line):
                    errors.append(f"{path} line {number}: an instruction to pay with real card data")
    for error in errors:
        print(f"FAIL: {error}")
    if errors:
        return 1
    print(f"ok: {personas} and {scripts}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

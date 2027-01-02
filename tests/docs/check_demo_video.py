"""Checks docs/demo-video-script.md, the script of the demo video (B-135).

The script fails (exit 1) when the file is missing or in these cases:
- The document has raw HTML. HTML can hide text from this check.
- The numbers of the scenes are not 1, 2, 3 and so on.
- A scene does not have exactly one time and one page in the list after its heading, or one quote with spoken text.
- The video is longer than 3 minutes.
- Two scenes overlap, or there is a gap between them.
- A part of plan section 11 does not start or end at the limit of a scene.
- A row of the timing table does not agree with plan section 11 and the times of the scenes.
- The page of a scene does not exist in the web app. Only the public campaigns and the shelters of the demo data exist.
- A scene has more than 140 spoken words for each minute.
- A competition goal does not have exactly one row in the table of the goals, or a row has an unknown goal.
- The word of a competition goal is not in the spoken text of each scene in the row of the goal.

Run from the repository root: uv run --locked --project ml python tests/docs/check_demo_video.py [path]
The Markdown parser of the ML environment reads the document. A person compares each spoken fact with its source.
"""

from __future__ import annotations

import json
import re
import sys
from dataclasses import dataclass
from itertools import pairwise
from pathlib import Path

from check_submission import item_rows, parse, visible_text
from check_writeup import count_words, has_html, reader_text
from markdown_it.token import Token

MAX_SECONDS = 180
WORDS_PER_MINUTE = 140
PAGES = Path("apps/web/app/[locale]")
DEMO_DATA = Path("services/api/app/seed/demo_fixtures.json")
SCENE = re.compile(r"Scene (\d+): .+")
TIME = re.compile(r"Time: (\d):([0-5]\d)–(\d):([0-5]\d)")
PAGE = re.compile(r"Page: (/\S+)")
PART_HEADER = ["Part in section 11", "Time", "Scenes"]
GOAL_HEADER = ["Competition goal", "Scenes"]

# The timing in plan section 11: "0:00–0:25 problem and solution, 0:25–1:05 donor flow, 1:05–1:45 shelter flow and
# model feedback, 1:45–2:10 accessibility and localization, 2:10–2:35 validation evidence and sponsor view,
# 2:35–3:00 cost, safety and impact potential."
PLAN_PARTS = [
    ("Problem and solution", 0, 25),
    ("Donor flow", 25, 65),
    ("Shelter flow and model feedback", 65, 105),
    ("Accessibility and localization", 105, 130),
    ("Validation evidence and sponsor view", 130, 155),
    ("Cost, safety and impact potential", 155, 180),
]

# The five categories of the judges (docs/competition.md, section 4), and the word of each one in the spoken text.
GOALS = {
    "Data Science & Modeling": "modeling",
    "Impact & Viability": "impact",
    "Functionality & User Experience": "user experience",
    "Operating Cost & Margin": "cost",
    "Writeup & Demo Video": "write-up",
}


@dataclass
class Scene:
    number: str
    time: tuple[int, int] | None
    page: str | None
    spoken: str


def clock(seconds: int) -> str:
    return f"{seconds // 60}:{seconds % 60:02}"


def first_list(tokens: list[Token]) -> list[str]:
    """The direct items of the list at the start of the scene. The text of a nested list has a higher level."""
    if not tokens or tokens[0].type != "bullet_list_open":
        return []
    end = next(index for index, token in enumerate(tokens) if token.type == "bullet_list_close" and token.level == 0)
    return [visible_text(token.children) for token in tokens[:end] if token.type == "inline" and token.level == 3]


def only_match(pattern: re.Pattern[str], name: str, items: list[str]) -> re.Match[str] | None:
    """The value of the field, or None when the field is missing, not correct or there more than one time."""
    found = [item for item in items if item.startswith(f"{name}:")]
    return pattern.fullmatch(found[0]) if len(found) == 1 else None


def read_scene(number: str, tokens: list[Token]) -> Scene:
    """The time and the page are in the list directly after the heading. The spoken text is the only quote."""
    types = [token.type for token in tokens]
    items = first_list(tokens)
    time, page = only_match(TIME, "Time", items), only_match(PAGE, "Page", items)
    one_quote = types.count("blockquote_open") == 1
    quote = tokens[types.index("blockquote_open") : types.index("blockquote_close")] if one_quote else []
    start_minute, start, end_minute, end = map(int, time.groups()) if time else (0, 0, 0, 0)
    return Scene(
        number,
        (start_minute * 60 + start, end_minute * 60 + end) if time else None,
        page[1] if page else None,
        reader_text(quote),
    )


def read_scenes(tokens: list[Token]) -> list[Scene]:
    """Each scene goes from its heading to the next heading. A heading in a list or a quote does not count."""
    starts = [index for index, token in enumerate(tokens) if token.type == "heading_open" and token.level == 0]
    scenes = []
    for start, end in pairwise([*starts, len(tokens)]):
        heading = SCENE.fullmatch(visible_text(tokens[start + 1].children))
        if heading:
            scenes.append(read_scene(heading[1], tokens[start + 3 : end]))
    return scenes


def missing_fields(scene: Scene) -> list[str]:
    fields = {"time": scene.time, "page": scene.page, "quote with spoken text": count_words(scene.spoken)}
    return [f"scene {scene.number} does not have one correct {name}" for name, value in fields.items() if not value]


def check_times(scenes: list[Scene]) -> list[str]:
    times = [scene.time for scene in scenes if scene.time]
    last = max((end for _, end in times), default=0)
    errors = [f"the video ends at {clock(last)}, the maximum is {clock(MAX_SECONDS)}"] if last > MAX_SECONDS else []
    for (scene, after), ((_, end), (start, _)) in zip(pairwise(scenes), pairwise(times), strict=True):
        if start != end:
            fault = "overlap" if start < end else "have a gap between them"
            errors.append(f"scenes {scene.number} and {after.number} {fault}")
    limits = {limit for time in times for limit in time}
    plan_limits = sorted({limit for _, *part in PLAN_PARTS for limit in part})
    missing = [clock(limit) for limit in plan_limits if limit not in limits]
    return errors + [f"no scene starts or ends at {limit} (plan section 11)" for limit in missing]


def cells(tokens: list[Token], header: list[str]) -> list[list[str]]:
    return [[visible_text(cell.children) for cell in row] for row in item_rows(tokens, header)]


def check_parts(tokens: list[Token], scenes: list[Scene]) -> list[str]:
    expected = []
    for name, start, end in PLAN_PARTS:
        numbers = [scene.number for scene in scenes if scene.time and start <= scene.time[0] and scene.time[1] <= end]
        expected.append([name, f"{clock(start)}–{clock(end)}", ", ".join(numbers)])
    rows = cells(tokens, PART_HEADER)
    errors = [f"the timing table has no correct row: {' | '.join(row)}" for row in expected if row not in rows]
    return errors or ([] if rows == expected else ["the timing table has a row that is not in plan section 11"])


def page_exists(page: str) -> bool:
    _, locale, *parts = page.split("/")
    data = json.loads(DEMO_DATA.read_text(encoding="utf-8"))
    campaigns = [campaign["slug"] for campaign in data["campaigns"] if campaign["status"] == "published"]
    shelters = [shelter["slug"] for shelter in data["shelters"]]
    if "[" in page:
        return False
    if parts[:1] == ["campaigns"] and parts[1:2] and parts[1] in campaigns:
        parts[1] = "[id]"
    if parts[:1] == ["shelter"] and parts[1:2] and parts[1] in shelters:
        parts[1] = "[shelter]"
    return locale in ("en", "ms") and PAGES.joinpath(*parts, "page.tsx").is_file()


def check_scene(scene: Scene) -> list[str]:
    errors = [] if page_exists(scene.page or "/") else [f"scene {scene.number}: the page {scene.page} does not exist"]
    start, end = scene.time or (0, 0)
    words, maximum = count_words(scene.spoken), (end - start) * WORDS_PER_MINUTE // 60
    if words > maximum:
        errors.append(f"scene {scene.number} has {words} spoken words, the maximum for its time is {maximum}")
    return errors


def check_goals(tokens: list[Token], scenes: list[Scene]) -> list[str]:
    table = cells(tokens, GOAL_HEADER)
    names = [goal for goal, _ in table]
    errors = [f"goal {goal!r} has {names.count(goal)} rows, not 1" for goal in GOALS if names.count(goal) != 1]
    errors += [f"goal {goal!r} is not a goal of the competition" for goal in names if goal not in GOALS]
    if errors:
        return errors
    rows = dict(table)
    spoken = {scene.number: scene.spoken for scene in scenes}
    return [
        f"goal {goal!r}: {word!r} is not in the spoken text of scene {number!r}"
        for goal, word in GOALS.items()
        for number in rows[goal].split(", ")
        if not re.search(rf"\b{word}\b", spoken.get(number, ""), re.IGNORECASE)
    ]


def check(document: Path) -> list[str]:
    tokens = parse(document)
    if has_html(tokens):
        return ["the document has raw HTML, use only Markdown"]
    scenes = read_scenes(tokens)
    errors = [error for scene in scenes for error in missing_fields(scene)]
    if [scene.number for scene in scenes] != [str(number) for number in range(1, len(scenes) + 1)]:
        errors.append("the numbers of the scenes are not 1, 2, 3 and so on")
    if errors:
        return errors
    errors = (check_times(scenes) or check_parts(tokens, scenes)) + [
        error for scene in scenes for error in check_scene(scene)
    ]
    return errors + check_goals(tokens, scenes)


def main() -> int:
    path = Path(sys.argv[1] if len(sys.argv) > 1 else "docs/demo-video-script.md")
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

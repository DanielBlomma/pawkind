"""Checks docs/demo-video-script.md, the script of the demo video (B-135).

The script fails (exit 1) when the file is missing or in these cases:
- A scene has no time, no page or no spoken text.
- The video is longer than 3 minutes.
- Two scenes overlap, or there is a gap between them.
- A part of plan section 11 does not start or end at the limit of a scene.
- The page of a scene does not exist in the web app. A campaign page must be a campaign of the demo data.
- A scene has more than 140 spoken words for each minute.
- The word of a competition goal is not in the spoken text of the scenes in the row of the goal.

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
from check_writeup import count_words, reader_text
from markdown_it.token import Token

MAX_SECONDS = 180
WORDS_PER_MINUTE = 140
PAGES = Path("apps/web/app/[locale]")
DEMO_DATA = Path("services/api/app/seed/demo_fixtures.json")
SCENE = re.compile(r"Scene (\d+): .+")
TIME = re.compile(r"Time: (\d):([0-5]\d)–(\d):([0-5]\d)")
PAGE = re.compile(r"Page: (/\S+)")
GOAL_HEADER = ["Competition goal", "Scenes"]

# The timing in plan section 11: "0:00–0:25 problem and solution, 0:25–1:05 donor flow, 1:05–1:45 shelter flow and
# model feedback, 1:45–2:10 accessibility and localization, 2:10–2:35 validation evidence and sponsor view,
# 2:35–3:00 cost, safety and impact potential."
PLAN_LIMITS = [0, 25, 65, 105, 130, 155, 180]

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


def read_scene(number: str, tokens: list[Token]) -> Scene:
    lines = [visible_text(token.children) for token in tokens if token.type == "inline"]
    time = next((match for line in lines if (match := TIME.fullmatch(line))), None)
    page = next((match for line in lines if (match := PAGE.fullmatch(line))), None)
    quote = [index for index, token in enumerate(tokens) if token.type in ("blockquote_open", "blockquote_close")]
    start_minute, start, end_minute, end = map(int, time.groups()) if time else (0, 0, 0, 0)
    return Scene(
        number,
        (start_minute * 60 + start, end_minute * 60 + end) if time else None,
        page[1] if page else None,
        reader_text(tokens[quote[0] : quote[-1]]) if quote else "",
    )


def read_scenes(tokens: list[Token]) -> list[Scene]:
    """Each scene goes from its heading to the next heading."""
    starts = [index for index, token in enumerate(tokens) if token.type == "heading_open"]
    scenes = []
    for start, end in pairwise([*starts, len(tokens)]):
        heading = SCENE.fullmatch(visible_text(tokens[start + 1].children))
        if heading:
            scenes.append(read_scene(heading[1], tokens[start + 2 : end]))
    return scenes


def missing_fields(scene: Scene) -> list[str]:
    fields = {"time": scene.time, "page": scene.page, "spoken text": count_words(scene.spoken)}
    return [f"scene {scene.number} has no {name}" for name, value in fields.items() if not value]


def check_times(scenes: list[Scene]) -> list[str]:
    times = [scene.time for scene in scenes if scene.time]
    last = max((end for _, end in times), default=0)
    errors = [f"the video ends at {clock(last)}, the maximum is {clock(MAX_SECONDS)}"] if last > MAX_SECONDS else []
    for (scene, after), ((_, end), (start, _)) in zip(pairwise(scenes), pairwise(times), strict=True):
        if start != end:
            fault = "overlap" if start < end else "have a gap between them"
            errors.append(f"scenes {scene.number} and {after.number} {fault}")
    limits = {limit for time in times for limit in time}
    missing = [clock(limit) for limit in PLAN_LIMITS if limit not in limits]
    return errors + [f"no scene starts or ends at {limit} (plan section 11)" for limit in missing]


def page_exists(page: str) -> bool:
    _, locale, *parts = page.split("/")
    if parts[:1] == ["campaigns"]:
        campaigns = json.loads(DEMO_DATA.read_text(encoding="utf-8"))["campaigns"]
        if len(parts) < 2 or parts[1] not in [campaign["slug"] for campaign in campaigns]:
            return False
        parts[1] = "[id]"
    elif "[" in page:
        return False
    return locale in ("en", "ms") and PAGES.joinpath(*parts, "page.tsx").is_file()


def check_scene(scene: Scene) -> list[str]:
    errors = [] if page_exists(scene.page or "/") else [f"scene {scene.number}: the page {scene.page} does not exist"]
    start, end = scene.time or (0, 0)
    words, maximum = count_words(scene.spoken), (end - start) * WORDS_PER_MINUTE // 60
    if words > maximum:
        errors.append(f"scene {scene.number} has {words} spoken words, the maximum for its time is {maximum}")
    return errors


def check_goals(tokens: list[Token], scenes: list[Scene]) -> list[str]:
    rows = {visible_text(goal.children): visible_text(cell.children) for goal, cell in item_rows(tokens, GOAL_HEADER)}
    errors = []
    for goal, word in GOALS.items():
        numbers = re.findall(r"\d+", rows.get(goal, ""))
        text = " ".join(scene.spoken for scene in scenes if scene.number in numbers)
        if not re.search(rf"\b{word}\b", text, re.IGNORECASE):
            errors.append(f"goal {goal!r}: {word!r} is not in the spoken text of its scenes")
    return errors


def check(document: Path) -> list[str]:
    tokens = parse(document)
    scenes = read_scenes(tokens)
    errors = [error for scene in scenes for error in missing_fields(scene)]
    if errors:
        return errors
    errors = check_times(scenes) + [error for scene in scenes for error in check_scene(scene)]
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

"""Tests of check_demo_video.py (B-135): the real script passes, and each case has one fault that the check must find.

Each case changes one text in a temporary copy of the real script. The check must exit 1 and print only the FAIL line
of that fault, thus no other fault can be the cause.

Run from the repository root: uv run --locked --project ml pytest tests/docs/test_check_demo_video.py
"""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
SCRIPT = ROOT / "docs/demo-video-script.md"
SCENE_10 = "### Scene 10: More\n\n- **Time:** 3:00–3:10\n- **Page:** `/en`\n\n> Thank you.\n\n"
SOURCES = "## The sources of the spoken facts"
SPONSOR_TEXT = "> A company sponsor selects two campaigns. PawKind splits one simulated amount evenly between them.\n"


def run_check(path: Path) -> tuple[int, str]:
    command = [sys.executable, ROOT / "tests/docs/check_demo_video.py", path]
    result = subprocess.run(command, cwd=ROOT, capture_output=True, text=True, check=False)
    return result.returncode, result.stdout + result.stderr


def test_the_real_script_passes() -> None:
    assert run_check(SCRIPT) == (0, f"ok: {SCRIPT}\n")


@pytest.mark.parametrize(
    "new",
    [
        pytest.param("- **Page:** `/en/shelter/paws-haven-kl`\n", id="the page of a demo shelter"),
        pytest.param("- **Page:** `/en/settings`\n\n  ### More\n", id="a heading in the list"),
    ],
)
def test_a_correct_change_passes(tmp_path: Path, new: str) -> None:
    path = changed_script(tmp_path, [("- **Page:** `/en/settings`\n", new)])
    assert run_check(path) == (0, f"ok: {path}\n")


@pytest.mark.parametrize(
    ("old", "new", "error"),
    [
        pytest.param(
            SOURCES,
            SCENE_10 + SOURCES,
            "the video ends at 3:10, the maximum is 3:00",
            id="the video is longer than 3 minutes",
        ),
        pytest.param(
            "- **Time:** 1:30–1:45",
            "- **Time:** 1:29–1:45",
            "scenes 3 and 4 overlap",
            id="two scenes overlap",
        ),
        pytest.param(
            "- **Time:** 1:30–1:45",
            "- **Time:** 1:31–1:45",
            "scenes 3 and 4 have a gap between them",
            id="a gap between two scenes",
        ),
        pytest.param(
            "- **Time:** 1:45–2:10\n",
            "",
            "scene 5 does not have one correct time",
            id="a scene has no time",
        ),
        pytest.param(
            "- **Page:** `/en/settings`\n",
            "",
            "scene 5 does not have one correct page",
            id="a scene has no page",
        ),
        pytest.param(
            SPONSOR_TEXT,
            "",
            "scene 7 does not have one correct quote with spoken text",
            id="a scene has no spoken text",
        ),
        pytest.param(
            "- **Page:** `/en/settings`",
            "- **Page:** `/en/no-such-page`",
            "scene 5: the page /en/no-such-page does not exist",
            id="a page does not exist",
        ),
        pytest.param(
            "### Scene 9: Safety, impact and the write-up\n\n- **Time:** 2:47–3:00\n- **Page:** `/en/campaigns/milo-vaccines`",
            "### Scene 9: Safety, impact and the write-up\n\n- **Time:** 2:47–3:00\n- **Page:** `/en/campaigns/no-such-cat`",
            "scene 9: the page /en/campaigns/no-such-cat does not exist",
            id="a campaign is not in the demo data",
        ),
        pytest.param(
            SPONSOR_TEXT,
            SPONSOR_TEXT + "> One two three four five six.\n",
            "scene 7 has 20 spoken words, the maximum for its time is 18",
            id="a scene has too many words",
        ),
        pytest.param(
            "Our modeling predicts",
            "Our method predicts",
            "goal 'Data Science & Modeling': 'modeling' is not in the spoken text of scene '6'",
            id="a competition goal is missing",
        ),
        pytest.param(
            "| Donor flow | 0:25–1:05 | 2 |",
            "| Donor flow | 0:25–1:04 | 2 |",
            "the timing table has no correct row: Donor flow | 0:25–1:05 | 2",
            id="the timing table has a wrong time",
        ),
        pytest.param(
            "| Donor flow | 0:25–1:05 | 2 |",
            "| Donor flow | 0:25–1:05 | 4 |",
            "the timing table has no correct row: Donor flow | 0:25–1:05 | 2",
            id="the timing table has a wrong scene",
        ),
        pytest.param(
            "- **Page:** `/en/settings`\n\n",
            "\n1. Page: `/en/settings`\n",
            "scene 5 does not have one correct page",
            id="the page is only in the steps",
        ),
        pytest.param(
            SPONSOR_TEXT,
            ">\n\nA step.\n\n>\n",
            "scene 7 does not have one correct quote with spoken text",
            id="the text is between two empty quotes",
        ),
        pytest.param(
            SPONSOR_TEXT,
            "> <!-- A company sponsor selects two campaigns. -->\n",
            "the document has raw HTML, use only Markdown",
            id="the spoken text is an HTML comment",
        ),
        pytest.param(
            "- **Page:** `/en/settings`",
            "- **Page:** `/en/campaigns/gebu-dental-care`",
            "scene 5: the page /en/campaigns/gebu-dental-care does not exist",
            id="a campaign is not public",
        ),
        pytest.param(
            "### Scene 5:",
            "### Scene 4:",
            "the numbers of the scenes are not 1, 2, 3 and so on",
            id="two scenes have the same number",
        ),
        pytest.param(
            "| Writeup & Demo Video | 9 |",
            "| Writeup & Demo Video | 9, 999 |",
            "goal 'Writeup & Demo Video': 'write-up' is not in the spoken text of scene '999'",
            id="a goal has an unknown scene",
        ),
        pytest.param(
            "| Functionality & User Experience | 2 |",
            "| Functionality & User Experience | 2, 3 |",
            "goal 'Functionality & User Experience': 'user experience' is not in the spoken text of scene '3'",
            id="a scene does not name its goal",
        ),
        pytest.param(
            "- **Page:** `/en/settings`\n",
            "- **Page:** `/en/settings`\n- **Page:** `/en/no-such-page`\n",
            "scene 5 does not have one correct page",
            id="a scene has two pages",
        ),
        pytest.param(
            "- **Time:** 1:45–2:10\n",
            "- **Time:** 1:45–2:10\n- **Time:** 1:45–3:10\n",
            "scene 5 does not have one correct time",
            id="a scene has two times",
        ),
        pytest.param(
            "- **Page:** `/en/settings`\n",
            "  - **Page:** `/en/settings`\n",
            "scene 5 does not have one correct page",
            id="the page is in a nested list",
        ),
        pytest.param(
            "| Writeup & Demo Video | 9 |",
            "| Writeup & Demo Video | 999 |\n| Writeup & Demo Video | 9 |",
            "goal 'Writeup & Demo Video' has 2 rows, not 1",
            id="a goal has two rows",
        ),
        pytest.param(
            "| Writeup & Demo Video | 9 |\n",
            "",
            "goal 'Writeup & Demo Video' has 0 rows, not 1",
            id="a goal has no row",
        ),
        pytest.param(
            "| Writeup & Demo Video | 9 |\n",
            "| Writeup & Demo Video | 9 |\n| Good music | 999 |\n",
            "goal 'Good music' is not a goal of the competition",
            id="a row has an unknown goal",
        ),
    ],
)
def test_the_check_finds_the_fault(tmp_path: Path, old: str, new: str, error: str) -> None:
    check_change(tmp_path, [(old, new)], error)


def test_the_check_finds_a_time_that_is_not_in_section_11(tmp_path: Path) -> None:
    """The two scenes change together, thus there is no gap and no overlap."""
    changes = [("- **Time:** 0:00–0:25", "- **Time:** 0:00–0:26"), ("- **Time:** 0:25–1:05", "- **Time:** 0:26–1:05")]
    check_change(tmp_path, changes, "no scene starts or ends at 0:25 (plan section 11)")


def test_the_check_finds_a_scene_in_a_quote(tmp_path: Path) -> None:
    """Scene 5 is then a part of scene 4, which has two quotes."""
    start, end = "### Scene 5:", "### Scene 6:"
    text = SCRIPT.read_text(encoding="utf-8")
    scene = text[text.index(start) : text.index(end)]
    quoted = "".join(f"> {line}\n" for line in scene.splitlines()) + "\n"
    path = changed_script(tmp_path, [(scene, quoted)])
    errors = [
        "scene 4 does not have one correct quote with spoken text",
        "the numbers of the scenes are not 1, 2, 3 and so on",
    ]
    assert run_check(path) == (1, "".join(f"FAIL: {error}\n" for error in errors))


def changed_script(folder: Path, changes: list[tuple[str, str]]) -> Path:
    text = SCRIPT.read_text(encoding="utf-8")
    for old, new in changes:
        assert text.count(old) == 1
        text = text.replace(old, new)
    path = folder / "script.md"
    path.write_text(text, encoding="utf-8")
    return path


def check_change(folder: Path, changes: list[tuple[str, str]], error: str) -> None:
    assert run_check(changed_script(folder, changes)) == (1, f"FAIL: {error}\n")

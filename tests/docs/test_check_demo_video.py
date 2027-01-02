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
SPONSOR_TEXT = (
    "> A company sponsor selects two campaigns. PawKind splits one simulated amount evenly between them.\n"
)


def run_check(path: Path) -> tuple[int, str]:
    command = [sys.executable, ROOT / "tests/docs/check_demo_video.py", path]
    result = subprocess.run(command, cwd=ROOT, capture_output=True, text=True, check=False)
    return result.returncode, result.stdout + result.stderr


def test_the_real_script_passes() -> None:
    assert run_check(SCRIPT) == (0, f"ok: {SCRIPT}\n")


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
            "scene 5 has no time",
            id="a scene has no time",
        ),
        pytest.param(
            "- **Page:** `/en/settings`\n",
            "",
            "scene 5 has no page",
            id="a scene has no page",
        ),
        pytest.param(
            SPONSOR_TEXT,
            "",
            "scene 7 has no spoken text",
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
            "goal 'Data Science & Modeling': 'modeling' is not in the spoken text of its scenes",
            id="a competition goal is missing",
        ),
    ],
)
def test_the_check_finds_the_fault(tmp_path: Path, old: str, new: str, error: str) -> None:
    check_change(tmp_path, [(old, new)], error)


def test_the_check_finds_a_time_that_is_not_in_section_11(tmp_path: Path) -> None:
    """The two scenes change together, thus there is no gap and no overlap."""
    changes = [("- **Time:** 0:00–0:25", "- **Time:** 0:00–0:26"), ("- **Time:** 0:25–1:05", "- **Time:** 0:26–1:05")]
    check_change(tmp_path, changes, "no scene starts or ends at 0:25 (plan section 11)")


def check_change(folder: Path, changes: list[tuple[str, str]], error: str) -> None:
    text = SCRIPT.read_text(encoding="utf-8")
    for old, new in changes:
        assert text.count(old) == 1
        text = text.replace(old, new)
    path = folder / "script.md"
    path.write_text(text, encoding="utf-8")
    assert run_check(path) == (1, f"FAIL: {error}\n")

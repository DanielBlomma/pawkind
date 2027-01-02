"""B-135, tester: the time limit of the video, and the spoken name of each competition goal.

Each case changes the spoken text or the last time of a copy. The tables of the copy keep the name of each goal.
"""

from __future__ import annotations

from pathlib import Path

import pytest
from test_check_demo_video import changed_script, check_change, run_check


def test_one_second_more_than_three_minutes_fails(tmp_path: Path) -> None:
    path = changed_script(tmp_path, [("- **Time:** 2:47–3:00", "- **Time:** 2:47–3:01")])
    errors = ["the video ends at 3:01, the maximum is 3:00", "no scene starts or ends at 3:00 (plan section 11)"]
    assert run_check(path) == (1, "".join(f"FAIL: {error}\n" for error in errors))


@pytest.mark.parametrize(
    ("spoken", "other", "goal", "word", "scene"),
    [
        ("Our modeling predicts", "Our method predicts", "Data Science & Modeling", "modeling", 6),
        ("The possible impact is", "The possible result is", "Impact & Viability", "impact", 9),
        ("keep the user experience simple", "keep the app simple", "Functionality & User Experience", "user experience", 2),
        ("Our demo's cost estimate", "Our demo's price estimate", "Operating Cost & Margin", "cost", 8),
        ("Our write-up gives", "Our text gives", "Writeup & Demo Video", "write-up", 9),
    ],
)
def test_each_goal_must_be_in_the_spoken_text(
    tmp_path: Path, spoken: str, other: str, goal: str, word: str, scene: int
) -> None:
    error = f"goal {goal!r}: {word!r} is not in the spoken text of scene '{scene}'"
    check_change(tmp_path, [(spoken, other)], error)

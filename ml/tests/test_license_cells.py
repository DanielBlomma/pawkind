"""B-151: each notebook names and shows the license section of the data that it uses."""

import json
from pathlib import Path

import pytest

REPO = Path(__file__).resolve().parents[2]
DOC = 'ML_DIR.parent / "docs/competition.md"'
SECTIONS = {
    "01-exploration.ipynb": (9, f"license_section({DOC})"),
    "02-baselines.ipynb": (9, f"license_section({DOC})"),
    "03-model.ipynb": (9, f"license_section({DOC})"),
    "04-adoption.ipynb": (10, f"license_section({DOC}, 10)"),
}


def cells(name: str) -> list[dict]:
    return json.loads((REPO / "ml/notebooks" / name).read_text(encoding="utf-8"))["cells"]


@pytest.mark.parametrize(("name", "call"), [(n, c) for n, (_, c) in SECTIONS.items()])
def test_the_license_cell_shows_the_section_of_its_data(name, call):
    code = [line for c in cells(name) if c["cell_type"] == "code" for line in c["source"]]
    assert f"display(Markdown({call}))\n" in code


@pytest.mark.parametrize(("name", "section"), [(n, s) for n, (s, _) in SECTIONS.items()])
def test_the_intro_cell_names_the_same_section(name, section):
    intro = "".join(cells(name)[0]["source"])
    assert f"**Data rules** (docs/competition.md, section {section}):" in intro

"""B-151: each notebook names and shows the license section of the data that it uses."""

import json
import re
from pathlib import Path

import pytest

from exploration import license_section

REPO = Path(__file__).resolve().parents[2]
SECTIONS = {
    "01-exploration.ipynb": 9,
    "02-baselines.ipynb": 9,
    "03-model.ipynb": 9,
    "04-adoption.ipynb": 10,
}


def cell_sources(name: str) -> list[str]:
    nb = json.loads((REPO / "ml/notebooks" / name).read_text(encoding="utf-8"))
    return ["".join(cell["source"]) for cell in nb["cells"]]


@pytest.mark.parametrize(("name", "section"), SECTIONS.items())
def test_the_license_cell_shows_the_section_of_its_data(name, section):
    lines = [line for src in cell_sources(name) for line in src.splitlines()]
    [line] = [line for line in lines if "license_section(" in line and "import" not in line]
    call = re.search(r"license_section\(.*\)(?=\)\)$)", line.strip()).group(0)
    text = eval(call, {"license_section": license_section, "ML_DIR": REPO / "ml"})
    assert text.startswith(f"## {section}. ")
    assert f"## {section + 1}." not in text


@pytest.mark.parametrize(("name", "section"), SECTIONS.items())
def test_the_intro_cell_names_the_same_section(name, section):
    assert f"**Data rules** (docs/competition.md, section {section}):" in cell_sources(name)[0]

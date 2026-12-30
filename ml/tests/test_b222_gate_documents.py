"""The gate photo list and the documents agree with each other and with the manifest (B-222).

A removed photo must not come back to ml/species-gate/photos.csv. The counts in the documents must
be the counts of photos.csv, and the gate values in the report must be the values of the manifest.
The tests read only files of the repo.
"""

import csv
import json
import re
from collections import Counter
from pathlib import Path

import pandas as pd
import pytest

from baselines import SEED
from species_gate import gate_split

ROOT = Path(__file__).resolve().parents[2]
ROWS = list(csv.DictReader((ROOT / "ml/species-gate/photos.csv").read_text("utf-8").splitlines()))
GATE = json.loads((ROOT / "ml/models/species-manifest.json").read_text("utf-8"))["gate"]
REPORT = (ROOT / "ml/notebooks/results-species-gate.md").read_text("utf-8")
LICENSES = (ROOT / "docs/licenses.md").read_text("utf-8")
SETS = Counter(row["set"] for row in ROWS)
# The values of the four removed rows. Commons deleted 398 and 401 on 2026-12-27. The photos 420 and
# 428 had an open deletion request on 2026-12-30.
REMOVED = {
    "file": {"other-398.jpg", "other-401.jpg", "other-420.jpg", "other-428.jpg"},
    "title": {
        "File:Black and Blue Zhu Zhu Pet Hamster.jpg",
        "File:Bop-bag punching target.JPG",
        "File:Grogu watching the Earth from Crew Dragon (ISS064-E-6954).jpg",
        "File:Bike (2955899668).jpg",
    },
    "sha256": {
        "a2043eac65470e0b04f9ca4f6f9bbab358ff32f6ec48ad0adf09176487592743",
        "26264fcd1493bc98c133a11bc263f664d39649444be8136fc10f7c7a3c31f0a8",
        "6b0d99bad2e3e3a74e312e947383ba98510d925fad6d885410c5b4df19505371",
        "c0b77947a611203725d8f8b950deaba64ad667902c5c31fb3f7d8cce6644cd99",
    },
}


def table(text: str, *header: str) -> dict[str, list[str]]:
    """The rows of the table that starts with the header cells: the first cell gives the others.

    The cells have no bold text and no links.
    """
    plain = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", text.replace("**", ""))
    lines = [[c.strip() for c in line.strip("|").split("|")] for line in plain.splitlines()]
    start = next(i for i, cells in enumerate(lines) if tuple(cells[: len(header)]) == header)
    rows = {}
    for cells in lines[start + 2 :]:
        if len(cells) != len(lines[start]):
            break
        assert cells[0] not in rows, f"The table has two rows for {cells[0]}"
        rows[cells[0]] = cells[1:]
    return rows


def flat(text: str) -> str:
    """The text with one space for each line break."""
    return " ".join(text.split())


@pytest.mark.parametrize("column", REMOVED)
def test_a_removed_photo_is_not_in_the_list(column: str) -> None:
    assert [row["file"] for row in ROWS if row[column] in REMOVED[column]] == []


def test_the_photo_counts_in_the_documents_are_those_of_the_list() -> None:
    fit, test = SETS["fit"], SETS["test"]
    assert fit + test == len(ROWS)
    assert f"each of the {len(ROWS)} photos ({fit} fit photos and {test} held-out photos)" in flat(
        REPORT
    )
    assert f"Its {len(ROWS)} photos come from" in flat(LICENSES)
    groups = table(LICENSES, "Group", "Use in PawKind", "In git")
    assert {f"{fit} photos of the set `fit`", f"{test} photos of the set `test`"} <= set(groups)


def test_the_license_counts_in_the_documents_are_those_of_the_list() -> None:
    licences = Counter(row["licence"] for row in ROWS)
    report = {name: int(cells[0]) for name, cells in table(REPORT, "Licence", "Photos").items()}
    assert report == licences

    by_set = Counter((row["licence"], row["set"]) for row in ROWS)
    expected = {
        name.replace("CC0", "CC0 1.0"): [by_set[name, "fit"], by_set[name, "test"], count]
        for name, count in licences.items()
    }
    expected["All"] = [SETS["fit"], SETS["test"], len(ROWS)]
    rows = table(LICENSES, "License", "`fit`", "`test`")
    assert {name: [int(cell) for cell in cells] for name, cells in rows.items()} == expected


def test_the_gate_file_in_the_documents_is_that_of_the_manifest() -> None:
    assert GATE["file"] == f"species-gate-{GATE['version']}.json"
    text = flat(REPORT)
    assert f"gate version {GATE['version']}" in text
    assert re.findall(r"species-gate-[\d.]+\.json", REPORT) == [GATE["file"]]
    assert f"`ml/models/{GATE['file']}` (SHA-256 `{GATE['sha256']}`)" in text
    assert set(re.findall(r"species-gate-\d+\.\d+\.\d+", LICENSES)) == {
        f"species-gate-{GATE['version']}"
    }
    assert f"(../ml/models/{GATE['file']})" in LICENSES


def test_the_split_and_the_threshold_in_the_report_are_those_of_the_manifest() -> None:
    labels = pd.Series({row["file"]: row["label"] for row in ROWS if row["set"] == "fit"})
    split = gate_split(labels, SEED)
    counts = Counter((split[file], label) for file, label in labels.items())
    counts.update(("test", row["label"]) for row in ROWS if row["set"] == "test")
    expected = {}
    for name, part in (("Training", "train"), ("Validation", "validation"), ("Held out", "test")):
        by_label = [counts[part, label] for label in ("cat", "dog", "other")]
        assert sum(by_label) == GATE["photos"][part]
        expected[name] = [str(count) for count in (*by_label, sum(by_label))]
    assert table(REPORT, "Photos", "Cat", "Dog", "Other", "All") == expected

    cat, dog, other, _ = expected["Validation"]
    header = f'| Validation "other" photos that pass (of {other}) '
    header += f"| Validation cat or dog photos that pass (of {int(cat) + int(dog)}) |"
    assert header in REPORT
    assert f"Selected alpha: {GATE['alpha']:g}." in REPORT
    assert f"**The limit of the gate is {GATE['threshold']:g}.**" in REPORT
    assert re.findall(r"^\| \*\*([\d.]+)\*\*", REPORT, re.M) == [f"{GATE['threshold']:g}"]
    # The selected threshold is the smallest one that no validation "other" photo passes.
    safe = [float(t) for t, cells in table(REPORT, "Threshold").items() if cells[0] == "0"]
    assert min(safe) == GATE["threshold"]


def test_the_results_in_the_report_are_those_of_the_manifest() -> None:
    other, pets, kaggle = GATE["held_out_other"], GATE["held_out_cat_dog"], GATE["kaggle_test"]
    sentence = "of the {n} held-out photos that are not cats or dogs got a suggestion**"
    assert f"**{other['suggested']} {sentence.format(n=other['n'])}" in flat(REPORT)
    held_out = re.findall(
        r"^\| `([^`]+)` \| (\w+) \| [\d.]+ \| [\d.]+ \| (yes|no) \|", REPORT, re.M
    )
    labels = sorted((row["file"], row["label"]) for row in ROWS if row["set"] == "test")
    assert sorted((file, label) for file, label, _ in held_out) == labels
    for group, is_other in ((other, True), (pets, False)):
        answers = [answer for _, label, answer in held_out if (label == "other") == is_other]
        assert (len(answers), answers.count("yes")) == (group["n"], group["suggested"])

    before, after = kaggle["suggested_before"], kaggle["suggested_after"]
    assert table(REPORT, "Measure", "Value") == {
        "Photos that pass the gate": [f"{kaggle['gate_pass']:.4f}"],
        "Suggestions before the gate (species confidence 0.90 or more)": [str(before)],
        "Suggestions after the gate": [str(after)],
        "Share of the suggestions that the gate keeps": [f"{kaggle['kept']:.4f}"],
        "Accuracy of the kept suggestions": [f"{kaggle['accuracy_of_suggestions']:.4f}"],
    }
    text = flat(REPORT)
    assert f"has {kaggle['n']} photos of real" in text
    assert f"the gate keeps {kaggle['kept']:.1%}".replace("%", " %") in text
    assert f"For the {before - after} photos that lose their suggestion" in text

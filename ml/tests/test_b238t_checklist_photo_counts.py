"""B-238 criterion 1 (tester): the photo counts in the submission checklist are those of photos.csv.

The test compares only the numbers, not the sentences. It reads only files of the repo.
"""

import csv
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ROWS = list(csv.DictReader((ROOT / "ml/species-gate/photos.csv").read_text("utf-8").splitlines()))
CHECKLIST = (ROOT / "docs/submission-checklist.md").read_text("utf-8")


def photo_counts(item: str) -> tuple[set[int], set[int]]:
    """The counts of fit photos and the counts of all photos in the row of the item."""
    (row,) = (line for line in CHECKLIST.splitlines() if line.startswith(f"| {item} |"))
    found = re.findall(r"\b(\d+) (fit )?photos\b", row)
    fit = {int(number) for number, is_fit in found if is_fit}
    return fit, {int(number) for number, is_fit in found if not is_fit}


def test_the_provenance_row_gives_the_count_of_the_photo_list() -> None:
    assert photo_counts("Dataset provenance") == (set(), {len(ROWS)})


def test_a_count_in_the_notebook_row_is_that_of_the_photo_list() -> None:
    fit, every = photo_counts("Notebook runs end to end")
    assert fit <= {sum(row["set"] == "fit" for row in ROWS)}
    assert every <= {len(ROWS)}

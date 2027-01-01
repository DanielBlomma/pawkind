"""B-238 criterion 1 (tester): the photo count in the submission checklist is that of photos.csv.

The test compares only the number that a reader sees in the proof, not the sentence. It reads only
files of the repo.
"""

import csv
import re
import sys
from pathlib import Path

sys.path.append(str(Path(__file__).resolve().parents[2] / "tests/docs"))
from check_submission import item_rows, parse, visible_text

ROOT = Path(__file__).resolve().parents[2]
ROWS = list(csv.DictReader((ROOT / "ml/species-gate/photos.csv").read_text("utf-8").splitlines()))


def test_the_provenance_row_gives_the_count_of_the_photo_list() -> None:
    rows = item_rows(parse(ROOT / "docs/submission-checklist.md"))
    (proof,) = (row[3] for row in rows if visible_text(row[0].children) == "Dataset provenance")
    # The full number, with its sign and the spaces, commas or points between its digits.
    counts = re.findall(r"([-+\u2212]?\d(?:[\d\s,.]*\d)?)\s+photos\b", visible_text(proof.children))
    assert len(counts) == 1, counts
    assert counts[0] in {f"{len(ROWS)}", f"{len(ROWS):,}"}

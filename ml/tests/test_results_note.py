"""The pair counts in the text of the result note agree with its distance table (B-50)."""

import re
from pathlib import Path

NOTE = Path(__file__).parents[1] / "notebooks" / "results-real-data.md"


def table_pairs(text: str) -> dict[int, int]:
    rows = {}
    for line in text.splitlines():
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if cells[0] in ("Distance", "Pairs"):
            rows[cells[0]] = [int(c) for c in cells[1:]]
    return dict(zip(rows["Distance"], rows["Pairs"], strict=True))


def test_each_pair_count_in_the_text_is_the_sum_of_the_table():
    text = NOTE.read_text()
    pairs = table_pairs(text)
    claims = re.findall(r"(\d+) pairs at (\d+) to (\d+) bits", text)

    for count, low, high in claims:
        total = sum(pairs[d] for d in range(int(low), int(high) + 1))
        assert int(count) == total, f"{count} pairs at {low} to {high} bits, table: {total}"

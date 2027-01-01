"""The age of an animal in months, from the optional age text of a shelter (B-237)."""

import math
import re

YEAR, MONTH, WEEK = 12.0, 1.0, 12 / 52
# English and Malay. A shelter can write in the two languages, whatever the page language is.
UNITS = {
    "year": YEAR,
    "years": YEAR,
    "tahun": YEAR,
    "month": MONTH,
    "months": MONTH,
    "bulan": MONTH,
    "week": WEEK,
    "weeks": WEEK,
    "minggu": WEEK,
}
MAX_MONTHS = 30 * YEAR
AMOUNT = re.compile(r"([0-9]+) ?([a-z]+)")
# Between two amounts: "1 year 6 months", "1 year, 6 months", "1 tahun dan 6 bulan".
BETWEEN = re.compile(r",? (?:(?:and|dan) )?(?=[0-9])")


def age_months(text: str | None) -> float | None:
    """The age in months, or None when the text is empty, missing or unclear.

    The text is untrusted. A wrong age is worse than no age, so each text that does not fully
    match gives None: no unit, a range, a decimal, another word, or more than 30 years.
    """
    clean = " ".join((text or "").lower().split()).removesuffix(" old")
    total, unit = 0.0, math.inf
    for part in BETWEEN.split(clean):
        amount = AMOUNT.fullmatch(part)
        if amount is None or amount[2] not in UNITS:
            return None
        previous, unit = unit, UNITS[amount[2]]
        months = int(amount[1]) * unit
        # "1 year 18 months" and "2 years 3 years" can be a range, so they are unclear.
        if unit >= previous or months >= previous:
            return None
        total += months
    return total if total <= MAX_MONTHS else None

"""B-237: age_months reads the free age text of a shelter, and the model gets that age."""

from typing import Any

import pytest

from app import adoption
from app.adoption.age import age_months
from tests.api.test_adoption_model import TEST_MODEL

WEEK = 12 / 52
CLEAR = {
    "2 years": 24,
    "1 year": 12,
    "2 tahun": 24,
    "5 months": 5,
    "1 month": 1,
    "5 bulan": 5,
    "3 weeks": 3 * WEEK,
    "1 week": WEEK,
    "3 minggu": 3 * WEEK,
    "0 months": 0,
    "  2   YEARS ": 24,
    "2\u00a0Tahun": 24,
    "2years": 24,
    "2 years old": 24,
    "1 year 6 months": 18,
    "1 year, 6 months": 18,
    "1 year and 6 months": 18,
    "1 Tahun 6 Bulan": 18,
    "1 tahun dan 6 bulan": 18,
    "1 year 6 bulan": 18,
    "2 months 1 week": 2 + WEEK,
    "1 year 2 months 1 week": 14 + WEEK,
    "18 months": 18,
    "30 years": 360,
    "360 months": 360,
}
UNCLEAR = [
    "",
    " ",
    "3",
    "old",
    "years",
    "2-3 years",
    "2 - 3 years",
    "2 to 3 years",
    "2 or 3 years",
    "-2 years",
    "- 2 years",
    "1200 years",
    "361 months",
    "30 years 1 month",
    "1.5 years",
    "1,5 tahun",
    "1/2 year",
    "1 year 18 months",
    "1 year 12 months",
    "6 months 1 year",
    "2 years 3 years",
    "6 months 0 years",
    "2 years 0 years",
    "1 year 6",
    "and 6 months",
    "2 years and",
    "2 days",
    "2 y",
    "about 2 years",
    "2 years?",
    "<2 years",
    "two years",
    "born in 2024",
    "2024",
    "\u0662 years",  # An Arabic digit.
    "\u00b2 years",  # A superscript digit: str.isdigit is true, but int fails.
    "9" * 50,
    "9" * 44 + " years",
    "' OR 1=1 --",
    "{age} %s",
    "\U0001f436",
]


@pytest.mark.parametrize(("text", "months"), CLEAR.items())
def test_a_clear_age_gives_the_months(text: str, months: float) -> None:
    assert age_months(text) == pytest.approx(months)


@pytest.mark.parametrize("text", [None, *UNCLEAR])
def test_a_missing_or_unclear_age_gives_no_months(text: str | None) -> None:
    assert age_months(text) is None


@pytest.mark.parametrize(
    ("text", "months"),
    [*CLEAR.items(), *((text, adoption.neutral_age(TEST_MODEL)) for text in [None, *UNCLEAR])],
)
def test_the_model_gets_the_clear_age_or_the_mean_age(
    text: str | None, months: float, monkeypatch: pytest.MonkeyPatch
) -> None:
    given: list[float] = []

    def spy(model: object, species: str, age: float, *rest: Any) -> bool:
        given.append(age)
        return True

    monkeypatch.setattr(adoption, "MODEL", TEST_MODEL)
    monkeypatch.setattr(adoption, "is_high_wait", spy)

    assert adoption.needs_extra_help("dog", None, None, text) is True
    assert given == [pytest.approx(months)]

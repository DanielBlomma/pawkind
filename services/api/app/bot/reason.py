"""The reason of a flag in plain words, in en and ms (B-72).

The reason names the features that added most to the score of the model: the largest values of
coef * (value - mean) / scale. Each feature has one phrase for a value above the mean of the
training data and one for a value below it.
"""

from app.bot.predict import MAX_EVENTS_PER_MINUTE, Model

TOP = 2
UA = {"en": "a user agent signal", "ms": "isyarat ejen pengguna"}
PHRASES = {
    "events_per_minute": (
        {"en": "many events per minute", "ms": "banyak peristiwa setiap minit"},
        {"en": "few events per minute", "ms": "sedikit peristiwa setiap minit"},
    ),
    "median_gap_seconds": (
        {"en": "long pauses between events", "ms": "jeda panjang antara peristiwa"},
        {"en": "short pauses between events", "ms": "jeda pendek antara peristiwa"},
    ),
    "gap_cv": (
        {"en": "an irregular rhythm", "ms": "rentak yang tidak teratur"},
        {"en": "a very regular rhythm", "ms": "rentak yang sangat teratur"},
    ),
    "repeated_amount_share": (
        {
            "en": "the same donation amount again and again",
            "ms": "jumlah derma yang sama berulang kali",
        },
        {"en": "different donation amounts", "ms": "jumlah derma yang berbeza"},
    ),
    "campaign_count": (
        {"en": "many campaigns", "ms": "banyak kempen"},
        {"en": "few campaigns", "ms": "sedikit kempen"},
    ),
    # The queue never shows the user agent class, thus one neutral phrase for both features.
    "ua_automation": (UA, UA),
    "ua_unknown": (UA, UA),
}
# The model does not know a rate above its maximum, thus the text must not show it as exact.
AT_MAXIMUM = {"en": "{} or more", "ms": "{} atau lebih"}
START = {"en": "Flagged because of: ", "ms": "Ditanda kerana: "}


def top_features(model: Model, features: dict[str, float]) -> list[str]:
    """The TOP features with the largest positive part of the score, largest first."""
    parts = zip(model["features"], model["mean"], model["scale"], model["coef"], strict=True)
    added = {f: c * (features[f] - m) / s for f, m, s, c in parts}
    return [f for f in sorted(added, key=added.__getitem__, reverse=True)[:TOP] if added[f] > 0]


def phrase(model: Model, feature: str, value: float, locale: str) -> str:
    above = value > model["mean"][model["features"].index(feature)]
    text = PHRASES[feature][0 if above else 1][locale]
    if feature.startswith("ua_"):
        return text
    number = f"{round(value, 2):g}"
    if feature == "events_per_minute" and value >= MAX_EVENTS_PER_MINUTE:
        number = AT_MAXIMUM[locale].format(number)
    return f"{text} ({number})"


def reason(model: Model, features: dict[str, float]) -> dict[str, str]:
    """For example: "Flagged because of: many campaigns (12); a very regular rhythm (0.02)." """
    top = top_features(model, features)
    return {
        locale: start + "; ".join(phrase(model, f, features[f], locale) for f in top) + "."
        for locale, start in START.items()
    }

"""The features of a session and the flag of the bot model of notebook 05.

This file is the one place that defines the features. The API must compute the same
values from the same events, so this module imports only the Python standard library.

A session is the events of one visitor, in time order, and its user agent string.
An event is a dict with these keys:

- "time": seconds (a float), for example a UNIX time stamp.
- "kind": "donation", "click" or "share".
- "campaign": the campaign id (a string).
- "amount": the donation amount in RM, or None when the event is not a donation.

The model only flags a session for the moderator. It never blocks, deletes or changes
a donation.
"""

import hashlib
import json
import math
import statistics
from collections.abc import Sequence
from pathlib import Path
from typing import Any

Event = dict[str, Any]
Model = dict[str, Any]

SESSION_TIMEOUT_SECONDS = 1800.0
MAX_EVENTS_PER_MINUTE = 60.0
AUTOMATION_TOKENS = (
    "bot", "crawl", "spider", "headless", "python-requests", "curl", "wget",
    "go-http-client", "okhttp", "selenium", "playwright", "puppeteer", "phantomjs",
)  # fmt: skip

FEATURES = {
    "events_per_minute": "60 * (n - 1) / max(duration, 1 s), but at most "
    f"{MAX_EVENTS_PER_MINUTE:.0f}, where n is the number of events and duration is the time from "
    "the first to the last event. 0 when n < 2.",
    "median_gap_seconds": "The median of the times between two events that follow each other. "
    f"{SESSION_TIMEOUT_SECONDS:.0f} s (the session timeout) when n < 2.",
    "gap_cv": "Regularity: the population standard deviation of the gaps divided by their mean. "
    "A low value is a regular rhythm. 1.0 (the value of random Poisson gaps) when n < 3, "
    "and 0 when the mean gap is 0.",
    "repeated_amount_share": "(donations - distinct amounts) / donations. "
    "0 when the session has no donation.",
    "campaign_count": "The number of distinct campaigns in the events.",
    "ua_automation": "1 when the user agent class is automation, else 0. The class is "
    "automation when the lowercase user agent contains one of: "
    + ", ".join(AUTOMATION_TOKENS)
    + ".",
    "ua_unknown": "1 when the user agent class is unknown (empty or only white space), else 0.",
}


def ua_class(user_agent: str | None) -> str:
    """ "unknown" for an empty user agent, "automation" for a known tool, else "browser"."""
    text = (user_agent or "").strip().lower()
    if not text:
        return "unknown"
    return "automation" if any(t in text for t in AUTOMATION_TOKENS) else "browser"


def gap_features(times: Sequence[float]) -> dict[str, float]:
    """events_per_minute, median_gap_seconds and gap_cv of the sorted event times."""
    gaps = [b - a for a, b in zip(times, times[1:], strict=False)]
    if not gaps:
        return {"events_per_minute": 0.0, "median_gap_seconds": SESSION_TIMEOUT_SECONDS,
                "gap_cv": 1.0}  # fmt: skip
    mean = statistics.fmean(gaps)
    rate = 60.0 * len(gaps) / max(times[-1] - times[0], 1.0)
    cv = 1.0 if len(gaps) < 2 else (statistics.pstdev(gaps) / mean if mean > 0 else 0.0)
    return {
        "events_per_minute": min(rate, MAX_EVENTS_PER_MINUTE),
        "median_gap_seconds": float(statistics.median(gaps)),
        "gap_cv": cv,
    }


def session_features(events: Sequence[Event], user_agent: str | None) -> dict[str, float]:
    """The values of FEATURES for one session with one or more events."""
    return class_features(events, ua_class(user_agent))


def class_features(events: Sequence[Event], kind: str) -> dict[str, float]:
    """session_features with the user agent class. The API keeps only the class (B-72)."""
    times = sorted(float(e["time"]) for e in events)
    amounts = [e["amount"] for e in events if e["kind"] == "donation"]
    repeated = (len(amounts) - len(set(amounts))) / len(amounts) if amounts else 0.0
    return gap_features(times) | {
        "repeated_amount_share": repeated,
        "campaign_count": float(len({e["campaign"] for e in events})),
        "ua_automation": float(kind == "automation"),
        "ua_unknown": float(kind == "unknown"),
    }


def load_model(path: Path, sha256: str) -> Model:
    """Read the model file. Raise ValueError when its SHA-256 is not the manifest value."""
    data = Path(path).read_bytes()
    if hashlib.sha256(data).hexdigest() != sha256:
        raise ValueError("The SHA-256 of the bot model file does not agree with the manifest")
    model: Model = json.loads(data)
    return model


def score(model: Model, features: dict[str, float]) -> float:
    """The bot probability of the logistic regression: scale, then the linear sum."""
    parts = zip(model["features"], model["mean"], model["scale"], model["coef"], strict=True)
    z = model["intercept"] + sum(c * (features[f] - m) / s for f, m, s, c in parts)
    return 1.0 / (1.0 + math.exp(-z)) if z >= 0 else math.exp(z) / (1.0 + math.exp(z))


def flag(model: Model, features: dict[str, float]) -> bool:
    """True when the moderator must look at the session. It never blocks anything."""
    return score(model, features) >= float(model["threshold"])

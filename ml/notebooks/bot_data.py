"""The synthetic event log of notebook 05: human sessions and bot sessions.

No real visitor and no real traffic is in the log. Each session type in TYPES gives:

- share: the part of all sessions.
- events: the number of events is events[0] + Poisson(events[1]), at most 120.
- gap: each session draws a base gap from uniform(gap[0], gap[1]) seconds. Each gap is
  base * exp(gap[2] * z), with z from a normal distribution. A small gap[2] gives a
  regular rhythm. A large gap[2] gives the irregular rhythm of a human.
- delay: True for a program at full speed. It sends each request after the answer to the
  previous one, so server_delay adds the answer time to each gap. One half of these sessions
  has no wait of its own (a base gap of 0).
- kinds: the probability of a click, a share and a donation for each event.
- switch: the probability that the generator selects a campaign from the full list for the
  next event. The selected campaign can equal the previous campaign. Humans go more to the
  popular campaigns. Bots select each campaign with the same probability.
- amounts: "human" draws each donation from the usual amounts. "fixed" draws one small
  amount for the session and uses it for each donation.
- agents: the user agent strings of the type.
"""

import numpy as np
import pandas as pd

CAMPAIGNS = [f"campaign-{i:02d}" for i in range(1, 13)]
POPULARITY = np.arange(len(CAMPAIGNS), 0, -1) / np.arange(len(CAMPAIGNS), 0, -1).sum()
KINDS = ["click", "share", "donation"]
HUMAN_AMOUNTS = ([10, 20, 30, 50, 100, 200, 500], [0.2, 0.25, 0.1, 0.25, 0.12, 0.05, 0.03])
BROWSERS = [
    "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) "
    "Chrome/131.0 Mobile Safari/537.36",
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 "
    "(KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0",
]
TOOLS = ["python-requests/2.32.3", "curl/8.11.0", "Go-http-client/2.0"]
TYPES = {
    "human browser": {"bot": 0, "share": 0.66, "events": (1, 4), "gap": (10, 40, 1.1),
        "kinds": (0.8, 0.1, 0.1), "switch": 0.3, "amounts": "human", "agents": BROWSERS},
    "fast human": {"bot": 0, "share": 0.12, "events": (2, 8), "gap": (2, 5, 0.8),
        "kinds": (0.9, 0.05, 0.05), "switch": 0.5, "amounts": "human", "agents": BROWSERS},
    "human, empty user agent": {"bot": 0, "share": 0.03, "events": (1, 4), "gap": (10, 40, 1.1),
        "kinds": (0.8, 0.1, 0.1), "switch": 0.3, "amounts": "human", "agents": [""]},
    "script": {"bot": 1, "share": 0.04, "events": (20, 30), "gap": (0.5, 2, 0.02),
        "kinds": (1.0, 0.0, 0.0), "switch": 1.0, "amounts": "fixed", "agents": TOOLS},
    "short fast script": {"bot": 1, "share": 0.02, "events": (4, 6), "gap": (0, 0.5, 0.02),
        "delay": True, "kinds": (1.0, 0.0, 0.0), "switch": 1.0, "amounts": "fixed",
        "agents": TOOLS + BROWSERS},
    "long fast script": {"bot": 1, "share": 0.02, "events": (20, 40), "gap": (0, 0.5, 0.02),
        "delay": True, "kinds": (1.0, 0.0, 0.0), "switch": 1.0, "amounts": "fixed",
        "agents": TOOLS + BROWSERS},
    "donation tester": {"bot": 1, "share": 0.03, "events": (5, 10), "gap": (2, 6, 0.1),
        "kinds": (0.2, 0.0, 0.8), "switch": 0.1, "amounts": "fixed",
        "agents": [BROWSERS[0].replace("Chrome/", "HeadlessChrome/")]},
    "click farm": {"bot": 1, "share": 0.05, "events": (10, 20), "gap": (2, 6, 0.25),
        "kinds": (0.6, 0.4, 0.0), "switch": 0.9, "amounts": "fixed", "agents": BROWSERS},
    "careful bot": {"bot": 1, "share": 0.03, "events": (3, 6), "gap": (6, 20, 0.6),
        "kinds": (0.6, 0.2, 0.2), "switch": 0.6, "amounts": "fixed", "agents": BROWSERS},
}  # fmt: skip
# The answer time of POST /events in seconds: the range of the median and of the sigma of
# log(gap) of a session. Measured on a local API; section 1 of notebook 05 gives the source.
DELAY_MEDIAN = (0.005, 0.05)
DELAY_SIGMA = (0.03, 0.64)
# The extra time of one slow request, for example a new connection or a cold start. Assumed.
SLOW_REQUEST = (0, 1)
START = 1_800_000_000.0  # A UNIX time in 2027. Sessions start in the 7 days after it.


def server_delay(n: int, rng: np.random.Generator) -> np.ndarray:
    """The answer times of n requests in sequence. One half of the sessions has a slow request."""
    delay = rng.uniform(*DELAY_MEDIAN) * np.exp(rng.uniform(*DELAY_SIGMA) * rng.standard_normal(n))
    if rng.random() < 0.5:
        delay[rng.integers(n)] += rng.uniform(*SLOW_REQUEST)
    return delay


def session_events(kind: dict, rng: np.random.Generator) -> pd.DataFrame:
    """The events of one session of the type kind, in time order."""
    n = min(kind["events"][0] + rng.poisson(kind["events"][1]), 120)
    low, high, sigma = kind["gap"]
    gaps = rng.uniform(low, high) * np.exp(sigma * rng.standard_normal(n - 1))
    if kind.get("delay"):
        gaps = gaps * rng.integers(0, 2) + server_delay(n - 1, rng)
    weights = POPULARITY if kind["bot"] == 0 else None
    campaigns = [rng.choice(CAMPAIGNS, p=weights)]
    for _ in range(n - 1):
        switch = rng.random() < kind["switch"]
        campaigns.append(rng.choice(CAMPAIGNS, p=weights) if switch else campaigns[-1])
    kinds = rng.choice(KINDS, n, p=kind["kinds"])
    fixed = rng.choice([5, 10])
    human = rng.choice(HUMAN_AMOUNTS[0], n, p=HUMAN_AMOUNTS[1])
    amounts = human if kind["amounts"] == "human" else np.full(n, fixed)
    return pd.DataFrame({
        "time": START + rng.uniform(0, 7 * 86400) + np.concatenate([[0], np.cumsum(gaps)]),
        "kind": kinds,
        "campaign": campaigns,
        "amount": np.where(kinds == "donation", amounts.astype(float), np.nan),
    })  # fmt: skip


def generate(sessions: int, seed: int) -> tuple[pd.DataFrame, pd.DataFrame]:
    """The sessions table (session, type, is_bot, user_agent) and the events table."""
    rng = np.random.default_rng(seed)
    names = list(TYPES)
    types = rng.choice(names, sessions, p=[TYPES[name]["share"] for name in names])
    rows, frames = [], []
    for session, name in enumerate(types):
        kind = TYPES[name]
        agent = str(rng.choice(kind["agents"]))
        rows.append({"session": session, "type": name, "is_bot": kind["bot"], "user_agent": agent})
        frames.append(session_events(kind, rng).assign(session=session))
    events = pd.concat(frames, ignore_index=True)
    return pd.DataFrame(rows), events[["session", "time", "kind", "campaign", "amount"]]

"""The search rule of the browse page (filterCampaigns in apps/web/lib/campaignFilter.ts)."""

import unicodedata


def normalize(text: str) -> str:
    """Lower case and without accents, so "cafe" finds "Café"."""
    decomposed = unicodedata.normalize("NFD", text)
    marks_removed = "".join(c for c in decomposed if not unicodedata.category(c).startswith("M"))
    return marks_removed.lower()


def matches(query: str, texts: list[str]) -> bool:
    """True when the query is empty, or when the joined texts contain the query."""
    needle = normalize(query.strip())
    return needle in normalize(" ".join(texts))

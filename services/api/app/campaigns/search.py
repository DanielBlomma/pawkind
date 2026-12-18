"""The search rule of the browse page (filterCampaigns in apps/web/lib/campaignFilter.ts)."""

import unicodedata

# The characters that JavaScript trim() removes. Python strip() keeps U+FEFF and removes others.
JS_TRIM_CHARS = (
    "\t\n\v\f\r \u00a0\u1680"
    + "".join(chr(code) for code in range(0x2000, 0x200B))
    + "\u2028\u2029\u202f\u205f\u3000\ufeff"
)


def normalize(text: str) -> str:
    """Lower case and without accents, so "cafe" finds "Café"."""
    decomposed = unicodedata.normalize("NFD", text)
    marks_removed = "".join(c for c in decomposed if not unicodedata.category(c).startswith("M"))
    return marks_removed.lower()


def matches(query: str, texts: list[str]) -> bool:
    """True when the query is empty, or when the joined texts contain the query."""
    needle = normalize(query.strip(JS_TRIM_CHARS))
    return needle in normalize(" ".join(texts))

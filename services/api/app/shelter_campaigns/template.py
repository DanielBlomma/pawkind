"""The draft of a new campaign from the fixed template of the prototype (#2132).

The texts are the same as CampaignDraft in apps/web/messages/en.json and ms.json. The draft has
only the facts of the shelter. A fact is a plain value: one pass puts the values in the template,
so a "{...}" in a fact stays text and is never a part of the template (#2135).
"""

import re
from decimal import Decimal

from app.campaigns.schemas import Locale
from app.shelter_campaigns.schemas import Parts, StoredFacts

TEMPLATES: dict[Locale, dict[str, str]] = {
    "en": {
        "title": "Help {animal_name}: {care_need}",
        "story": "{animal_name} is {species}.",
        "age": " Age: {age}.",
        "need": "The funding target is {target}. The money pays for: {care_need}",
    },
    "ms": {
        "title": "Bantu {animal_name}: {care_need}",
        "story": "{animal_name} ialah seekor {species}.",
        "age": " Umur: {age}.",
        "need": "Sasaran dana ialah {target}. Wang ini membayar untuk: {care_need}",
    },
}
SPECIES: dict[Locale, dict[str, str]] = {
    "en": {"cat": "a cat", "dog": "a dog", "other": "an animal"},
    "ms": {"cat": "kucing", "dog": "anjing", "other": "haiwan"},
}
FIELD = re.compile(r"\{(\w+)\}")


def money(amount: Decimal) -> str:
    """The same text as formatMoney of the web app: "RM 1,200" or "RM 1,234.50"."""
    cents = amount.quantize(Decimal("0.01"))
    return f"RM {int(cents):,}" if cents == cents.to_integral() else f"RM {cents:,.2f}"


def _fill(template: str, values: dict[str, str]) -> str:
    return FIELD.sub(lambda match: values[match.group(1)], template)


def make_draft(locale: Locale, facts: StoredFacts, texts: dict[str, str] | None = None) -> Parts:
    """The title, the story and the need. The age is in the story only when the shelter gave it.

    texts: another template with the same fields (the AI draft workflow of B-28 selects one).
    """
    texts = texts or TEMPLATES[locale]
    values = {
        "animal_name": facts.animal_name,
        "species": SPECIES[locale][facts.species],
        "age": facts.age,
        "care_need": facts.care_need,
        "target": money(facts.target),
    }
    story = texts["story"] + (texts["age"] if facts.age else "")
    return Parts(
        title=_fill(texts["title"], values),
        story=_fill(story, values),
        need=_fill(texts["need"], values),
    )

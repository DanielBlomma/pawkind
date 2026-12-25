"""The demo fixtures: the same demo data as the web prototype (apps/web/lib).

Each record has is_demo = true. Each id is a uuid5 of the fixture key, and the seed uses
merge, so a second run updates the same rows and adds no duplicates.
"""

import json
import uuid
from collections.abc import Iterator
from datetime import UTC, date, datetime, time, timedelta
from decimal import Decimal
from pathlib import Path
from typing import Any

from sqlalchemy.orm import Session

from app.db.base import Record
from app.db.models import (
    Animal,
    Campaign,
    DonationSimulation,
    MediaAsset,
    ProgressUpdate,
    Shelter,
    TeamMember,
)

FIXTURES = Path(__file__).with_name("demo_fixtures.json")
NAMESPACE = uuid.UUID("6f1c2b0e-3d4a-4b6e-9a51-2f0d7c8e9b13")
# The public list orders the campaigns by created_at. The seed gives each demo campaign a fixed
# time one second after the time of the campaign before it, so the list keeps the fixture sequence.
CAMPAIGNS_CREATED_AT = datetime(2026, 12, 1, tzinfo=UTC)
# The label "New" is for 7 days (B-73). These demo campaigns became public this number of days
# before the seed or the reset runs. The other published demo campaigns became public 14 days
# before, so each seed and each reset gives the same labels.
NEW_DEMO_CAMPAIGNS = {"rimau-eye-treatment": 1, "max-sterilisation": 2}
OLD_DEMO_DAYS = 14


def demo_id(kind: str, key: str) -> uuid.UUID:
    """The fixed id of a demo record, for example demo_id("campaign", "milo-vaccines")."""
    return uuid.uuid5(NAMESPACE, f"{kind}:{key}")


def load_fixtures() -> dict[str, Any]:
    data: dict[str, Any] = json.loads(FIXTURES.read_text(encoding="utf-8"))
    return data


def demo_published_at(item: dict[str, Any], now: datetime) -> datetime | None:
    """The published time of a demo campaign, or None when it is not published."""
    if item["status"] != "published":
        return None
    return now - timedelta(days=NEW_DEMO_CAMPAIGNS.get(item["slug"], OLD_DEMO_DAYS))


def _money(value: float | None) -> Decimal | None:
    return None if value is None else Decimal(str(value))


def _animal_records(item: dict[str, Any]) -> Iterator[Record]:
    shelter_id = demo_id("shelter", item["shelter"])
    animal_id = demo_id("animal", item["key"])
    yield Animal(
        id=animal_id,
        shelter_id=shelter_id,
        name=item["name"],
        species=item["species"],
        is_demo=True,
    )
    yield MediaAsset(
        id=demo_id("media", item["key"]),
        shelter_id=shelter_id,
        animal_id=animal_id,
        uri=item["image"],
        content_type="image/svg+xml",
        is_demo=True,
    )


def _campaign_records(item: dict[str, Any], index: int, now: datetime) -> Iterator[Record]:
    shelter_id = demo_id("shelter", item["shelter"])
    campaign_id = demo_id("campaign", item["slug"])
    yield Campaign(
        id=campaign_id,
        shelter_id=shelter_id,
        animal_id=demo_id("animal", item["animal"]),
        slug=item["slug"],
        status=item["status"],
        cause=item.get("cause"),
        name=item["name"],
        purpose=item.get("purpose"),
        verification=item.get("verification"),
        story=item.get("story"),
        target_amount=_money(item.get("target")),
        created_at=CAMPAIGNS_CREATED_AT + timedelta(seconds=index),
        published_at=demo_published_at(item, now),
        is_demo=True,
    )
    for update in item.get("updates", []):
        yield ProgressUpdate(
            id=demo_id("update", f"{item['slug']}:{update['date']}"),
            shelter_id=shelter_id,
            campaign_id=campaign_id,
            published_on=date.fromisoformat(update["date"]),
            text=update["text"],
            is_demo=True,
        )
    # The demo donations are the first records. The raised amount is their sum.
    for index, donation in enumerate(item.get("donations", [])):
        yield DonationSimulation(
            id=demo_id("donation", f"{item['slug']}:{index}"),
            shelter_id=shelter_id,
            campaign_id=campaign_id,
            amount=_money(donation["amount"]),
            created_at=datetime.combine(date.fromisoformat(donation["date"]), time(), UTC),
            is_demo=True,
        )


def demo_shelter_photo(item: dict[str, Any]) -> dict[str, Any]:
    """The values of the demo photo row of a fixture shelter. The e2e reset uses them (B-174)."""
    return {
        "id": demo_id("shelter-photo", item["slug"]),
        "shelter_id": demo_id("shelter", item["slug"]),
        "uri": item["photo"],
        "content_type": "image/jpeg",
        "created_at": CAMPAIGNS_CREATED_AT,
        "is_demo": True,
    }


def _shelter_records(item: dict[str, Any]) -> Iterator[Record]:
    """The shelter with its page (B-75): the about text, the photo and invented team persons.

    The photo is a file of the web (apps/web/public). Each demo person agrees to be shown and has
    no photo. The fixed old times keep the sequence, and a photo that a member uploads is newer.
    """
    shelter_id = demo_id("shelter", item["slug"])
    yield Shelter(
        id=shelter_id,
        slug=item["slug"],
        name=item["name"],
        location=item["location"],
        review_status="approved",
        about=item["about"],
        # The demo texts are in English and have no translation (B-148). A new seed also removes
        # the translation and the job of an earlier edit.
        about_locale="en",
        about_translation=None,
        about_job=None,
        is_demo=True,
    )
    yield MediaAsset(**demo_shelter_photo(item))
    for index, person in enumerate(item["team"]):
        yield TeamMember(
            id=demo_id("team", f"{item['slug']}:{person['key']}"),
            shelter_id=shelter_id,
            name=person["name"],
            role=person["role"],
            text=person["text"],
            locale="en",
            translation=None,
            translation_job=None,
            consent=True,
            created_at=CAMPAIGNS_CREATED_AT + timedelta(seconds=index),
            is_demo=True,
        )


def demo_records(fixtures: dict[str, Any], now: datetime) -> Iterator[Record]:
    """All demo records, parents before children."""
    for shelter in fixtures["shelters"]:
        yield from _shelter_records(shelter)
    for animal in fixtures["animals"]:
        yield from _animal_records(animal)
    for index, campaign in enumerate(fixtures["campaigns"]):
        yield from _campaign_records(campaign, index, now)


def seed(session: Session) -> None:
    """Add or update the demo records. The caller commits."""
    for record in demo_records(load_fixtures(), datetime.now(UTC)):
        session.merge(record)
        # Flush each record, so that a parent row exists before its children.
        session.flush()

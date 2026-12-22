"""Test campaigns of the B-26 e2e tests in the API database. Input: JSON on stdin.

"make": a complete campaign of the demo shelter with an animal image and one evidence record, in the given status.
Optional: "story" (the English story) and "photo" (the photo hash of B-33).
"drop": the campaign and each record that belongs to it.
"""

import json
import os
import sys

from sqlalchemy import create_engine, select, text
from sqlalchemy.orm import Session

from app.db.models import Animal, Campaign, Evidence, MediaAsset, Shelter

engine = create_engine(os.environ["DATABASE_URL"], hide_parameters=True)
data = json.load(sys.stdin)


def local(en: str) -> dict[str, str]:
    return {"en": en, "ms": f"{en} (ms)"}


def make() -> None:
    with Session(engine) as session, session.begin():
        shelter = session.scalar(select(Shelter.id).where(Shelter.slug == "paws-haven-kl"))
        animal = Animal(shelter_id=shelter, name="Tompok", species="cat")
        session.add(animal)
        session.flush()
        image = MediaAsset(shelter_id=shelter, animal_id=animal.id, uri="/demo/cat.svg", content_type="image/svg+xml")
        session.add(image)
        campaign = Campaign(
            shelter_id=shelter,
            animal_id=animal.id,
            slug=data["slug"],
            status=data["status"],
            cause="medical",
            name=local(data["name"]),
            purpose=local("Pays for an eye check."),
            verification=local("A vet letter (demo)"),
            story=local(data.get("story", "Tompok is a young cat.")),
            target_amount=300,
            photo_sha256=data.get("photo"),
        )
        session.add(campaign)
        session.flush()
        uri, kind = "demo/vet-letter.pdf", "application/pdf"
        session.add(Evidence(shelter_id=shelter, campaign_id=campaign.id, uri=uri, content_type=kind))


def drop() -> None:
    target = "(SELECT id FROM campaigns WHERE slug = :slug)"
    events = f"SELECT id FROM audit_events WHERE target_id IN {target}"
    with engine.begin() as connection:
        for sql in (
            f"DELETE FROM decision_reasons WHERE audit_event_id IN ({events})",
            f"DELETE FROM audit_events WHERE target_id IN {target}",
            f"DELETE FROM campaign_reports WHERE campaign_id IN {target}",
            f"DELETE FROM evidence WHERE campaign_id IN {target}",
        ):
            connection.execute(text(sql), data)
        sql = "DELETE FROM campaigns WHERE slug = :slug RETURNING animal_id"
        animal = connection.execute(text(sql), data).scalar_one()
        for table in ("media_assets WHERE animal_id", "animals WHERE id"):
            connection.execute(text(f"DELETE FROM {table} = :id"), {"id": animal})


{"make": make, "drop": drop}[sys.argv[1]]()

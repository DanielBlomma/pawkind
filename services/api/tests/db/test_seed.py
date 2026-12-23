import os
import subprocess
import sys
from decimal import Decimal

from sqlalchemy import URL, Engine, func, select
from sqlalchemy.orm import Session

import app.db.models  # noqa: F401  (registers the tables)
from app.db.base import Base
from app.db.models import Animal, Campaign, MediaAsset, ProgressUpdate, Shelter, TeamMember
from app.seed import demo_id, load_fixtures
from tests.conftest import API_DIR


def run_seed_command(url: URL) -> None:
    env = {**os.environ, "DATABASE_URL": url.render_as_string(False)}
    subprocess.run([sys.executable, "-m", "app.seed"], cwd=API_DIR, env=env, check=True)


def count(session: Session, model: type[Base]) -> int:
    return session.scalar(select(func.count()).select_from(model)) or 0


def test_the_seed_command_two_times_adds_each_demo_record_one_time(
    migrated_db: URL, engine: Engine
) -> None:
    run_seed_command(migrated_db)
    run_seed_command(migrated_db)

    with Session(engine) as session:
        # The web prototype has 4 shelters, 10 animals, 10 campaigns and 10 progress updates.
        assert count(session, Shelter) == 4
        assert count(session, Animal) == 10
        assert count(session, MediaAsset) == 14  # 10 animal images and 4 shelter photos (B-75).
        assert count(session, TeamMember) == 10  # B-75: 2 or 3 invented persons per shelter.
        assert count(session, Campaign) == 10
        assert count(session, ProgressUpdate) == 10
        for table in Base.metadata.tables.values():
            not_demo = select(func.count()).select_from(table).where(~table.c.is_demo)
            assert session.scalar(not_demo) == 0, table.name


def test_the_seed_keeps_the_fixture_values_links_and_statuses(
    migrated_db: URL, engine: Engine
) -> None:
    run_seed_command(migrated_db)

    with Session(engine) as session:
        campaigns = {c.slug: c for c in session.scalars(select(Campaign))}
        animals = {a.id: a for a in session.scalars(select(Animal))}
        shelters = {s.id: s for s in session.scalars(select(Shelter))}

    milo = campaigns["milo-vaccines"]
    assert milo.name == {"en": "Vaccines for Milo", "ms": "Vaksin untuk Milo"}
    assert (milo.target_amount, milo.raised_amount) == (Decimal("500.00"), Decimal("120.00"))
    assert milo.cause == "medical"
    assert shelters[milo.shelter_id].slug == "paws-haven-kl"
    assert animals[milo.animal_id].name == "Milo"

    statuses = {slug: c.status for slug, c in campaigns.items()}
    assert statuses.pop("tompok-skin-treatment") == "draft"
    assert statuses.pop("gebu-dental-care") == "in_review"
    assert set(statuses.values()) == {"published"}

    for fixture in load_fixtures()["campaigns"]:
        campaign = campaigns[fixture["slug"]]
        assert campaign.id == demo_id("campaign", fixture["slug"])
        assert campaign.name == fixture["name"]
        assert campaign.story == fixture.get("story")
        assert campaign.shelter_id == demo_id("shelter", fixture["shelter"])
        # The animal of a campaign belongs to the same shelter as the campaign.
        assert animals[campaign.animal_id].shelter_id == campaign.shelter_id

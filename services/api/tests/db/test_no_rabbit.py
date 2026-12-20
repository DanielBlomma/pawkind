"""B-77: PawKind is for dogs and cats only (#2742). A database with the old rabbit demo rows has
no rabbit after the deploy step (migrate and seed) and the reset command.
"""

from sqlalchemy import URL, Engine, func, select, text, update
from sqlalchemy.orm import Session

import app.db.models  # noqa: F401  (registers the tables)
from app.db.base import Base
from app.db.models import Animal, Campaign, MediaAsset
from app.seed import demo_id
from tests.db.test_reset import run_reset_command
from tests.db.test_seed import run_seed_command

OLD = {"coco": "coco-food", "putih": "putih-food", "gebu": "gebu-dental-care"}


def add_old_rabbits(engine: Engine) -> None:
    """The rows of the three rabbits, as the seed before B-77 made them."""
    with Session(engine) as session, session.begin():
        for key, slug in OLD.items():
            animal = demo_id("animal", key)
            session.execute(update(Animal).where(Animal.id == animal).values(species="rabbit"))
            media = update(MediaAsset).where(MediaAsset.animal_id == animal)
            session.execute(media.values(uri="/demo/rabbit.svg"))
            story = {"en": f"{key} is a rabbit.", "ms": f"{key} ialah seekor arnab."}
            campaign = update(Campaign).where(Campaign.id == demo_id("campaign", slug))
            session.execute(campaign.values(story=story))


def rabbit_rows(session: Session) -> dict[str, int]:
    """The number of rows of each table with "rabbit" or "arnab" in any column."""
    found = {}
    for table in Base.metadata.sorted_tables:
        query = f"SELECT count(*) FROM {table.name} t WHERE t::text ~* '(rabbit|arnab)'"
        found[table.name] = session.scalar(text(query)) or 0
    return found


def test_the_deploy_seed_and_the_reset_leave_no_rabbit(migrated_db: URL, engine: Engine) -> None:
    run_seed_command(migrated_db)
    add_old_rabbits(engine)
    with Session(engine) as session:
        assert sum(rabbit_rows(session).values()) == 9

    run_seed_command(migrated_db)  # The deploy runs migrate-and-seed.sh.
    run_reset_command(migrated_db)

    with Session(engine) as session:
        assert sum(rabbit_rows(session).values()) == 0
        species = session.scalars(select(Animal.species).distinct()).all()
        assert sorted(species) == ["cat", "dog"]
        published = select(func.count()).where(Campaign.status == "published")
        assert session.scalar(published) == 8

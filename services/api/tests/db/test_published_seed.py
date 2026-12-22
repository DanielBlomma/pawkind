"""B-73 T1: the seed and the reset give some demo campaigns the label "New" and some not."""

from datetime import UTC, datetime, timedelta

from alembic import command
from sqlalchemy import URL, Engine, select, update
from sqlalchemy.orm import Session

from app.db.models import Campaign
from tests.conftest import alembic_config
from tests.db.test_reset import run_reset_command
from tests.db.test_seed import run_seed_command

NEW = {"rimau-eye-treatment", "max-sterilisation"}
WEEK = timedelta(days=7)


def published(engine: Engine) -> dict[str, datetime | None]:
    with Session(engine) as session:
        return dict(session.execute(select(Campaign.slug, Campaign.published_at)).all())


def new_ones(engine: Engine) -> set[str]:
    now = datetime.now(UTC)
    return {slug for slug, at in published(engine).items() if at and now - at <= WEEK}


def test_the_seed_makes_some_demo_campaigns_new_and_some_not(
    migrated_db: URL, engine: Engine
) -> None:
    run_seed_command(migrated_db)
    times = published(engine)

    assert new_ones(engine) == NEW
    assert times.pop("tompok-skin-treatment") is None
    assert times.pop("gebu-dental-care") is None
    assert all(at is not None for at in times.values())
    assert len(times) - len(NEW) == 6


def test_the_reset_gives_the_new_demo_campaigns_their_time_again(
    migrated_db: URL, engine: Engine
) -> None:
    run_seed_command(migrated_db)
    with Session(engine) as session, session.begin():
        moved = Campaign.published_at - timedelta(days=8)
        session.execute(update(Campaign).where(Campaign.slug.in_(NEW)).values(published_at=moved))
    assert new_ones(engine) == set()

    run_reset_command(migrated_db)

    assert new_ones(engine) == NEW


def test_the_migration_gives_each_public_campaign_its_created_time(
    migrated_db: URL, engine: Engine
) -> None:
    run_seed_command(migrated_db)
    command.downgrade(alembic_config(migrated_db), "0008")
    command.upgrade(alembic_config(migrated_db), "head")

    with Session(engine) as session:
        rows = session.execute(select(Campaign.status, Campaign.created_at, Campaign.published_at))
        for status, created_at, published_at in rows:
            assert published_at == (created_at if status == "published" else None)


def test_the_reset_keeps_the_time_of_a_rejected_demo_campaign(
    migrated_db: URL, engine: Engine
) -> None:
    run_seed_command(migrated_db)
    with Session(engine) as session, session.begin():
        rimau = Campaign.slug == "rimau-eye-treatment"
        session.execute(update(Campaign).where(rimau).values(status="rejected"))
    before = published(engine)["rimau-eye-treatment"]

    run_reset_command(migrated_db)

    assert published(engine)["rimau-eye-treatment"] == before


def test_the_database_sets_the_time_when_an_old_api_publishes(
    migrated_db: URL, engine: Engine
) -> None:
    """The old API approves without published_at in the interval of a deploy."""
    run_seed_command(migrated_db)
    with Session(engine) as session, session.begin():
        gebu = Campaign.slug == "gebu-dental-care"
        session.execute(update(Campaign).where(gebu).values(status="published"))

    assert new_ones(engine) == NEW | {"gebu-dental-care"}


def test_each_reset_gives_the_fixed_b73_ages_again(migrated_db: URL, engine: Engine) -> None:
    """B-113 K3: two resets in sequence give each seed campaign its fixed age again."""
    days = {"rimau-eye-treatment": 1, "max-sterilisation": 2}
    unpublished = {"tompok-skin-treatment", "gebu-dental-care"}
    run_seed_command(migrated_db)
    for _ in range(2):
        start = datetime.now(UTC)
        run_reset_command(migrated_db)
        end = datetime.now(UTC)
        times = published(engine)
        assert len(times) == 10
        for slug, at in times.items():
            if slug in unpublished:
                assert at is None, slug
            else:
                age = timedelta(days=days.get(slug, 14))
                assert at is not None and start - age <= at <= end - age, (slug, at)

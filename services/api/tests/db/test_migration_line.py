"""B-112: the migrations are one straight line with one head (0010 after the visit events 0009)."""

from alembic import command
from alembic.script import ScriptDirectory
from sqlalchemy import URL, create_engine, inspect, text

from tests.conftest import alembic_config

TRIGGER = text("SELECT count(*) FROM pg_trigger WHERE tgname = 'campaigns_published_at'")


def schema(url: URL) -> tuple[bool, bool, bool]:
    """Give (visit_events exists, campaigns.published_at exists, the trigger exists)."""
    engine = create_engine(url)
    try:
        found = inspect(engine)
        columns = {c["name"] for c in found.get_columns("campaigns")}
        with engine.connect() as connection:
            trigger = connection.scalar(TRIGGER) == 1
        return found.has_table("visit_events"), "published_at" in columns, trigger
    finally:
        engine.dispose()


def test_alembic_has_one_head() -> None:
    script = ScriptDirectory.from_config(alembic_config(URL.create("postgresql")))
    assert len(script.get_heads()) == 1
    assert script.get_revision("0010").down_revision == "0009"


def test_upgrade_head_on_an_empty_database(empty_db: URL) -> None:
    command.upgrade(alembic_config(empty_db), "head")

    assert schema(empty_db) == (True, True, True)


def test_upgrade_head_from_the_visit_events_0009(empty_db: URL) -> None:
    config = alembic_config(empty_db)
    command.upgrade(config, "0009")
    assert schema(empty_db) == (True, False, False)

    command.upgrade(config, "head")

    assert schema(empty_db) == (True, True, True)


def test_downgrade_one_step_and_upgrade_again(empty_db: URL) -> None:
    config = alembic_config(empty_db)
    command.upgrade(config, "0010")

    command.downgrade(config, "-1")
    assert schema(empty_db) == (True, False, False)
    command.upgrade(config, "0010")

    assert schema(empty_db) == (True, True, True)

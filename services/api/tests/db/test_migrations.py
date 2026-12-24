from alembic import command
from alembic.autogenerate import compare_metadata
from alembic.migration import MigrationContext
from sqlalchemy import URL, Engine, create_engine, inspect

import app.db.models  # noqa: F401  (registers the tables)
from app.db.base import Base
from tests.conftest import alembic_config

P0_TABLES = {
    "shelters",
    "members",
    "animals",
    "campaigns",
    "media_assets",
    "evidence",
    "campaign_revisions",
    "donation_simulations",
    "sponsor_preferences",
    "progress_updates",
    "model_results",
    "workflow_runs",
    "audit_events",
}
LOGIN_TABLES = {"moderators", "login_sessions"}  # B-19
REVIEW_TABLES = {"decision_reasons", "campaign_reports"}  # B-26
LIMIT_TABLES = {"rate_limit_counts"}  # B-33
EVENT_TABLES = {"visit_events"}  # B-72
DONOR_TABLES = {"donors", "donor_follows"}  # B-119
PAGE_TABLES = {"team_members"}  # B-75
APP_TABLES = (
    P0_TABLES
    | LOGIN_TABLES
    | REVIEW_TABLES
    | LIMIT_TABLES
    | EVENT_TABLES
    | DONOR_TABLES
    | PAGE_TABLES
)


def table_names(url: URL) -> set[str]:
    engine = create_engine(url)
    try:
        return set(inspect(engine).get_table_names())
    finally:
        engine.dispose()


def test_upgrade_downgrade_and_upgrade_again_on_an_empty_database(empty_db: URL) -> None:
    config = alembic_config(empty_db)
    assert table_names(empty_db) == set()

    command.upgrade(config, "head")
    assert table_names(empty_db) == APP_TABLES | {"alembic_version"}

    command.downgrade(config, "base")
    assert table_names(empty_db) == {"alembic_version"}

    command.upgrade(config, "head")
    assert table_names(empty_db) == APP_TABLES | {"alembic_version"}


def test_the_models_and_the_migrations_agree(engine: Engine) -> None:
    assert set(Base.metadata.tables) == APP_TABLES
    with engine.connect() as connection:
        context = MigrationContext.configure(connection)
        assert compare_metadata(context, Base.metadata) == []

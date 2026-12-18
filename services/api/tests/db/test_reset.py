import os
import subprocess
import sys
import uuid
from decimal import Decimal

from sqlalchemy import URL, Engine, func, select
from sqlalchemy.orm import Session

from app.db.base import Base
from app.db.models import Campaign, DonationSimulation, SponsorPreference
from app.seed import demo_id
from tests.conftest import API_DIR
from tests.db.test_seed import run_seed_command


def run_reset_command(url: URL) -> str:
    env = {**os.environ, "DATABASE_URL": url.render_as_string(False)}
    command = [sys.executable, "-m", "app.seed.reset"]
    done = subprocess.run(command, cwd=API_DIR, env=env, check=True, capture_output=True)
    return done.stdout.decode()


def add_session_records(engine: Engine) -> None:
    """Records as the prototype adds them (is_demo false), and one demo sponsorship."""
    milo = demo_id("campaign", "milo-vaccines")
    with Session(engine) as session, session.begin():
        shelter_id = session.get_one(Campaign, milo).shelter_id
        session.add(
            DonationSimulation(
                shelter_id=shelter_id,
                campaign_id=milo,
                amount=Decimal(25),
                idempotency_key=uuid.uuid4(),
            )
        )
        session.add(
            SponsorPreference(
                amount=Decimal(500), campaign_ids=[milo], idempotency_key=uuid.uuid4()
            )
        )
        session.add(SponsorPreference(amount=Decimal(100), campaign_ids=[milo], is_demo=True))


def counts(engine: Engine) -> dict[str, int]:
    with Session(engine) as session:
        tables = Base.metadata.sorted_tables
        return {t.name: session.scalar(select(func.count()).select_from(t)) or 0 for t in tables}


def raised(engine: Engine) -> Decimal:
    with Session(engine) as session:
        return session.get_one(Campaign, demo_id("campaign", "milo-vaccines")).raised_amount


def test_the_reset_deletes_only_the_records_of_the_prototype(
    migrated_db: URL, engine: Engine
) -> None:
    run_seed_command(migrated_db)
    add_session_records(engine)
    before = counts(engine)
    assert raised(engine) == Decimal("145.00")

    output = run_reset_command(migrated_db)

    assert output == "Deleted 1 simulated donations and 1 simulated sponsorships.\n"
    after = counts(engine)
    assert after["donation_simulations"] == before["donation_simulations"] - 1
    assert after["sponsor_preferences"] == before["sponsor_preferences"] - 1 == 1
    other = {name for name in before if name not in ("donation_simulations", "sponsor_preferences")}
    assert {name: after[name] for name in other} == {name: before[name] for name in other}
    with Session(engine) as session:
        for model in (DonationSimulation, SponsorPreference):
            not_demo = select(func.count()).select_from(model).where(~model.is_demo)
            assert session.scalar(not_demo) == 0
    assert raised(engine) == Decimal("120.00")

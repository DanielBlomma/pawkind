import os
import subprocess
import sys
import uuid
from decimal import Decimal

from sqlalchemy import URL, Engine, func, select
from sqlalchemy.orm import Session

from app.db.base import Base
from app.db.models import Campaign, DonationSimulation, Donor, DonorFollow, SponsorPreference
from app.seed import demo_id
from tests.conftest import API_DIR
from tests.db.test_seed import run_seed_command


def run_reset_command(url: URL) -> str:
    env = {**os.environ, "DATABASE_URL": url.render_as_string(False)}
    command = [sys.executable, "-m", "app.seed.reset"]
    done = subprocess.run(command, cwd=API_DIR, env=env, check=True, capture_output=True)
    return done.stdout.decode()


def add_donation(session: Session, slug: str, amount: int) -> None:
    """A donation as the prototype records it (is_demo false)."""
    campaign = session.get_one(Campaign, demo_id("campaign", slug))
    session.add(
        DonationSimulation(
            shelter_id=campaign.shelter_id,
            campaign_id=campaign.id,
            amount=Decimal(amount),
            idempotency_key=uuid.uuid4(),
        )
    )


def add_session_records(engine: Engine) -> None:
    """Records as the prototype adds them (is_demo false) on two campaigns of two shelters,
    and one demo sponsorship."""
    milo = demo_id("campaign", "milo-vaccines")
    with Session(engine) as session, session.begin():
        add_donation(session, "milo-vaccines", 25)
        add_donation(session, "bella-leg-surgery", 40)
        add_donation(session, "bella-leg-surgery", 10)
        session.add(
            SponsorPreference(
                amount=Decimal(500), campaign_ids=[milo], idempotency_key=uuid.uuid4()
            )
        )
        session.add(SponsorPreference(amount=Decimal(100), campaign_ids=[milo], is_demo=True))
        # B-119: a donor account of a test person, with a follow.
        donor = Donor(email="test.person@example.com", password_hash="x")
        session.add(donor)
        session.flush()
        session.add(DonorFollow(donor_id=donor.id, campaign_id=milo))


def counts(engine: Engine) -> dict[str, int]:
    with Session(engine) as session:
        tables = Base.metadata.sorted_tables
        return {t.name: session.scalar(select(func.count()).select_from(t)) or 0 for t in tables}


def raised(engine: Engine) -> dict[str, Decimal]:
    """The raised amount of each campaign, by slug."""
    with Session(engine) as session:
        return {c.slug: c.raised_amount for c in session.scalars(select(Campaign))}


def demo_donations(engine: Engine) -> list[tuple[uuid.UUID, Decimal]]:
    with Session(engine) as session:
        query = select(DonationSimulation).where(DonationSimulation.is_demo)
        return sorted((d.id, d.amount) for d in session.scalars(query))


def test_the_reset_deletes_only_the_records_of_the_prototype(
    migrated_db: URL, engine: Engine
) -> None:
    run_seed_command(migrated_db)
    seed_raised = raised(engine)
    seed_donations = demo_donations(engine)
    add_session_records(engine)
    before = counts(engine)
    session_raised = raised(engine)
    assert session_raised["milo-vaccines"] == seed_raised["milo-vaccines"] + 25
    assert session_raised["bella-leg-surgery"] == seed_raised["bella-leg-surgery"] + 50

    output = run_reset_command(migrated_db)

    assert output == "Deleted 3 simulated donations and 1 simulated sponsorships.\n"
    after = counts(engine)
    assert after["donation_simulations"] == before["donation_simulations"] - 3
    assert after["sponsor_preferences"] == before["sponsor_preferences"] - 1 == 1
    assert (before["donors"], before["donor_follows"]) == (1, 1)
    assert (after["donors"], after["donor_follows"]) == (0, 0)
    changed = ("donation_simulations", "sponsor_preferences", "donors", "donor_follows")
    other = {name for name in before if name not in changed}
    assert {name: after[name] for name in other} == {name: before[name] for name in other}
    with Session(engine) as session:
        for model in (DonationSimulation, SponsorPreference):
            not_demo = select(func.count()).select_from(model).where(~model.is_demo)
            assert session.scalar(not_demo) == 0
    assert raised(engine) == seed_raised
    assert seed_raised["milo-vaccines"] == Decimal("120.00")
    assert demo_donations(engine) == seed_donations != []

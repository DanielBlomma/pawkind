"""B-62: the moderator lists the shelters that wait for review and approves one with a command.

B-26: the command makes the same decision and AuditEvent as the review queue.
"""

from sqlalchemy import Engine, select
from sqlalchemy.orm import Session

from app.auth.accounts import make_account, make_shelter
from app.db.models import AuditEvent, Moderator, Shelter
from tests.test_auth_command import PASSWORD, Run, run  # noqa: F401  (run is a fixture)


def new_shelter(engine: Engine, name: str, email: str) -> str:
    with Session(engine) as session, session.begin():
        make_shelter(session, name, email, PASSWORD)
        return session.scalars(select(Shelter.slug).where(Shelter.name == name)).one()


MODERATOR = "moderator@pawkind.example"


def moderator(engine: Engine) -> None:
    with Session(engine) as session, session.begin():
        make_account(session, MODERATOR, PASSWORD, None)


def events(engine: Engine) -> list[tuple[str, str]]:
    query = select(AuditEvent.action, Moderator.email).join(
        Moderator, AuditEvent.actor_moderator_id == Moderator.id
    )
    with Session(engine) as session:
        return [(action, email) for action, email in session.execute(query)]


def status(engine: Engine, slug: str) -> str:
    with Session(engine) as session:
        return session.scalars(select(Shelter.review_status).where(Shelter.slug == slug)).one()


def test_the_moderator_approves_a_waiting_shelter(run: Run, engine: Engine) -> None:  # noqa: F811
    moderator(engine)
    assert run(["waiting"]) == (0, "No shelter waits for review.\n")
    first = new_shelter(engine, "Happy Tails Ipoh", "a@happy.example")
    second = new_shelter(engine, "Kucing Kita", "b@kucing.example")

    waiting = (
        f"{first}  Happy Tails Ipoh  a@happy.example\n{second}  Kucing Kita  b@kucing.example\n"
    )
    assert run(["waiting"]) == (0, waiting)
    approve = ["approve", "--shelter", first, "--moderator", MODERATOR.upper()]
    assert run(approve) == (0, f"The shelter {first} is approved.\n")
    assert events(engine) == [("shelter.approve", MODERATOR)]

    assert (status(engine, first), status(engine, second)) == ("approved", "waiting_for_review")
    assert run(["waiting"]) == (0, f"{second}  Kucing Kita  b@kucing.example\n")
    # A second approval is no decision: the shelter is not in the queue. It stays approved.
    assert run(approve) == (f"The shelter {first} does not wait for review.", "")
    assert (status(engine, first), len(events(engine))) == ("approved", 1)
    assert status(engine, "paws-haven-kl") == "approved"  # The seed shelters are approved.


def test_an_unknown_shelter_gives_an_error(run: Run, engine: Engine) -> None:  # noqa: F811
    slug = new_shelter(engine, "Happy Tails Ipoh", "a@happy.example")
    moderator(engine)

    unknown = ["approve", "--shelter", "no-such", "--moderator", MODERATOR]
    assert run(unknown) == ("No shelter has the id no-such.", "")
    assert run(["approve"])[0] == 2  # --shelter is required.
    assert run(["approve", "--shelter", slug])[0] == 2  # --moderator is required.


def test_only_a_moderator_account_can_approve(run: Run, engine: Engine) -> None:  # noqa: F811
    slug = new_shelter(engine, "Happy Tails Ipoh", "a@happy.example")

    for email in ("nobody@pawkind.example", "a@happy.example"):  # No account, and a member.
        approve = ["approve", "--shelter", slug, "--moderator", email]
        assert run(approve) == (f"No moderator has the email {email}.", "")
    assert (status(engine, slug), events(engine)) == ("waiting_for_review", [])

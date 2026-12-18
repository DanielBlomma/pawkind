"""B-62: the moderator lists the shelters that wait for review and approves one with a command."""

from sqlalchemy import Engine, select
from sqlalchemy.orm import Session

from app.auth.accounts import make_shelter
from app.db.models import Shelter
from tests.test_auth_command import PASSWORD, Run, run  # noqa: F401  (run is a fixture)


def new_shelter(engine: Engine, name: str, email: str) -> str:
    with Session(engine) as session, session.begin():
        make_shelter(session, name, email, PASSWORD)
        return session.scalars(select(Shelter.slug).where(Shelter.name == name)).one()


def status(engine: Engine, slug: str) -> str:
    with Session(engine) as session:
        return session.scalars(select(Shelter.review_status).where(Shelter.slug == slug)).one()


def test_the_moderator_approves_a_waiting_shelter(run: Run, engine: Engine) -> None:  # noqa: F811
    assert run(["waiting"]) == (0, "No shelter waits for review.\n")
    first = new_shelter(engine, "Happy Tails Ipoh", "a@happy.example")
    second = new_shelter(engine, "Kucing Kita", "b@kucing.example")

    waiting = (
        f"{first}  Happy Tails Ipoh  a@happy.example\n{second}  Kucing Kita  b@kucing.example\n"
    )
    assert run(["waiting"]) == (0, waiting)
    assert run(["approve", "--shelter", first]) == (0, f"The shelter {first} is approved.\n")

    assert (status(engine, first), status(engine, second)) == ("approved", "waiting_for_review")
    assert run(["waiting"]) == (0, f"{second}  Kucing Kita  b@kucing.example\n")
    assert run(["approve", "--shelter", first])[0] == 0  # It stays approved.
    assert status(engine, "paws-haven-kl") == "approved"  # The seed shelters are approved.


def test_an_unknown_shelter_gives_an_error(run: Run, engine: Engine) -> None:  # noqa: F811
    new_shelter(engine, "Happy Tails Ipoh", "a@happy.example")

    assert run(["approve", "--shelter", "no-such"]) == ("No shelter has the id no-such.", "")
    assert run(["approve"])[0] == 2  # --shelter is required.

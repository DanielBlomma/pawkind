"""B-19: the command that makes an account reads the password without echo and never shows it."""

from collections.abc import Callable

import pytest
from sqlalchemy import URL, Engine, select
from sqlalchemy.orm import Session

from app.auth import __main__ as command
from app.db.models import Member, Moderator
from app.seed import seed

PASSWORD = "correct horse battery staple"
MEMBER = ["member", "--shelter", "paws-haven-kl", "--email", " Staff@Paws.EXAMPLE "]
Run = Callable[..., tuple[int | str | None, str]]


@pytest.fixture
def run(
    engine: Engine,
    migrated_db: URL,
    monkeypatch: pytest.MonkeyPatch,
    capsys: pytest.CaptureFixture[str],
) -> Run:
    with Session(engine) as session, session.begin():
        seed(session)
    monkeypatch.setenv("DATABASE_URL", migrated_db.render_as_string(hide_password=False))

    def run(argv: list[str], *typed: str) -> tuple[int | str | None, str]:
        answers = iter(typed)
        monkeypatch.setattr(command, "getpass", lambda prompt: next(answers))
        try:
            command.main(argv)
            code: int | str | None = 0
        except SystemExit as exit:
            code = exit.code
        out, err = capsys.readouterr()
        assert PASSWORD not in out + err + str(code)
        return code, out + err

    return run


def test_the_command_makes_a_member_and_the_moderator(run: Run, engine: Engine) -> None:
    assert run(MEMBER, PASSWORD, PASSWORD) == (0, "The account staff@paws.example is ready.\n")
    moderator = ["moderator", "--email", "boss@pawkind.example"]
    assert run(moderator, PASSWORD, PASSWORD)[0] == 0

    with Session(engine) as session:
        member = session.scalars(select(Member)).one()
        hashes = [member.password_hash, session.scalars(select(Moderator)).one().password_hash]
    assert member.email == "staff@paws.example"
    assert all(h.startswith("$argon2id$") for h in hashes)


@pytest.mark.parametrize(
    ("argv", "typed", "error"),
    [
        (MEMBER, ["short"], "The password must have 12 characters or more."),
        (MEMBER, [PASSWORD, PASSWORD + "!"], "The two passwords are not the same."),
        (
            ["member", "--shelter", "no-such", "--email", "a@b.example"],
            [PASSWORD] * 2,
            "No shelter",
        ),
        (["moderator", "--email", "no-at-sign"], [], "Give a valid email."),
    ],
)
def test_the_command_refuses_a_wrong_input(
    run: Run, engine: Engine, argv: list[str], typed: list[str], error: str
) -> None:
    code, output = run(argv, *typed)

    assert isinstance(code, str) and code.startswith(error), (code, output)
    with Session(engine) as session:
        assert session.scalars(select(Member)).all() == []


def test_an_email_has_one_account_only(run: Run) -> None:
    assert run(MEMBER, PASSWORD, PASSWORD)[0] == 0
    again = ["moderator", "--email", "STAFF@paws.example"]

    assert (
        run(again, PASSWORD, PASSWORD)[0] == "An account with the email staff@paws.example exists."
    )

"""B-19: the command that makes an account reads the password without echo and never shows it."""

import threading
from collections.abc import Callable

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import URL, Engine, select
from sqlalchemy.orm import Session

from app.auth import __main__ as command
from app.auth.accounts import AccountError, make_account
from app.db.models import Member, Moderator
from app.db.session import get_session
from app.main import app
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
        (MEMBER, ["x" * 11], "The password must have 12 to 1024 characters."),
        (MEMBER, ["x" * 1025], "The password must have 12 to 1024 characters."),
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


def test_the_longest_password_of_the_command_can_log_in(run: Run, engine: Engine) -> None:
    longest = "x" * 1024
    assert run(MEMBER, longest, longest)[0] == 0

    client = TestClient(app, base_url="https://testserver")
    app.dependency_overrides[get_session] = lambda: Session(engine)
    try:
        response = client.post(
            "/auth/login", json={"email": "staff@paws.example", "password": longest}
        )
    finally:
        app.dependency_overrides.clear()
    assert response.status_code == 200


def test_two_transactions_cannot_make_two_accounts_with_one_email(engine: Engine) -> None:
    with Session(engine) as session, session.begin():
        seed(session)
    errors: list[Exception] = []

    def second() -> None:
        try:
            with Session(engine) as other, other.begin():
                make_account(other, "same@paws.example", PASSWORD, None)
        except AccountError as error:
            errors.append(error)

    with Session(engine) as first, first.begin():
        make_account(first, "same@paws.example", PASSWORD, "paws-haven-kl")
        thread = threading.Thread(target=second)
        thread.start()
        thread.join(timeout=1)
        assert thread.is_alive()  # The second transaction waits for the lock on the email.
    thread.join(timeout=10)

    assert [str(e) for e in errors] == ["An account with the email same@paws.example exists."]
    with Session(engine) as session:
        assert len(session.scalars(select(Member)).all()) == 1
        assert session.scalars(select(Moderator)).all() == []

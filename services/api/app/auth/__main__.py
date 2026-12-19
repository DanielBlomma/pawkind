"""Make a login account. The password is read without echo and is never in the output.

uv run python -m app.auth member --shelter SHELTER_ID --email EMAIL
uv run python -m app.auth moderator --email EMAIL
uv run python -m app.auth waiting
uv run python -m app.auth approve --shelter SHELTER_ID --moderator EMAIL
"""

import argparse
import sys
from getpass import getpass

from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.auth import review
from app.auth.accounts import AccountError, make_account
from app.auth.passwords import MAXIMUM_LENGTH, MINIMUM_LENGTH, normal_email
from app.db.settings import database_url


def arguments(argv: list[str] | None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        prog="python -m app.auth",
        description=__doc__,
        formatter_class=argparse.RawDescriptionHelpFormatter,
    )
    kinds = parser.add_subparsers(dest="kind", required=True)
    member = kinds.add_parser("member", help="a member of one shelter")
    member.add_argument("--shelter", required=True, help="the id (slug) of the shelter")
    member.add_argument("--email", required=True)
    moderator = kinds.add_parser("moderator", help="the moderator, with no shelter")
    moderator.add_argument("--email", required=True)
    kinds.add_parser("waiting", help="the shelters that wait for review")
    approve = kinds.add_parser("approve", help="approve a shelter, so that it can publish")
    approve.add_argument("--shelter", required=True, help="the id (slug) of the shelter")
    approve.add_argument("--moderator", required=True, help="the email of the moderator account")
    return parser.parse_args(argv)


def read_password() -> str:
    password = getpass("Password: ")
    if not MINIMUM_LENGTH <= len(password) <= MAXIMUM_LENGTH:
        sys.exit(f"The password must have {MINIMUM_LENGTH} to {MAXIMUM_LENGTH} characters.")
    if getpass("Type the password again: ") != password:
        sys.exit("The two passwords are not the same.")
    return password


def account(args: argparse.Namespace, session: Session) -> str:
    email = normal_email(args.email)
    if "@" not in email or "\x00" in email:
        sys.exit("Give a valid email.")
    make_account(session, email, read_password(), getattr(args, "shelter", None))
    return f"The account {email} is ready."


def waiting(args: argparse.Namespace, session: Session) -> str:
    rows = review.waiting(session)
    lines = [f"{slug}  {name}  {email}" for slug, name, email in rows]
    return "\n".join(lines) or "No shelter waits for review."


def approve(args: argparse.Namespace, session: Session) -> str:
    review.approve(session, args.shelter, args.moderator)
    return f"The shelter {args.shelter} is approved."


COMMANDS = {"member": account, "moderator": account, "waiting": waiting, "approve": approve}


def main(argv: list[str] | None = None) -> None:
    args = arguments(argv)
    engine = create_engine(database_url())
    try:
        with Session(engine) as session, session.begin():
            message = COMMANDS[args.kind](args, session)
    except AccountError as error:
        sys.exit(str(error))
    finally:
        engine.dispose()
    print(message)


if __name__ == "__main__":
    main()

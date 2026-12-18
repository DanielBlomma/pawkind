"""Make a login account. The password is read without echo and is never in the output.

uv run python -m app.auth member --shelter SHELTER_ID --email EMAIL
uv run python -m app.auth moderator --email EMAIL
"""

import argparse
import sys
from getpass import getpass

from sqlalchemy import create_engine
from sqlalchemy.orm import Session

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
    return parser.parse_args(argv)


def read_password() -> str:
    password = getpass("Password: ")
    if not MINIMUM_LENGTH <= len(password) <= MAXIMUM_LENGTH:
        sys.exit(f"The password must have {MINIMUM_LENGTH} to {MAXIMUM_LENGTH} characters.")
    if getpass("Type the password again: ") != password:
        sys.exit("The two passwords are not the same.")
    return password


def main(argv: list[str] | None = None) -> None:
    args = arguments(argv)
    email = normal_email(args.email)
    if "@" not in email or "\x00" in email:
        sys.exit("Give a valid email.")
    password = read_password()
    engine = create_engine(database_url())
    try:
        with Session(engine) as session, session.begin():
            make_account(session, email, password, getattr(args, "shelter", None))
    except AccountError as error:
        sys.exit(str(error))
    finally:
        engine.dispose()
    print(f"The account {email} is ready.")


if __name__ == "__main__":
    main()

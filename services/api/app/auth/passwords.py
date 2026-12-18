"""argon2 password hashes. The password itself never goes into the database or a log."""

from functools import cache

from argon2 import PasswordHasher
from argon2.exceptions import VerificationError

HASHER = PasswordHasher()
MINIMUM_LENGTH = 12
MAXIMUM_LENGTH = 1024  # The login refuses a longer password, so the command does too.


def hash_password(password: str) -> str:
    return HASHER.hash(password)


@cache
def dummy_hash() -> str:
    return HASHER.hash("no account has this password")


def verify(password_hash: str | None, password: str) -> bool:
    """True when the password agrees with the hash.

    Without a hash (an unknown email) it checks a dummy hash, so that the time is the same.
    """
    try:
        return HASHER.verify(password_hash or dummy_hash(), password) and bool(password_hash)
    except VerificationError:
        return False


def normal_email(email: str) -> str:
    """The form of an email in the database: no spaces at the ends, lower case."""
    return email.strip().lower()

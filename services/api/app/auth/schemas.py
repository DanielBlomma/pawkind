"""The bodies of the login endpoints. They give the OpenAPI schema."""

from typing import Annotated, Literal

from pydantic import AfterValidator, Field, StringConstraints, field_validator

from app.auth.passwords import MAXIMUM_LENGTH, MINIMUM_LENGTH, normal_email
from app.campaigns.schemas import Strict

Role = Literal["shelter_member", "moderator", "donor"]
ReviewStatus = Literal["waiting_for_review", "approved", "rejected"]


class LoginIn(Strict):
    email: str = Field(max_length=320)
    password: str = Field(max_length=MAXIMUM_LENGTH)


class Me(Strict):
    """The account of the session. It never has the password or the session token."""

    email: str
    role: Role
    # The slug of the shelter of a member. None for the moderator and a donor (B-119).
    shelter_id: str | None
    shelter_name: str | None
    shelter_place: str | None  # The place of the shelter (B-66), None before the member sets it.
    shelter_status: ReviewStatus | None  # A new shelter waits for review (B-62).
    # The moderator approves or rejects it (B-26). The reason of the rejection, else None.
    shelter_reason: str | None


def valid_email(value: str) -> str:
    """The normal form of an email: one @ with text on each side, and no spaces. Lower case can
    make it longer: check the length again.
    """
    email = normal_email(value)
    name, _, domain = email.partition("@")
    unusual = "@" in domain or "\x00" in email or any(c.isspace() for c in email)
    if not name or not domain or unusual or len(email) > 320:
        raise ValueError("Give a valid email")
    return email


class DonorSignupIn(Strict):
    """A donor account: only the email and the password (B-119, #2215)."""

    email: Annotated[str, AfterValidator(valid_email)] = Field(max_length=320)
    password: str = Field(min_length=MINIMUM_LENGTH, max_length=MAXIMUM_LENGTH)


class SignupIn(Strict):
    """A new shelter and its first member: only three fields (#2215)."""

    shelter_name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)] = Field(
        max_length=200
    )
    email: str = Field(max_length=320)
    password: str = Field(min_length=MINIMUM_LENGTH, max_length=MAXIMUM_LENGTH)

    @field_validator("shelter_name", "email")
    @classmethod
    def no_nul(cls, value: str) -> str:
        # PostgreSQL text cannot have a NUL character.
        if "\x00" in value:
            raise ValueError("NUL is not allowed")
        return value

    @field_validator("email")
    @classmethod
    def has_at(cls, value: str) -> str:
        """The normal form of the email. Lower case can make it longer: check the length again."""
        email = normal_email(value)
        if "@" not in email or len(email) > 320:
            raise ValueError("Give a valid email")
        return email

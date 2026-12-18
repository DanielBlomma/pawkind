"""The bodies of the login endpoints. They give the OpenAPI schema."""

from typing import Literal

from pydantic import Field

from app.auth.passwords import MAXIMUM_LENGTH
from app.campaigns.schemas import Strict

Role = Literal["shelter_member", "moderator"]


class LoginIn(Strict):
    email: str = Field(max_length=320)
    password: str = Field(max_length=MAXIMUM_LENGTH)


class Me(Strict):
    """The account of the session. It never has the password or the session token."""

    email: str
    role: Role
    shelter_id: str | None  # The slug of the shelter of a member. None for the moderator.

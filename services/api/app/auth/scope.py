"""The shared dependencies: the account of the request and the shelter scope of an endpoint."""

from typing import Annotated

from fastapi import Cookie, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from app.auth import sessions
from app.auth.schemas import Me
from app.db.session import get_session

# The open demo shelter dashboard reads this shelter without login (#2302, #2595).
DEMO_SHELTER = "paws-haven-kl"
READ_METHODS = frozenset({"GET", "HEAD"})


def current_me(
    session: Annotated[Session, Depends(get_session)],
    token: Annotated[str | None, Cookie(alias=sessions.COOKIE)] = None,
) -> Me | None:
    """The logged-in account, or None without a valid session cookie."""
    return sessions.me_of(session, token) if token else None


CurrentMe = Annotated[Me | None, Depends(current_me)]


def shelter_scope(shelter_id: str, request: Request, me: CurrentMe) -> str:
    """The shelter of the path, only when the logged-in member belongs to it.

    Exception: everyone can read (GET, HEAD) the demo shelter. Without login the answer is 401.
    A member of another shelter and the moderator get 403, also for an unknown shelter.
    A donor account (B-119) gets 403 on each shelter, also on the demo shelter.
    """
    if me is not None and me.shelter_id == shelter_id:
        return shelter_id
    if me is not None and me.role == "donor":
        raise HTTPException(status_code=403, detail="No access to this shelter")
    if shelter_id == DEMO_SHELTER and request.method in READ_METHODS:
        return shelter_id
    if me is None:
        raise HTTPException(status_code=401, detail="Login required")
    raise HTTPException(status_code=403, detail="No access to this shelter")


# Each endpoint with data of one shelter uses this dependency. See tests/api/isolation.py.
ShelterScope = Annotated[str, Depends(shelter_scope)]

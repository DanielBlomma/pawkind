"""The dependency of each moderator endpoint."""

import uuid
from typing import Annotated

from fastapi import Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth.scope import CurrentMe
from app.db.models import Moderator
from app.db.session import get_session


def moderator_only(me: CurrentMe, session: Annotated[Session, Depends(get_session)]) -> uuid.UUID:
    """The id of the logged-in moderator. No login gives 401, and each other role gets 403."""
    if me is None:
        raise HTTPException(status_code=401, detail="Login required")
    moderator = session.scalar(select(Moderator.id).where(Moderator.email == me.email))
    if me.role != "moderator" or moderator is None:
        raise HTTPException(status_code=403, detail="Moderator only")
    return moderator


# Each endpoint of /moderation uses this dependency. See tests/api/moderation_access.py.
ModeratorOnly = Annotated[uuid.UUID, Depends(moderator_only)]

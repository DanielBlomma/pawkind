"""The dependency of each /donor endpoint: a donor reads and changes only its own data."""

import uuid
from typing import Annotated

from fastapi import Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth.schemas import Me
from app.auth.scope import CurrentMe
from app.db.models import Donor
from app.db.session import get_session


def donor_of(session: Session, me: Me | None) -> uuid.UUID | None:
    """The id of the donor account of the login, or None for no login and each other role."""
    if me is None or me.role != "donor":
        return None
    return session.scalar(select(Donor.id).where(Donor.email == me.email))


def donor_only(me: CurrentMe, session: Annotated[Session, Depends(get_session)]) -> uuid.UUID:
    """The id of the logged-in donor. No login gives 401, and each other role gets 403."""
    if me is None:
        raise HTTPException(status_code=401, detail="Login required")
    donor = donor_of(session, me)
    if donor is None:
        raise HTTPException(status_code=403, detail="Donor only")
    return donor


# Each endpoint of /donor uses this dependency. See tests/api/test_donor_access.py.
DonorOnly = Annotated[uuid.UUID, Depends(donor_only)]

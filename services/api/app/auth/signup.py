"""The sign-up of a new shelter (B-62). See docs/authz.md."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.orm import Session

from app.auth import sessions
from app.auth.accounts import AccountError, make_shelter
from app.auth.schemas import Me, SignupIn
from app.campaigns.schemas import ErrorOut
from app.db.session import get_session

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post(
    "/signup",
    status_code=201,
    responses={409: {"model": ErrorOut, "description": "An account with this email exists."}},
)
def signup(
    body: SignupIn, response: Response, session: Annotated[Session, Depends(get_session)]
) -> Me:
    """Make a new shelter that waits for review, and its first member. The answer logs it in.

    The shelter cannot publish before the moderator approves it. An email has one account only.
    """
    email = body.email  # The schema gives the normal form.
    try:
        make_shelter(session, body.shelter_name, email, body.password)
    except AccountError:
        session.rollback()
        raise HTTPException(status_code=409, detail="An account with this email exists") from None
    account = sessions.find_account(session, email)
    assert account is not None
    sessions.set_cookie(response, sessions.start(session, account))
    return account.me

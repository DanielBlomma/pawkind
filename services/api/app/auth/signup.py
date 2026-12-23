"""The sign-up of a new shelter (B-62) and of a donor (B-119). See docs/authz.md."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlalchemy.orm import Session

from app import rate_limit
from app.auth import sessions
from app.auth.accounts import AccountError, make_donor, make_shelter
from app.auth.schemas import DonorSignupIn, Me, SignupIn
from app.campaigns.schemas import ErrorOut
from app.db.session import get_session

router = APIRouter(prefix="/auth", tags=["auth"])
SessionDep = Annotated[Session, Depends(get_session)]
TAKEN = "An account with this email exists"
RESPONSES: dict[int | str, dict[str, object]] = {
    409: {"model": ErrorOut, "description": "An account with this email exists."},
    429: {"model": ErrorOut, "description": "Too many sign-ups. See Retry-After."},
}


def log_in_new(session: Session, response: Response, email: str) -> Me:
    """Commit the new account and set the session cookie of it."""
    account = sessions.find_account(session, email)
    assert account is not None
    sessions.set_cookie(response, sessions.start(session, account))
    return account.me


@router.post("/signup", status_code=201, responses=RESPONSES)
def signup(body: SignupIn, request: Request, response: Response, session: SessionDep) -> Me:
    """Make a new shelter that waits for review, and its first member. The answer logs it in.

    The shelter cannot publish before the moderator approves it. An email has one account only.
    """
    rate_limit.check(session, request, "signup")
    email = body.email  # The schema gives the normal form.
    try:
        make_shelter(session, body.shelter_name, email, body.password)
    except AccountError:
        session.rollback()
        raise HTTPException(status_code=409, detail=TAKEN) from None
    return log_in_new(session, response, email)


@router.post("/donor-signup", status_code=201, responses=RESPONSES)
def donor_signup(
    body: DonorSignupIn, request: Request, response: Response, session: SessionDep
) -> Me:
    """Make a donor account with only an email and a password (B-119). The answer logs it in.

    The account is active at once, with no review. It has no shelter and no moderator rights.
    A receipt goes into it with POST /donor/claims. An email has one account only.
    """
    rate_limit.check(session, request, "signup")
    try:
        make_donor(session, body.email, body.password)
    except AccountError:
        session.rollback()
        raise HTTPException(status_code=409, detail=TAKEN) from None
    return log_in_new(session, response, body.email)

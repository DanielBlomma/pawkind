from typing import Annotated

from fastapi import APIRouter, Cookie, Depends, HTTPException, Response
from sqlalchemy.orm import Session

from app.auth import passwords, sessions
from app.auth.schemas import LoginIn, Me
from app.auth.scope import CurrentMe
from app.campaigns.schemas import ErrorOut
from app.db.session import get_session

router = APIRouter(prefix="/auth", tags=["auth"])
SessionDep = Annotated[Session, Depends(get_session)]
Token = Annotated[str | None, Cookie(alias=sessions.COOKIE)]


@router.post(
    "/login",
    responses={401: {"model": ErrorOut, "description": "Wrong email or password."}},
)
def login(body: LoginIn, response: Response, session: SessionDep) -> Me:
    """Log in a shelter member or the moderator. The answer sets the session cookie.

    A wrong email and a wrong password give the same 401, so that nobody learns which emails exist.
    """
    account = sessions.find_account(session, passwords.normal_email(body.email))
    # verify() also runs without an account, so that the time does not show if the email exists.
    agrees = passwords.verify(account.password_hash if account else None, body.password)
    if account is None or not agrees:
        raise HTTPException(status_code=401, detail="Wrong email or password")
    token = sessions.start(session, account)
    response.set_cookie(
        sessions.COOKIE,
        token,
        max_age=int(sessions.LIFETIME.total_seconds()),
        httponly=True,
        secure=True,
        samesite="lax",
    )
    return account.me


@router.post("/logout", status_code=204)
def logout(response: Response, session: SessionDep, token: Token = None) -> None:
    """End the session of the cookie and remove the cookie. Without a session it does the same."""
    if token:
        sessions.end(session, token)
    response.delete_cookie(sessions.COOKIE, httponly=True, secure=True, samesite="lax")


@router.get(
    "/me",
    responses={401: {"model": ErrorOut, "description": "No valid session cookie."}},
)
def who_am_i(me: CurrentMe) -> Me:
    """The logged-in account."""
    if me is None:
        raise HTTPException(status_code=401, detail="Not logged in")
    return me

"""Rate limits of the endpoints that need no login (B-33). See docs/abuse-controls.md.

Each limit counts the requests of one client in a fixed time window. The counts are in
PostgreSQL, so that a restart or a second instance of the API keeps them.
"""

import hashlib
import hmac
import ipaddress
import math
import os
import uuid
from dataclasses import dataclass
from datetime import timedelta

from fastapi import HTTPException, Request
from sqlalchemy import case, delete, func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.db.models import RateLimitCount


@dataclass(frozen=True)
class Limit:
    count: int
    seconds: int


# All limits in one place. docs/abuse-controls.md gives the reason of each value.
LIMITS = {
    "login": Limit(30, 15 * 60),  # per client address
    "login_email": Limit(10, 15 * 60),  # per email, so that nobody tries many passwords
    "signup": Limit(10, 60 * 60),
    "donation": Limit(60, 10 * 60),
    "report": Limit(20, 60 * 60),
}
# A test configuration multiplies each count (the e2e run sends all requests from one address).
FACTOR = int(os.environ.get("RATE_LIMIT_FACTOR", "1"))


def check(session: Session, request: Request, name: str, email: str | None = None) -> None:
    """Count the request of the client, or raise 429 when a limit is full.

    Call it before the endpoint reads or writes data. It commits the count, so a failed login
    also counts. A refused request adds no count, and its Retry-After is the longest wait.
    """
    buckets = [(name, client_address(request))]
    if email is not None:
        buckets.append(("login_email", email))
    # The same order in each request, so that two requests never wait for each other in a cycle.
    waits = [count(session, limit, key) for limit, key in sorted(buckets)]
    refused = [wait for wait in waits if wait is not None]
    if refused:
        session.rollback()
        headers = {"Retry-After": str(max(refused))}
        raise HTTPException(status_code=429, detail="Too many requests", headers=headers)
    session.commit()
    delete_expired(session)


def count(session: Session, name: str, key: str) -> int | None:
    """Add one to the count of the client. Give the seconds to wait when it is above the limit."""
    limit = LIMITS[name]
    bucket = hashlib.sha256(f"{name}\n{key}".encode()).hexdigest()
    now = func.now()
    end = now + timedelta(seconds=limit.seconds)
    expired = RateLimitCount.expires_at <= now
    query = (
        insert(RateLimitCount)
        .values(id=uuid.uuid4(), bucket=bucket, hits=1, expires_at=end)
        .on_conflict_do_update(
            index_elements=[RateLimitCount.bucket],
            set_={
                "hits": case((expired, 1), else_=RateLimitCount.hits + 1),
                "expires_at": case((expired, end), else_=RateLimitCount.expires_at),
            },
        )
        .returning(RateLimitCount.hits, func.extract("epoch", RateLimitCount.expires_at - now))
    )
    hits, seconds = session.execute(query).one()
    if hits <= limit.count * FACTOR:
        return None
    return max(1, math.ceil(seconds))


def delete_expired(session: Session) -> None:
    """Delete some expired counts. It skips the locked rows, so it never waits."""
    old = select(RateLimitCount.id).where(RateLimitCount.expires_at <= func.now())
    old = old.limit(100).with_for_update(skip_locked=True)
    session.execute(delete(RateLimitCount).where(RateLimitCount.id.in_(old.scalar_subquery())))
    session.commit()


def client_address(request: Request) -> str:
    """The address of the client. Only the web server, with the shared proof, can give it.

    The web server sends X-Client-Address for a request of a browser (docs/abuse-controls.md).
    """
    proof = os.environ.get("WEB_SERVER_PROOF", "")
    sent = request.headers.get("X-Web-Server-Proof", "")
    forwarded = network(request.headers.get("X-Client-Address", ""))
    if proof and forwarded and hmac.compare_digest(sent.encode(), proof.encode()):
        return forwarded
    return direct_address(request)


def direct_address(request: Request) -> str:
    """The address of a client that calls the API directly.

    On Cloud Run (K_SERVICE is set), the socket address is the Google front end. The front end adds
    the address of the client as the last X-Forwarded-For entry; a client can write only the
    entries before it. Elsewhere the socket address is the client.
    """
    if os.environ.get("K_SERVICE"):
        entries = ",".join(request.headers.getlist("X-Forwarded-For")).split(",")
        last = network(entries[-1])
        if last:
            return last
    host = request.client.host if request.client else ""
    return network(host) or host


def network(text: str) -> str:
    """The address in a normal form, or "" for a text that is not an address.

    An IPv6 client can use each address of its /64 network, so the /64 network is the client.
    """
    try:
        address = ipaddress.ip_address(text.strip())
    except ValueError:
        return ""
    if address.version == 6:
        return str(ipaddress.ip_network(f"{address}/64", strict=False))
    return str(address)

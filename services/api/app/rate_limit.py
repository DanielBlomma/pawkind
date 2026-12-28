"""Rate limits of the public endpoints and of the shelter editor (B-33). See docs/abuse-controls.md.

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
from datetime import datetime, timedelta

from fastapi import HTTPException, Request
from sqlalchemy import delete, func, select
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
    "sponsorship": Limit(30, 60 * 60),  # Each record can have up to 50 campaigns (SR-02).
    "event": Limit(600, 60 * 60),  # Each visit event adds one row (SR-03).
    # The shelter editor (T3). A "_member" limit counts per logged-in member, the other per address.
    "campaign_new": Limit(30, 60 * 60),
    "campaign_new_member": Limit(10, 60 * 60),
    # The automatic save of the editor makes a revision after each pause in the typing (B-180).
    "campaign_revision": Limit(1800, 60 * 60),
    "campaign_revision_member": Limit(600, 60 * 60),
    "campaign_write": Limit(180, 60 * 60),
    "campaign_write_member": Limit(60, 60 * 60),
    "draft_start": Limit(
        30, 60 * 60
    ),  # Each start can make a Gemini job, and each call costs money.
    "draft_start_member": Limit(10, 60 * 60),
    "draft_read": Limit(360, 60 * 60),
    "draft_read_member": Limit(120, 60 * 60),
    # The Share kit (B-139). A read can start the one job of a campaign; a try again can run a
    # failed job again, and each run can call Gemini.
    "share_kit": Limit(360, 60 * 60),
    "share_kit_member": Limit(120, 60 * 60),
    "share_kit_retry": Limit(30, 60 * 60),
    "share_kit_retry_member": Limit(10, 60 * 60),
    # The photo upload (B-23): each upload decodes an image and adds a file to the bucket.
    "photo_upload": Limit(60, 60 * 60),
    "photo_upload_member": Limit(20, 60 * 60),
    # The evidence upload (B-156): the same work as a photo upload, or the check of a PDF.
    "evidence_upload": Limit(60, 60 * 60),
    "evidence_upload_member": Limit(20, 60 * 60),
    # The species suggestion (B-144): no login, and each request decodes a photo and runs the model.
    "species_suggestion": Limit(60, 60 * 60),
}
# A test configuration multiplies each count (the e2e run sends all requests from one address).
FACTOR = int(os.environ.get("RATE_LIMIT_FACTOR", "1"))


def check(
    session: Session,
    request: Request,
    name: str,
    email: str | None = None,
    member: str | None = None,
) -> None:
    """Count the request of the client, or raise 429 when a limit is full.

    member: the email of the logged-in member, counted in the limit "<name>_member".

    Call it before the endpoint reads or writes data. It commits the count, so a failed login
    also counts. A refused request adds no count, and its Retry-After is the longest wait.
    """
    keys = [(name, client_address(request))]
    if email is not None:
        keys.append(("login_email", email))
    if member is not None:
        keys.append((f"{name}_member", member))
    # The same order in each request, so that two requests never wait for each other in a cycle.
    rows = [(LIMITS[limit], locked_row(session, limit, key)) for limit, key in sorted(keys)]
    # The time after all locks: a request that waited for a lock sees the end of the window.
    now = session.scalar(select(func.clock_timestamp()))
    assert now is not None
    waits = [count(row, limit, now) for limit, row in rows]
    refused = [wait for wait in waits if wait is not None]
    if refused:
        session.rollback()
        headers = {"Retry-After": str(max(refused))}
        raise HTTPException(status_code=429, detail="Too many requests", headers=headers)
    session.commit()
    delete_expired(session)


def locked_row(session: Session, name: str, key: str) -> RateLimitCount:
    """The count of the client in this limit, locked until the commit. A new count is empty.

    Another request can delete an expired count between the insert and the lock. Then the row is
    absent, and the insert and the lock occur again.
    """
    bucket = hashlib.sha256(f"{name}\n{key}".encode()).hexdigest()
    query = select(RateLimitCount).where(RateLimitCount.bucket == bucket).with_for_update()
    row = None
    while row is None:
        insert_empty(session, bucket)
        row = session.scalars(query.execution_options(populate_existing=True)).one_or_none()
    return row


def insert_empty(session: Session, bucket: str) -> None:
    """Add an empty count for the bucket, when it has none."""
    empty = {"id": uuid.uuid4(), "bucket": bucket, "hits": 0, "expires_at": func.now()}
    session.execute(insert(RateLimitCount).values(**empty).on_conflict_do_nothing())


def count(row: RateLimitCount, limit: Limit, now: datetime) -> int | None:
    """Add one to the count. Give the seconds to wait when it is above the limit."""
    if row.expires_at <= now:
        row.hits, row.expires_at = 0, now + timedelta(seconds=limit.seconds)
    row.hits += 1
    if row.hits <= limit.count * FACTOR:
        return None
    return max(1, math.ceil((row.expires_at - now).total_seconds()))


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
    if address.version == 6 and address.ipv4_mapped:
        return str(address.ipv4_mapped)
    if address.version == 6:
        return str(ipaddress.ip_network(f"{address}/64", strict=False))
    return str(address)

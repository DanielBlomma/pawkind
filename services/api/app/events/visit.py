"""The anonymous part of a request that an event keeps: the session, the user agent class and
the salted hash of the IP address. The clear IP address and the full user agent stop here.
"""

import hashlib
import hmac
import os
import uuid
from dataclasses import dataclass
from decimal import Decimal

from fastapi import Request

from app.bot.predict import ua_class

SESSION_HEADER = "X-Visit-Session"
# The web server sends the IP address of the browser in this header, because the API only
# sees the web server.
IP_HEADER = "X-Visit-IP"


@dataclass(frozen=True)
class Visit:
    session_id: uuid.UUID
    ua_class: str
    ip_hash: str | None

    def event(self, kind: str, campaign: str, amount: Decimal | None = None) -> dict[str, object]:
        """The column values of one VisitEvent."""
        return {
            "session_id": self.session_id,
            "kind": kind,
            "campaign": campaign,
            "amount": amount,
            "ua_class": self.ua_class,
            "ip_hash": self.ip_hash,
        }


def ip_hash(ip: str | None) -> str | None:
    """HMAC-SHA256 of the IP address with EVENT_IP_SALT. None without a salt or an IP address,
    because a hash with no salt of an IPv4 address is easy to reverse.
    """
    salt = os.environ.get("EVENT_IP_SALT", "")
    if not salt or not ip:
        return None
    return hmac.new(salt.encode(), ip.encode(), hashlib.sha256).hexdigest()


def visit_of(request: Request) -> Visit | None:
    """The visit of the request, or None when it has no valid session id (then no event)."""
    try:
        session_id = uuid.UUID(request.headers.get(SESSION_HEADER, ""))
    except ValueError:
        return None
    peer = request.client.host if request.client else None
    ip = request.headers.get(IP_HEADER) or peer
    return Visit(session_id, ua_class(request.headers.get("User-Agent")), ip_hash(ip))

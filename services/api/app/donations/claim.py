"""The claim token of a donation without an account (B-119).

The browser makes a random token before the first request of a donation and keeps it in the
tab, never in a URL. The API keeps only a hash. Only that browser can put the receipt into a
donor account with POST /donor/claims. The Idempotency-Key cannot do it: it is in the URL of
the review page.
"""

import hashlib
import uuid


def claim_hash(token: uuid.UUID | None) -> uuid.UUID | None:
    """The first 128 bits of the sha256 of the token, as a uuid (the table keeps no text)."""
    if token is None:
        return None
    return uuid.UUID(bytes=hashlib.sha256(token.bytes).digest()[:16])

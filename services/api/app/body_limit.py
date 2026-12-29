"""The limit for the size of the request body, for all the routes (B-218).

Starlette puts an upload in a temporary file, and Cloud Run keeps /tmp in memory. Thus the API
refuses a body that is too large before it reads it, or stops at the limit when the request has no
Content-Length. The max_body_size of FastAPI does not agree with this: for a large Content-Length
it gives a text and not JSON, and a route that reads no body does its action before the answer.
"""

from fastapi import HTTPException
from fastapi.responses import JSONResponse
from starlette.datastructures import Headers
from starlette.types import ASGIApp, Message, Receive, Scope, Send

# The same value as maxBody of the web app (apps/web/lib/apiForward.ts).
MAX_BODY_BYTES = 6 * 1024 * 1024
BODY_TOO_LARGE = "Request too large: the maximum is 6 MB"


class BodyLimit:
    """Gives 413 for a larger body. The answer does not close the connection: Uvicorn then discards
    the data that the client still sends, and the client gets the answer.
    """

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        if int(Headers(scope=scope).get("content-length", 0)) > MAX_BODY_BYTES:
            await JSONResponse({"detail": BODY_TOO_LARGE}, 413)(scope, receive, send)
            return
        size = 0

        async def receive_limited() -> Message:
            nonlocal size
            message = await receive()
            size += len(message.get("body", b""))
            if size > MAX_BODY_BYTES:
                # The route reads the body, so the app makes the answer. The form parser closes its
                # temporary files.
                raise HTTPException(status_code=413, detail=BODY_TOO_LARGE)
            return message

        await self.app(scope, receive_limited, send)

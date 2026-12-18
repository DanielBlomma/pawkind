"""One entry of the history of a run. It has only codes and times, never the data of the job,
so that no secret from the data or from an exception message goes into the history."""

from datetime import UTC, datetime
from typing import Any

from workflows.model import Job
from workflows.tools import Toolbox


def now() -> datetime:
    return datetime.now(UTC)


def entry(job: Job, started: datetime, tools: Toolbox, error: str | None) -> dict[str, Any]:
    return {
        "node": job.node,
        "attempt": job.attempt,
        "started_at": started.isoformat(),
        "ended_at": now().isoformat(),
        "result": "ok" if error is None else "error",
        # The exception class name only, as in the error column.
        "error": error,
        "tools": list(tools.calls),
    }

"""The typed parts of a workflow: the job, the nodes and the workflow."""

import uuid
from collections.abc import Callable
from dataclasses import dataclass
from datetime import timedelta
from typing import Any

from sqlalchemy import Connection

from workflows.tools import Toolbox

# The durable state of a job. It must be JSON, because it goes into workflow_runs.data.
Data = dict[str, Any]


@dataclass(frozen=True)
class Job:
    id: uuid.UUID
    shelter_id: uuid.UUID
    kind: str
    # 1 for the first try. It also is the ownership token of the worker.
    attempt: int
    node: str
    data: Data


@dataclass(frozen=True)
class Node:
    """One step. It gets the job and the guard of the tools, and gives the new data.

    A worker can stop during a step, and the next worker then runs the step again.
    Thus a step must be safe to run again.
    """

    name: str
    step: Callable[[Job, Toolbox], Data]
    next: str | None
    # Optional: save the result of the step in another table. It runs in the transaction of the
    # checkpoint, only while the worker has the lease and before the deadline. When it raises, the
    # transaction rolls back (no checkpoint and no save), and the try fails.
    save: Callable[[Connection, Job], None] | None = None


@dataclass(frozen=True)
class Workflow:
    kind: str
    # The first node is the start.
    nodes: tuple[Node, ...]
    max_attempts: int
    # The time from the enqueue to the end of the run.
    deadline: timedelta
    retry_delay: timedelta
    # The allowlist: the names of the tools that the nodes can call. Only code sets it.
    tools: frozenset[str] = frozenset()

    def node(self, name: str) -> Node:
        return next(node for node in self.nodes if node.name == name)

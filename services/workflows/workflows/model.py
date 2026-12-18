"""The typed parts of a workflow: the job, the nodes and the workflow."""

import uuid
from collections.abc import Callable
from dataclasses import dataclass
from datetime import timedelta
from typing import Any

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
    """One step. It gets the job and gives the new data.

    A worker can stop during a step, and the next worker then runs the step again.
    Thus a step must be safe to run again.
    """

    name: str
    step: Callable[[Job], Data]
    next: str | None


@dataclass(frozen=True)
class Workflow:
    kind: str
    # The first node is the start.
    nodes: tuple[Node, ...]
    max_attempts: int
    # The time from the enqueue to the end of the run.
    deadline: timedelta
    retry_delay: timedelta

    def node(self, name: str) -> Node:
        return next(node for node in self.nodes if node.name == name)

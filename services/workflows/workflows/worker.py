"""The worker: it takes the next job and runs its nodes, with a checkpoint after each node."""

import time
from collections.abc import Mapping
from dataclasses import dataclass, replace
from datetime import timedelta
from typing import Any

from sqlalchemy import Engine

from workflows import claim, history, store
from workflows.model import Job, Node, Workflow
from workflows.tools import TOOLS, Tool, Toolbox, ToolRefused


class SaveFailed(Exception):
    """The save of a node failed. Its transaction rolled back, with the checkpoint."""

    def __init__(self, code: str) -> None:
        super().__init__(code)
        self.code = code


class Discarded(Exception):
    """The checkpoint did not keep the job here, so the save must roll back."""


def name_of(error: Exception) -> str:
    """The class name of the error, never its message, because a message can have a secret."""
    return type(error).__name__[:200]


@dataclass(frozen=True)
class Worker:
    engine: Engine
    workflows: Mapping[str, Workflow]
    # A node must end before the lease ends. Else another worker takes the job.
    lease: timedelta = timedelta(minutes=1)
    tools: Mapping[str, Tool] = TOOLS

    def run_forever(self, poll_seconds: float = 1.0) -> None:
        while True:
            if not self.run_once():
                time.sleep(poll_seconds)

    def run_once(self) -> bool:
        """Do the next job that is ready. False when no job is ready."""
        with self.engine.begin() as connection:
            row = claim.next_job(connection, list(self.workflows))
            if row is None:
                return False
            job = claim.start(connection, row, self.lease)
        if job is not None:
            self.run_job(job, self.workflows[job.kind])
        return True

    def run_job(self, job: Job, workflow: Workflow) -> None:
        name: str | None = job.node
        while name is not None:
            node = workflow.node(name)
            job = replace(job, node=name)
            tools = Toolbox(self.tools, workflow.tools)
            started = history.now()
            try:
                job = replace(job, data=node.step(job, tools))
            except Exception as error:
                # A refused tool call stops the job, because a new try gives the same refusal.
                stop = isinstance(error, ToolRefused)
                self.fail(job, workflow, history.entry(job, started, tools, name_of(error)), stop)
                return
            try:
                state = self.keep(job, node, history.entry(job, started, tools, None))
            except SaveFailed as error:
                self.fail(job, workflow, history.entry(job, started, tools, error.code), False)
                return
            if state != "running":
                return  # The job ended, or another worker has it now.
            name = node.next

    def fail(self, job: Job, workflow: Workflow, entry: dict[str, Any], stop: bool) -> None:
        with self.engine.begin() as connection:
            store.fail(connection, job, entry, workflow.retry_delay, stop)

    def keep(self, job: Job, node: Node, entry: dict[str, Any]) -> str | None:
        """The checkpoint after the node, and the save of the node in the same transaction.

        The save runs first, so that it locks its rows before the checkpoint checks the lease and
        the deadline at the time of the check. When the job does not continue or succeed here (it
        timed out, or another worker has it), the transaction rolls back with the save, and the
        checkpoint runs again without the save. An error of the save rolls back the checkpoint too,
        and gives SaveFailed. An error of the checkpoint itself (for example a lost database
        connection) stops the worker.
        """
        if node.save is None:
            with self.engine.begin() as connection:
                return store.checkpoint(connection, job, node.next, self.lease, entry)
        try:
            with self.engine.begin() as connection:
                try:
                    node.save(connection, job)
                except Exception as error:
                    raise SaveFailed(name_of(error)) from error
                state = store.checkpoint(connection, job, node.next, self.lease, entry)
                if state not in ("running", "succeeded"):
                    raise Discarded
        except Discarded:
            with self.engine.begin() as connection:
                return store.checkpoint(connection, job, node.next, self.lease, entry)
        return state

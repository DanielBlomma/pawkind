"""The worker: it takes the next job and runs its nodes, with a checkpoint after each node."""

import time
from collections.abc import Mapping
from dataclasses import dataclass, replace
from datetime import timedelta

from sqlalchemy import Engine

from workflows import claim, store
from workflows.model import Job, Workflow


@dataclass(frozen=True)
class Worker:
    engine: Engine
    workflows: Mapping[str, Workflow]
    # A node must end before the lease ends. Else another worker takes the job.
    lease: timedelta = timedelta(minutes=1)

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
        expired: bool | None = False
        while name is not None:
            if expired:
                self.end(job, "timed_out", "deadline")
                return
            node = workflow.node(name)
            job = replace(job, node=name)
            try:
                data = node.step(job)
            except Exception as error:
                with self.engine.begin() as connection:
                    store.fail(connection, job, type(error).__name__[:200], workflow.retry_delay)
                return
            job = replace(job, data=data)
            name = node.next
            with self.engine.begin() as connection:
                expired = store.checkpoint(connection, job, name, self.lease)
            if expired is None:
                return  # Another worker has the job now.
        self.end(job, "succeeded")

    def end(self, job: Job, state: str, error: str | None = None) -> None:
        with self.engine.begin() as connection:
            store.end(connection, job, state, error)

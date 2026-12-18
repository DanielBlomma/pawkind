"""The worker: it takes the next job and runs its nodes, with a checkpoint after each node."""

import time
from collections.abc import Mapping
from dataclasses import dataclass, replace
from datetime import timedelta

from sqlalchemy import Engine

from workflows import claim, history, store
from workflows.model import Job, Workflow
from workflows.tools import TOOLS, Tool, Toolbox, ToolRefused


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
                data = node.step(job, tools)
            except Exception as error:
                entry = history.entry(job, started, tools, type(error).__name__[:200])
                # A refused tool call stops the job, because a new try gives the same refusal.
                stop = isinstance(error, ToolRefused)
                with self.engine.begin() as connection:
                    store.fail(connection, job, entry, workflow.retry_delay, stop)
                return
            entry = history.entry(job, started, tools, None)
            job = replace(job, data=data)
            name = node.next
            with self.engine.begin() as connection:
                if not store.checkpoint(connection, job, name, self.lease, entry):
                    return  # The job ended, or another worker has it now.

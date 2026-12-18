"""Helpers for the tests: the demo workflow without a retry delay, and the row of a job."""

import uuid
from collections.abc import Mapping
from dataclasses import replace
from datetime import timedelta
from typing import Any

from sqlalchemy import Engine, Row, select

from workflows.demo import DEMO
from workflows.model import Data, Job, Node, Workflow
from workflows.queue import RUNS
from workflows.tools import TOOLS, Tool, Toolbox
from workflows.worker import Worker

FAST_DEMO = replace(DEMO, retry_delay=timedelta(0))


def worker(
    engine: Engine,
    workflow: Workflow = FAST_DEMO,
    lease: timedelta = timedelta(minutes=1),
    tools: Mapping[str, Tool] = TOOLS,
) -> Worker:
    return Worker(engine, {workflow.kind: workflow}, lease, tools)


def run_all(job_worker: Worker) -> int:
    """Run jobs until no job is ready. Give the number of claims."""
    claims = 0
    while job_worker.run_once():
        claims += 1
    return claims


def row(engine: Engine, job_id: uuid.UUID) -> Row[Any]:
    with engine.connect() as connection:
        return connection.execute(select(RUNS).where(RUNS.c.id == job_id)).one()


class Crash(BaseException):
    """A stop of the worker process during a node. The worker does not catch it."""


def spy(calls: list[str], node: Node, crashes: int = 0) -> Node:
    """The same node, but it records each call, and the first calls stop the worker."""

    def step(job: Job, tools: Toolbox) -> Data:
        calls.append(node.name)
        if calls.count(node.name) <= crashes:
            raise Crash
        return node.step(job, tools)

    return replace(node, step=step)


def spied(calls: list[str], crashes: int = 0, **changes: Any) -> Workflow:
    """FAST_DEMO with a spy on each node. The node "work" stops the worker the first times."""
    prepare, work = FAST_DEMO.nodes
    nodes = (spy(calls, prepare), spy(calls, work, crashes))
    return replace(FAST_DEMO, nodes=nodes, **changes)

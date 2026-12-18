"""The documented worker (python -m workflows) with a slow node "work" and a short lease.

The tests start it in a new process, to stop it during a node. The engine and the run loop
are the code of workflows/__main__.py. SLOW_SECONDS and LEASE_SECONDS come from the environment.
"""

import os
import runpy
import time
from dataclasses import replace
from datetime import timedelta
from functools import partial

from workflows import demo, worker
from workflows.model import Data, Job
from workflows.tools import Toolbox


def slow_work(job: Job, tools: Toolbox) -> Data:
    time.sleep(float(os.environ["SLOW_SECONDS"]))
    return demo.work(job, tools)


if __name__ == "__main__":
    prepare, work = demo.DEMO.nodes
    nodes = (prepare, replace(work, step=slow_work))
    demo.DEMO = replace(demo.DEMO, nodes=nodes, retry_delay=timedelta(0))
    lease = timedelta(seconds=float(os.environ["LEASE_SECONDS"]))
    worker.Worker = partial(worker.Worker, lease=lease)  # type: ignore[misc,assignment]
    runpy.run_module("workflows", run_name="__main__")

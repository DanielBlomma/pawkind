"""The demo workflow. It fails on purpose, so that the tests can prove the retries."""

from datetime import timedelta

from workflows.model import Data, Job, Node, Workflow
from workflows.tools import Toolbox


class DemoFailure(Exception):
    """The demo node "work" fails on purpose."""


def prepare(job: Job, tools: Toolbox) -> Data:
    """Count the words of the text. The text is untrusted: it is only an argument of the tool."""
    count = tools.call("word_count", {"text": job.data.get("text", "")})
    return {**job.data, "prepared": True, "words": count["words"]}


def work(job: Job, tools: Toolbox) -> Data:
    """Fail on each try up to data["fail_attempts"], then succeed."""
    if job.attempt <= job.data.get("fail_attempts", 0):
        raise DemoFailure
    return {**job.data, "done": True}


DEMO = Workflow(
    kind="demo",
    nodes=(Node("prepare", prepare, "work"), Node("work", work, None)),
    max_attempts=3,
    deadline=timedelta(minutes=10),
    retry_delay=timedelta(seconds=5),
    tools=frozenset({"word_count"}),
)

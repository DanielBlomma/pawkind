"""B-66 task 2: the translation goes to the campaign only in the transaction that ends the job.

A run that passed its deadline, or a campaign that does not agree with the job, saves nothing.
"""

import threading
import time
import uuid
from dataclasses import dataclass, replace
from datetime import timedelta

from sqlalchemy import Engine, text

from tests.conftest import add_shelter
from tests.drafts import Stub
from tests.translations import (
    FAST,
    GOOD_MS,
    SOURCE,
    add_campaign,
    only_original,
    run_translation,
    stub_of,
    stub_tools,
    texts,
)
from workflows.drafts.model import ModelReply, ModelRequest


@dataclass
class SlowStub(Stub):
    """The stub replies after the deadline of the run."""

    seconds: float = 1.5

    def complete(self, request: ModelRequest) -> ModelReply:
        time.sleep(self.seconds)
        return super().complete(request)


def test_a_reply_after_the_deadline_saves_nothing(engine: Engine, shelter: uuid.UUID) -> None:
    campaign = add_campaign(engine, shelter)
    stub = SlowStub(text=stub_of(GOOD_MS).text)
    short = replace(FAST, deadline=timedelta(seconds=1))

    job = run_translation(engine, shelter, campaign, stub_tools(stub), workflow=short)

    assert (job.state, job.error) == ("timed_out", "deadline")
    assert texts(engine, campaign) == only_original()


def test_a_campaign_in_an_other_language_saves_nothing(engine: Engine, shelter: uuid.UUID) -> None:
    """The save must change exactly one campaign. Else the transaction rolls back, and the try
    fails without a checkpoint.
    """
    campaign = add_campaign(engine, shelter)

    # The job says that the original is Malay, but the campaign is English.
    tools = stub_tools(stub_of(SOURCE))
    job = run_translation(engine, shelter, campaign, tools, GOOD_MS, "ms")

    assert (job.state, job.error, job.attempts) == ("failed", "NotSaved", 3)
    assert "translation" not in job.data
    assert texts(engine, campaign) == only_original()


def test_the_campaign_of_an_other_shelter_saves_nothing(engine: Engine, shelter: uuid.UUID) -> None:
    other = add_shelter(engine, "other-shelter")
    campaign = add_campaign(engine, other)

    job = run_translation(engine, shelter, campaign, stub_tools(stub_of(GOOD_MS)))

    assert (job.state, job.error) == ("failed", "NotSaved")
    assert texts(engine, campaign) == only_original()


def test_a_campaign_that_is_not_in_review_saves_nothing(engine: Engine, shelter: uuid.UUID) -> None:
    campaign = add_campaign(engine, shelter)
    with engine.begin() as connection:
        connection.execute(
            text("UPDATE campaigns SET status = 'rejected' WHERE id = :id"), {"id": campaign}
        )

    job = run_translation(engine, shelter, campaign, stub_tools(stub_of(GOOD_MS)))

    assert (job.state, job.error) == ("failed", "NotSaved")
    assert texts(engine, campaign) == only_original()


def test_a_save_that_waits_for_a_lock_past_the_deadline_saves_nothing(
    engine: Engine, shelter: uuid.UUID
) -> None:
    """Fix of the buddy: the deadline is checked after the save has the lock of the campaign."""
    campaign = add_campaign(engine, shelter)
    short = replace(FAST, deadline=timedelta(seconds=1))
    jobs = []
    tools = stub_tools(stub_of(GOOD_MS))
    with engine.connect() as holder:
        holder.execute(text("SELECT 1 FROM campaigns WHERE id = :id FOR UPDATE"), {"id": campaign})
        thread = threading.Thread(
            target=lambda: jobs.append(
                run_translation(engine, shelter, campaign, tools, workflow=short)
            )
        )
        thread.start()
        time.sleep(1.5)
        holder.commit()
    thread.join(10)

    [job] = jobs
    assert (job.state, job.error) == ("timed_out", "deadline")
    assert texts(engine, campaign) == only_original()

"""B-77: a job of a campaign from before B-77 can have the species "other". The worker still
makes its draft, because only a new campaign must be a cat or a dog (#2742).
"""

import uuid

from sqlalchemy import Engine

from tests.drafts import FACTS, Stub, run_draft, stub_tools


def test_a_job_with_the_old_species_other_gets_a_draft(engine: Engine, shelter: uuid.UUID) -> None:
    job = run_draft(engine, shelter, stub_tools(Stub()), {**FACTS, "species": "other"})

    assert job.state == "succeeded"
    assert job.data["draft"]["parts"]["story"] == "Meet Milo, an animal. Age: 2 years."

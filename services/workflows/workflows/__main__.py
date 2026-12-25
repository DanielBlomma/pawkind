"""Start a worker: PYTHONPATH=../api uv run python -m workflows (see the README)."""

from app.db.settings import database_url
from sqlalchemy import create_engine

from workflows.demo import DEMO
from workflows.drafts.workflow import DRAFT
from workflows.share_kit.workflow import SHARE_KIT
from workflows.shelter_texts.workflow import SHELTER_TEXT_TRANSLATION
from workflows.translations.workflow import TRANSLATION
from workflows.worker import Worker

WORKFLOWS = {
    DEMO.kind: DEMO,
    DRAFT.kind: DRAFT,
    SHARE_KIT.kind: SHARE_KIT,
    TRANSLATION.kind: TRANSLATION,
    SHELTER_TEXT_TRANSLATION.kind: SHELTER_TEXT_TRANSLATION,
}

if __name__ == "__main__":
    print("The worker runs. Push Ctrl+C to stop it.", flush=True)
    # hide_parameters: a database error must not write the job data (and its secrets) to the log.
    engine = create_engine(database_url(), hide_parameters=True)
    Worker(engine, WORKFLOWS).run_forever()

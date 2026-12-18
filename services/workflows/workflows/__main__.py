"""Start a worker: PYTHONPATH=../api uv run python -m workflows (see the README)."""

from app.db.settings import database_url
from sqlalchemy import create_engine

from workflows.demo import DEMO
from workflows.worker import Worker

WORKFLOWS = {DEMO.kind: DEMO}

if __name__ == "__main__":
    print("The worker runs. Push Ctrl+C to stop it.", flush=True)
    Worker(create_engine(database_url()), WORKFLOWS).run_forever()

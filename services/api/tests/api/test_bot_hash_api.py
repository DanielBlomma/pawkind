"""B-72 criterion 2 (tester): the API module loads the model of its own folder only when the hash
agrees. A copy of app/bot with one changed byte gives no model, and the queue flags no session."""

import hashlib
import importlib.util
import json
import shutil
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine

from app.bot import model
from tests.api.bots import bot_session
from tests.api.moderation import moderator_of

ML = Path(__file__).resolve().parents[4] / "ml/models"
FILE = "bot-logreg-1.0.0.model.json"


def model_of_a_copy(tmp_path: Path, change: bool) -> object:
    """Run app/bot/model.py from a copy of app/bot, as the API does when it starts."""
    folder = shutil.copytree(Path(model.__file__).parent, tmp_path / "bot")
    if change:
        data = (folder / FILE).read_bytes()
        at = data.index(b"-1.70475") + 4
        (folder / FILE).write_bytes(data[:at] + b"5" + data[at + 1 :])
    spec = importlib.util.spec_from_file_location("bot_copy", folder / "model.py")
    module = importlib.util.module_from_spec(spec)  # type: ignore[arg-type]
    spec.loader.exec_module(module)  # type: ignore[union-attr]
    return module.MODEL


def test_the_api_has_the_committed_model_file_with_its_version_and_hash() -> None:
    manifest = json.loads(model.MANIFEST.read_text())
    data = (model.MANIFEST.parent / FILE).read_bytes()
    assert (manifest["version"], manifest["file"]) == ("1.0.0", FILE)
    assert hashlib.sha256(data).hexdigest() == manifest["sha256"]
    assert data == (ML / FILE).read_bytes()
    assert model.MANIFEST.read_bytes() == (ML / "bot-manifest.json").read_bytes()
    assert model.MODEL == json.loads(data) | {"threshold": manifest["threshold"]}


@pytest.mark.parametrize(("change", "flags"), [(False, 1), (True, 0)])
def test_one_changed_byte_gives_no_model_and_no_flag(
    client: TestClient,
    engine: Engine,
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
    change: bool,
    flags: int,
) -> None:
    loaded = model_of_a_copy(tmp_path, change)
    assert (loaded is None) == change
    monkeypatch.setattr(model, "MODEL", loaded)
    bot_session(engine)

    response = moderator_of(client, engine).get("/moderation/queue")

    assert response.status_code == 200
    assert len(response.json()["flagged_sessions"]) == flags

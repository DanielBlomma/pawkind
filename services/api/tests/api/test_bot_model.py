"""B-72 criterion 2: the API loads the bot model only when the SHA-256 agrees with the manifest."""

import logging
import shutil
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine

from app.bot import model
from tests.api.bots import bot_session
from tests.api.donations import donate
from tests.api.moderation import moderator_of


def copy_of_the_files(tmp_path: Path) -> Path:
    for name in ("bot-manifest.json", "bot-logreg-1.2.0.model.json"):
        shutil.copy(model.MANIFEST.parent / name, tmp_path / name)
    return tmp_path / "bot-manifest.json"


def test_the_api_loads_the_committed_model_with_the_threshold_of_the_manifest() -> None:
    assert model.MODEL is not None
    assert model.MODEL["version"] == "1.2.0"
    assert model.MODEL["threshold"] == pytest.approx(0.39230314076593636)


def test_a_model_file_with_one_changed_byte_is_not_loaded(
    tmp_path: Path, caplog: pytest.LogCaptureFixture
) -> None:
    manifest = copy_of_the_files(tmp_path)
    assert model.load(manifest) is not None
    file = tmp_path / "bot-logreg-1.2.0.model.json"
    file.write_bytes(file.read_bytes().replace(b'"1.2.0"', b'"1.2.1"'))

    with caplog.at_level(logging.ERROR, logger="app.bot.model"):
        assert model.load(manifest) is None

    [line] = caplog.messages
    assert line == (
        "The bot model was not loaded: The SHA-256 of the bot model file does not agree with "
        "the manifest. No session gets a flag."
    )


def test_a_missing_model_file_is_not_loaded(
    tmp_path: Path, caplog: pytest.LogCaptureFixture
) -> None:
    manifest = copy_of_the_files(tmp_path)
    (tmp_path / "bot-logreg-1.2.0.model.json").unlink()

    with caplog.at_level(logging.ERROR, logger="app.bot.model"):
        assert model.load(manifest) is None

    assert "No session gets a flag." in caplog.text


def test_without_a_model_the_api_flags_no_session_and_keeps_running(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(model, "MODEL", None)
    bot_session(engine)

    response = moderator_of(client, engine).get("/moderation/queue")

    assert response.status_code == 200
    assert response.json()["flagged_sessions"] == []
    assert donate(client).status_code == 201
    assert client.get("/health").json() == {"status": "ok"}

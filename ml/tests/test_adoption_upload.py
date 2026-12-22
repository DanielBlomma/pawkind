"""B-86: notebook 04 uploads the model only with GCP_UPLOAD_KEY, and never shows the key."""

import json
import subprocess
import traceback
from pathlib import Path

import pytest

import adoption_upload

GOOD = {
    "type": "service_account",
    "project_id": "p-1",
    "client_email": "pawkind-model-upload@p-1.iam.gserviceaccount.com",
    "token_uri": "https://oauth2.googleapis.com/token",
    "private_key": adoption_upload.PEM_START + "\nfake-key-value-b86\n",
}
KEY = json.dumps(GOOD)
NOT_THE_KEY = [
    "0123456789abcdef-fake-key-value",
    json.dumps({"project_id": "p-1", "private_key": "fake-key-value"}),
    json.dumps(GOOD | {"type": "authorized_user"}),
    json.dumps(GOOD | {"client_email": "other@p-1.iam.gserviceaccount.com"}),
    json.dumps(GOOD | {"token_uri": "https://example.org/token"}),
    json.dumps(GOOD | {"private_key": "fake-key-value"}),
    json.dumps({k: v for k, v in GOOD.items() if k != "private_key"}),
]


@pytest.fixture
def calls(monkeypatch):
    found = []
    monkeypatch.setattr(
        adoption_upload.subprocess, "run", lambda args, **kw: found.append((args, kw))
    )
    monkeypatch.delenv("PROJECT_ID", raising=False)
    return found


def test_no_key_skips_the_upload(monkeypatch, calls, capsys):
    monkeypatch.delenv("GCP_UPLOAD_KEY", raising=False)
    adoption_upload.check_upload_tools()
    adoption_upload.upload_model(Path("m.json"), Path("/repo"))
    assert calls == []
    assert capsys.readouterr().out == adoption_upload.SKIPPED + "\n"


def test_the_key_runs_the_script_with_the_project_id(monkeypatch, calls, capsys):
    monkeypatch.setenv("GCP_UPLOAD_KEY", KEY)
    adoption_upload.upload_model(Path("/repo/ml/models/m.json"), Path("/repo"))
    [(args, kw)] = calls
    assert args == ["bash", "infra/upload-adoption-model.sh", "/repo/ml/models/m.json"]
    assert (kw["cwd"], kw["env"]["PROJECT_ID"], kw["check"]) == (Path("/repo"), "p-1", True)
    assert "fake-key-value" not in capsys.readouterr().out


def test_a_key_that_is_not_json_gives_no_part_of_the_key(monkeypatch, calls):
    monkeypatch.setenv("GCP_UPLOAD_KEY", "0123456789abcdef-fake-key-value")
    with pytest.raises(ValueError) as error:
        adoption_upload.upload_model(Path("m.json"), Path("/repo"))
    assert "fake-key-value" not in "".join(traceback.format_exception(error.value))
    assert calls == []


def test_a_failed_script_stops_the_build(monkeypatch, tmp_path):
    monkeypatch.setenv("GCP_UPLOAD_KEY", KEY)
    (tmp_path / "infra").mkdir()
    (tmp_path / "infra/upload-adoption-model.sh").write_text("echo 'FAIL upload'; exit 1\n")
    with pytest.raises(subprocess.CalledProcessError) as error:
        adoption_upload.upload_model(tmp_path / "m.json", tmp_path)
    assert "fake-key-value" not in str(error.value)


@pytest.mark.parametrize("key", NOT_THE_KEY)
def test_a_key_that_is_not_the_json_key_stops_the_build_before_the_training(monkeypatch, key):
    monkeypatch.setenv("GCP_UPLOAD_KEY", key)
    monkeypatch.setattr(adoption_upload.shutil, "which", lambda tool: "/x")
    with pytest.raises(ValueError, match="not the JSON key") as error:
        adoption_upload.check_upload_tools()
    assert "fake-key-value" not in "".join(traceback.format_exception(error.value))


def test_project_id_must_be_the_project_of_the_key(monkeypatch, calls):
    monkeypatch.setenv("GCP_UPLOAD_KEY", KEY)
    monkeypatch.setenv("PROJECT_ID", "other")
    with pytest.raises(ValueError, match="PROJECT_ID is not the project"):
        adoption_upload.upload_model(Path("m.json"), Path("/repo"))
    monkeypatch.setenv("PROJECT_ID", "p-1")
    adoption_upload.upload_model(Path("m.json"), Path("/repo"))
    assert calls[0][1]["env"]["PROJECT_ID"] == "p-1"


def test_missing_tools_stop_the_build_before_the_training(monkeypatch):
    monkeypatch.setenv("GCP_UPLOAD_KEY", KEY)
    monkeypatch.setattr(
        adoption_upload.shutil, "which", lambda tool: None if tool == "gcloud" else "/x"
    )
    with pytest.raises(RuntimeError, match="gcloud is not on PATH"):
        adoption_upload.check_upload_tools()

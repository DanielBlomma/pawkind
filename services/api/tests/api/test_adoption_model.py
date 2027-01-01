"""B-71: the API uses the adoption-wait model only when the file agrees with the manifest.

The model only gives the label needs_extra_help. It never changes the list of campaigns.
"""

import hashlib
import json
import math
from pathlib import Path
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine

from app import adoption
from tests.api.moderation import moderator_of
from tests.api.test_campaign_list import PUBLISHED

API = Path(__file__).resolve().parents[2]
# A small test model. At the neutral age (1.7 months), a dog is high wait and a cat is not.
# The big age coefficient changes this: a dog below 1.2 months is not high wait, and a cat above
# 2.4 months is high wait.
TEST_MODEL: dict[str, Any] = {
    "version": "1.0.0",
    "terms": {},
    "dense": ["is_cat", "log_age"],
    "mean": [0.5, 1.0],
    "scale": [0.5, 1.0],
    "dense_coef": [-1.0, 5.0],
    "intercept": 0.0,
    "cuts": [0.0],
    "high_wait_class": 1,
}
LISTS = [{}, {"species": "dog"}, {"cause": "medical"}, {"q": "kucing", "locale": "ms"}]


def write(folder: Path, model: dict[str, Any], version: str = "1.0.0") -> Path:
    """Write the model file and a manifest with its SHA-256. Return the model file."""
    path = folder / "adoption-test.weights.json"
    path.write_text(json.dumps(model), encoding="utf-8")
    sha256 = hashlib.sha256(path.read_bytes()).hexdigest()
    manifest = {"version": version, "file": path.name, "sha256": sha256}
    (folder / adoption.MANIFEST).write_text(json.dumps(manifest), encoding="utf-8")
    return path


def test_the_api_copy_of_the_prediction_is_the_ml_file() -> None:
    ml = API.parents[1] / "ml" / "notebooks" / "adoption_predict.py"
    assert (API / "app" / "adoption" / "predict.py").read_bytes() == ml.read_bytes()


def test_a_good_file_loads(tmp_path: Path, caplog: pytest.LogCaptureFixture) -> None:
    write(tmp_path, TEST_MODEL)

    assert adoption.load(tmp_path / adoption.MANIFEST) == TEST_MODEL
    assert caplog.records == []


def test_the_e2e_test_model_loads() -> None:
    """B-91: the synthetic model of the B-71 e2e tests loads through its manifest."""
    manifest = API.parents[1] / "tests/e2e/specs/b71t/model" / adoption.MANIFEST
    assert adoption.load(manifest) == TEST_MODEL


def test_the_e2e_test_model_name_is_not_a_weights_file() -> None:
    """B-91: ml/tests/test_repo_hygiene.py refuses each tracked *.weights.json file."""
    manifest = API.parents[1] / "tests/e2e/specs/b71t/model" / adoption.MANIFEST
    assert not json.loads(manifest.read_text(encoding="utf-8"))["file"].endswith(".weights.json")


def test_a_model_file_in_another_folder_loads(tmp_path: Path) -> None:
    """A deploy can supply the file at its own path, for example from Secret Manager."""
    path = write(tmp_path, TEST_MODEL)
    secret = tmp_path / "secret" / "model.json"
    secret.parent.mkdir()
    path.rename(secret)

    assert adoption.load(tmp_path / adoption.MANIFEST, secret) == TEST_MODEL


def test_the_settings_give_the_paths(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("ADOPTION_MANIFEST_PATH", raising=False)
    monkeypatch.delenv("ADOPTION_MODEL_PATH", raising=False)
    ml_manifest = API.parents[1] / "ml" / "models" / adoption.MANIFEST
    assert adoption.paths() == (ml_manifest, None)

    monkeypatch.setenv("ADOPTION_MANIFEST_PATH", "/run/m.json")
    monkeypatch.setenv("ADOPTION_MODEL_PATH", "/run/secret/model.json")
    assert adoption.paths() == (Path("/run/m.json"), Path("/run/secret/model.json"))


def no_model(folder: Path, caplog: pytest.LogCaptureFixture, words: str) -> None:
    assert adoption.load(folder / adoption.MANIFEST) is None
    [record] = caplog.records
    assert record.levelname == "WARNING"
    assert "No adoption-wait model" in record.getMessage()
    assert words in record.getMessage()


def test_a_changed_file_does_not_load(tmp_path: Path, caplog: pytest.LogCaptureFixture) -> None:
    path = write(tmp_path, TEST_MODEL)
    path.write_text(json.dumps({**TEST_MODEL, "intercept": 9.0}), encoding="utf-8")

    no_model(tmp_path, caplog, "SHA-256")


def test_a_wrong_version_does_not_load(tmp_path: Path, caplog: pytest.LogCaptureFixture) -> None:
    write(tmp_path, TEST_MODEL, version="2.0.0")

    no_model(tmp_path, caplog, "version")


def test_a_missing_file_does_not_load(tmp_path: Path, caplog: pytest.LogCaptureFixture) -> None:
    write(tmp_path, TEST_MODEL).unlink()

    no_model(tmp_path, caplog, "adoption-test.weights.json")


def test_a_missing_manifest_does_not_load(tmp_path: Path, caplog: pytest.LogCaptureFixture) -> None:
    no_model(tmp_path, caplog, adoption.MANIFEST)


def test_the_neutral_age_is_the_mean_age_of_the_model() -> None:
    assert adoption.neutral_age(TEST_MODEL) == math.expm1(1.0)


def lists(client: TestClient) -> list[list[dict[str, Any]]]:
    return [client.get("/campaigns", params=params).json() for params in LISTS]


def test_the_model_does_not_change_the_list(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    without = lists(client)
    monkeypatch.setattr(adoption, "MODEL", TEST_MODEL)
    labelled = lists(client)

    assert [c["id"] for c in labelled[0]] == PUBLISHED
    for before, after in zip(without, labelled, strict=True):
        assert [c["id"] for c in after] == [c["id"] for c in before]
        assert [{**c, "needs_extra_help": False} for c in after] == before
    flags = {c["id"]: c["needs_extra_help"] for c in labelled[0]}
    species = {c["id"]: c["animal"]["species"] for c in labelled[0]}
    assert flags == {slug: species[slug] != "cat" for slug in PUBLISHED}
    assert True in flags.values() and False in flags.values()


def test_with_no_model_no_campaign_has_the_label(client: TestClient) -> None:
    for cards in lists(client):
        assert {c["needs_extra_help"] for c in cards} <= {False}
    assert client.get("/campaigns/bella-leg-surgery").json()["needs_extra_help"] is False


def test_the_detail_has_the_label(client: TestClient, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(adoption, "MODEL", TEST_MODEL)

    assert client.get("/campaigns/bella-leg-surgery").json()["needs_extra_help"] is True
    assert client.get("/campaigns/milo-vaccines").json()["needs_extra_help"] is False


def test_the_moderator_queue_has_the_label(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(adoption, "MODEL", TEST_MODEL)
    [campaign] = moderator_of(client, engine).get("/moderation/queue").json()["campaigns"]

    assert (campaign["id"], campaign["needs_extra_help"]) == ("gebu-dental-care", True)


@pytest.mark.parametrize("story", [None, {"ms": "Kucing yang manja."}, {}])
def test_a_story_without_en_text_has_a_prediction(
    story: dict[str, str] | None, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(adoption, "MODEL", TEST_MODEL)

    assert adoption.needs_extra_help("dog", story, "/demo/dog.svg", None) is True
    assert adoption.needs_extra_help("cat", story, None, None) is False

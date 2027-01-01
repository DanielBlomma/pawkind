"""B-243: the files that the API reads for each combination of the two path settings.

ml/models/README.md, "The adoption-wait model", describes these combinations.
"""

from pathlib import Path

import pytest

from app import adoption
from tests.api.test_adoption_model import TEST_MODEL, write

DEFAULT = {**TEST_MODEL, "intercept": 1.0}
OWN = {**TEST_MODEL, "intercept": 2.0}
MANIFEST = f"own/{adoption.MANIFEST}"


@pytest.fixture
def folder(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    """A default pair and a different pair in own/. In other/, a copy of each model file."""
    for name in ("default", "own", "other"):
        (tmp_path / name).mkdir()
    default = write(tmp_path / "default", DEFAULT)
    own = write(tmp_path / "own", OWN)
    (tmp_path / "other/default.json").write_bytes(default.read_bytes())
    (tmp_path / "other/own.json").write_bytes(own.read_bytes())
    monkeypatch.setattr(adoption, "DEFAULT_MANIFEST", tmp_path / "default" / adoption.MANIFEST)
    return tmp_path


def set_paths(
    monkeypatch: pytest.MonkeyPatch, folder: Path, manifest: str | None, model: str | None
) -> None:
    """None: the setting is not there. An empty text: the setting has an empty value."""
    for name, value in (("ADOPTION_MANIFEST_PATH", manifest), ("ADOPTION_MODEL_PATH", model)):
        if value is None:
            monkeypatch.delenv(name, raising=False)
        else:
            monkeypatch.setenv(name, str(folder / value) if value else "")


@pytest.mark.parametrize("unset", [None, ""])
def test_each_combination_reads_its_files(
    folder: Path, monkeypatch: pytest.MonkeyPatch, unset: str | None
) -> None:
    default_manifest = folder / "default" / adoption.MANIFEST

    set_paths(monkeypatch, folder, unset, unset)
    assert adoption.paths() == (default_manifest, None)
    assert adoption.load(*adoption.paths()) == DEFAULT

    set_paths(monkeypatch, folder, MANIFEST, unset)
    assert adoption.paths() == (folder / MANIFEST, None)
    assert adoption.load(*adoption.paths()) == OWN

    # From here, a file next to a manifest has a wrong SHA-256. Only the file at the path loads.
    for name in ("default", "own"):
        with (folder / name / "adoption-test.weights.json").open("a", encoding="utf-8") as file:
            file.write("\n")

    set_paths(monkeypatch, folder, unset, "other/default.json")
    assert adoption.paths() == (default_manifest, folder / "other/default.json")
    assert adoption.load(*adoption.paths()) == DEFAULT

    set_paths(monkeypatch, folder, MANIFEST, "other/own.json")
    assert adoption.paths() == (folder / MANIFEST, folder / "other/own.json")
    assert adoption.load(*adoption.paths()) == OWN


@pytest.mark.parametrize(
    ("manifest", "model", "missing"),
    [
        (None, "gone.json", "gone.json"),
        (MANIFEST, "gone.json", "gone.json"),
        ("gone-manifest.json", None, "gone-manifest.json"),
    ],
)
def test_a_missing_file_at_a_path_does_not_use_the_default(
    folder: Path,
    monkeypatch: pytest.MonkeyPatch,
    caplog: pytest.LogCaptureFixture,
    manifest: str | None,
    model: str | None,
    missing: str,
) -> None:
    set_paths(monkeypatch, folder, None, None)
    assert adoption.load(*adoption.paths()) == DEFAULT

    set_paths(monkeypatch, folder, manifest, model)
    assert adoption.load(*adoption.paths()) is None
    [record] = caplog.records
    assert f"No such file or directory: '{folder / missing}'" in record.getMessage()

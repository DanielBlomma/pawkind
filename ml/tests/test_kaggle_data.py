import errno
import traceback
import zipfile
from pathlib import Path

import pytest
import requests

import kaggle_data
from kaggle_data import FOLDER, KaggleDataError, ensure_data

TOKEN = "KGAT_" + "secret" * 60  # Long, like the token that made the SDK raise OSError.
IDS = ["a1", "b2"]


ARCHIVE = {
    f"{FOLDER}/train.csv": "Id,Pawpularity\na1,10\nb2,20\n",
    f"{FOLDER}/train/a1.jpg": "jpg a1",
    f"{FOLDER}/train/b2.jpg": "jpg b2",
    f"{FOLDER}/test.csv": "Id\nc3\n",
    f"{FOLDER}/test/c3.jpg": "jpg c3",
    "petfinder-adoption-prediction/train_images/d4.jpg": "jpg d4",
    f"{FOLDER}/train/../../evil.jpg": "evil",
}


class FakeApi:
    """Writes the competition archive in the place where the kaggle package writes it."""

    def __init__(self, error: BaseException | None = None) -> None:
        self.error = error
        self.calls = 0

    def competition_download_files(self, competition, path, **kwargs):
        assert competition == "petfinder-ai-fur-good"
        self.calls += 1
        if self.error:
            raise self.error
        Path(path).mkdir(parents=True, exist_ok=True)
        with zipfile.ZipFile(Path(path) / f"{competition}.zip", "w") as archive:
            for name, text in ARCHIVE.items():
                archive.writestr(name, text)


def write_files(data_dir: Path, names: list[str], text: str = "on disk") -> None:
    for name in names:
        (data_dir / name).parent.mkdir(parents=True, exist_ok=True)
        (data_dir / name).write_text(ARCHIVE[name] if name.endswith(".csv") else text)


@pytest.fixture
def api(monkeypatch):
    fake = FakeApi()
    monkeypatch.setattr(kaggle_data, "_kaggle_api", lambda: fake)
    monkeypatch.setenv("KAGGLE_API_TOKEN", TOKEN)
    return fake


def error_text(info: pytest.ExceptionInfo) -> str:
    """The full traceback, as the notebook shows it."""
    return "".join(traceback.format_exception(info.value))


def test_extracts_only_train_csv_and_the_train_photos(tmp_path, api):
    folder = ensure_data(tmp_path)

    assert api.calls == 1
    files = sorted(str(p.relative_to(tmp_path)) for p in tmp_path.rglob("*") if p.is_file())
    assert files == [f"{FOLDER}/train.csv", f"{FOLDER}/train/a1.jpg", f"{FOLDER}/train/b2.jpg"]
    assert (folder / "train/b2.jpg").read_text() == "jpg b2"


def test_data_on_disk_needs_no_token_and_no_download(tmp_path, monkeypatch):
    write_files(tmp_path, [f"{FOLDER}/train.csv"] + [f"{FOLDER}/train/{i}.jpg" for i in IDS])
    monkeypatch.delenv("KAGGLE_API_TOKEN", raising=False)
    monkeypatch.setattr(kaggle_data, "_kaggle_api", lambda: pytest.fail("Kaggle was called"))

    assert ensure_data(tmp_path) == tmp_path / FOLDER


def test_a_file_on_the_disk_is_not_changed(tmp_path, api):
    write_files(tmp_path, [f"{FOLDER}/train.csv", f"{FOLDER}/train/a1.jpg"])

    folder = ensure_data(tmp_path)

    assert (folder / "train/a1.jpg").read_text() == "on disk"
    assert (folder / "train/b2.jpg").read_text() == "jpg b2"


def test_missing_token_names_the_variable(tmp_path, monkeypatch):
    monkeypatch.delenv("KAGGLE_API_TOKEN", raising=False)

    with pytest.raises(KaggleDataError, match="KAGGLE_API_TOKEN is not set"):
        ensure_data(tmp_path)


@pytest.mark.parametrize(
    "error",
    [SystemExit(1), NameError("exit"), OSError(errno.ENAMETOOLONG, "File name too long", TOKEN)],
)
def test_rejected_token_gives_a_message_without_the_token(tmp_path, monkeypatch, error):
    def fail():
        raise error

    monkeypatch.setattr(kaggle_data, "_kaggle_api", fail)
    monkeypatch.setenv("KAGGLE_API_TOKEN", TOKEN)

    with pytest.raises(KaggleDataError, match="did not accept the token in KAGGLE_API") as info:
        ensure_data(tmp_path)
    assert TOKEN not in error_text(info)


def test_refused_download_gives_the_status_and_the_rules(tmp_path, api):
    response = requests.Response()
    response.status_code = 403
    api.error = requests.HTTPError(f"403 Forbidden {TOKEN}", response=response)

    with pytest.raises(KaggleDataError, match=r"HTTP 403.*petfinder-ai-fur-good/rules") as info:
        ensure_data(tmp_path)
    assert TOKEN not in error_text(info)


def test_other_download_error_gives_a_message_without_the_token(tmp_path, api):
    api.error = OSError(errno.ENAMETOOLONG, "File name too long", TOKEN)

    with pytest.raises(KaggleDataError, match=r"failed \(OSError\)") as info:
        ensure_data(tmp_path)
    assert TOKEN not in error_text(info)


def test_real_sdk_with_a_long_false_token_gives_a_message_without_the_token(tmp_path, monkeypatch):
    """The real kaggle package raises OSError with the token in it for a long token."""
    monkeypatch.setenv("KAGGLE_API_TOKEN", TOKEN)

    with pytest.raises(KaggleDataError, match="did not accept the token") as info:
        ensure_data(tmp_path)
    assert TOKEN not in error_text(info)


def test_the_kaggle_package_imports():
    """kaggle 2.2.5 needs six, which it does not declare."""
    from kaggle.api.kaggle_api_extended import KaggleApi

    assert KaggleApi

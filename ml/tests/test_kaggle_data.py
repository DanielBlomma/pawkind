import traceback
from pathlib import Path

import pytest
import requests

import kaggle_data
from kaggle_data import FOLDER, KaggleDataError, ensure_data

TOKEN = "KGAT_" + "secret" * 60  # Long, like the token that made the SDK raise OSError.
IDS = ["a1", "b2"]


class FakeApi:
    """Writes each requested file in the place where the kaggle package writes it."""

    def __init__(self, error: BaseException | None = None) -> None:
        self.error = error
        self.fail_times: int | None = None  # None: each call with an error fails.
        self.calls = 0
        self.names: list[str] = []
        self.waits: list[float] = []

    def competition_download_file(self, competition, name, path, **kwargs):
        assert competition == "petfinder-ai-fur-good"
        self.calls += 1
        if self.error and (self.fail_times is None or self.calls <= self.fail_times):
            raise self.error
        self.names.append(name)
        target = Path(path) / name
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text("Id,Pawpularity\na1,10\nb2,20\n" if name.endswith(".csv") else "jpg")


def write_files(data_dir: Path, names: list[str]) -> None:
    for name in names:
        FakeApi().competition_download_file("petfinder-ai-fur-good", name, data_dir)


@pytest.fixture
def api(monkeypatch):
    fake = FakeApi()
    monkeypatch.setattr(kaggle_data, "_kaggle_api", lambda: fake)
    monkeypatch.setattr(kaggle_data, "sleep", fake.waits.append)
    monkeypatch.setenv("KAGGLE_API_TOKEN", TOKEN)
    return fake


def error_text(info: pytest.ExceptionInfo) -> str:
    """The full traceback, as the notebook shows it."""
    return "".join(traceback.format_exception(info.value))


def test_downloads_train_csv_and_each_photo(tmp_path, api):
    folder = ensure_data(tmp_path)

    assert api.names[0] == f"{FOLDER}/train.csv"
    assert sorted(api.names[1:]) == [f"{FOLDER}/train/a1.jpg", f"{FOLDER}/train/b2.jpg"]
    assert sorted(p.name for p in (folder / "train").iterdir()) == ["a1.jpg", "b2.jpg"]
    assert not any((tmp_path / ".partial").rglob("*.*"))


def test_data_on_disk_needs_no_token_and_no_download(tmp_path, monkeypatch):
    write_files(tmp_path, [f"{FOLDER}/train.csv"] + [f"{FOLDER}/train/{i}.jpg" for i in IDS])
    monkeypatch.delenv("KAGGLE_API_TOKEN", raising=False)
    monkeypatch.setattr(kaggle_data, "_kaggle_api", lambda: pytest.fail("Kaggle was called"))

    assert ensure_data(tmp_path) == tmp_path / FOLDER


def test_downloads_only_the_missing_files(tmp_path, api):
    write_files(tmp_path, [f"{FOLDER}/train.csv", f"{FOLDER}/train/a1.jpg"])

    ensure_data(tmp_path)

    assert api.names == [f"{FOLDER}/train/b2.jpg"]


def test_missing_token_names_the_variable(tmp_path, monkeypatch):
    monkeypatch.delenv("KAGGLE_API_TOKEN", raising=False)

    with pytest.raises(KaggleDataError, match="KAGGLE_API_TOKEN is not set"):
        ensure_data(tmp_path)


@pytest.mark.parametrize(
    "error", [SystemExit(1), NameError("exit"), OSError(36, "File name too long", TOKEN)]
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


def http_error(status: int) -> requests.HTTPError:
    response = requests.Response()
    response.status_code = status
    return requests.HTTPError(f"{status} {TOKEN}", response=response)


def test_a_false_404_is_retried_and_the_download_continues(tmp_path, api):
    api.error, api.fail_times = http_error(404), 2

    folder = ensure_data(tmp_path)

    assert api.waits == [2, 4]
    assert sorted(p.name for p in (folder / "train").iterdir()) == ["a1.jpg", "b2.jpg"]


def test_the_download_stops_after_four_attempts(tmp_path, api):
    api.error = http_error(404)

    with pytest.raises(KaggleDataError, match=r"train\.csv \(HTTP 404\)") as info:
        ensure_data(tmp_path)
    assert api.calls == 4
    assert api.waits == [2, 4, 6]
    assert TOKEN not in error_text(info)


def test_other_download_error_gives_a_message_without_the_token(tmp_path, api):
    api.error = OSError(36, "File name too long", TOKEN)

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

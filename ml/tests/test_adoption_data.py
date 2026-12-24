"""ensure_adoption_data extracts only the adoption train.csv and the first photo of each animal."""

import zipfile
from pathlib import Path

import pytest

import kaggle_data
from kaggle_data import ADOPTION, KaggleDataError, ensure_adoption_data

CSV = f"{ADOPTION}/train/train.csv"
ARCHIVE = {
    CSV: "PetID,PhotoAmt,AdoptionSpeed\np1,2.0,4\np2,0.0,1\n",
    f"{ADOPTION}/train_images/p1-1.jpg": "jpg p1-1",
    f"{ADOPTION}/train_images/p1-2.jpg": "jpg p1-2",
    f"{ADOPTION}/test/test.csv": "PetID\nq1\n",
    f"{ADOPTION}/test_images/q1-1.jpg": "jpg q1-1",
    f"{ADOPTION}/train_metadata/p1-1.json": "{}",
    f"{ADOPTION}/train_images/../../evil-1.jpg": "evil",
    "petfinder-pawpularity-score/train.csv": "Id\n",
}


class FakeApi:
    def __init__(self) -> None:
        self.calls = 0

    def competition_download_files(self, competition, path, **kwargs):
        self.calls += 1
        Path(path).mkdir(parents=True, exist_ok=True)
        with zipfile.ZipFile(Path(path) / f"{competition}.zip", "w") as archive:
            for name, text in ARCHIVE.items():
                archive.writestr(name, text)


@pytest.fixture
def api(monkeypatch):
    fake = FakeApi()
    monkeypatch.setattr(kaggle_data, "_kaggle_api", lambda: fake)
    monkeypatch.setenv("KAGGLE_API_TOKEN", "KGAT_fake")
    return fake


def files(root: Path) -> list[str]:
    return sorted(str(p.relative_to(root)) for p in root.rglob("*") if p.is_file())


def test_extracts_only_train_csv_and_the_first_photos(tmp_path, api):
    folder = ensure_adoption_data(tmp_path)

    assert api.calls == 1
    assert folder == tmp_path / ADOPTION
    assert files(tmp_path) == [f"{ADOPTION}/train/train.csv", f"{ADOPTION}/train_images/p1-1.jpg"]


def test_data_on_disk_needs_no_download(tmp_path, monkeypatch):
    for name in [CSV, f"{ADOPTION}/train_images/p1-1.jpg"]:
        (tmp_path / name).parent.mkdir(parents=True, exist_ok=True)
        (tmp_path / name).write_text(ARCHIVE[name])
    monkeypatch.delenv("KAGGLE_API_TOKEN", raising=False)
    monkeypatch.setattr(kaggle_data, "_kaggle_api", lambda: pytest.fail("Kaggle was called"))

    assert ensure_adoption_data(tmp_path) == tmp_path / ADOPTION


def test_a_missing_first_photo_downloads_the_archive(tmp_path, api):
    (tmp_path / CSV).parent.mkdir(parents=True)
    (tmp_path / CSV).write_text(ARCHIVE[CSV])

    ensure_adoption_data(tmp_path)

    assert api.calls == 1
    assert (tmp_path / ADOPTION / "train_images/p1-1.jpg").read_text() == "jpg p1-1"


def test_a_missing_first_photo_with_no_token_names_the_photo(tmp_path, monkeypatch):
    (tmp_path / CSV).parent.mkdir(parents=True)
    (tmp_path / CSV).write_text(ARCHIVE[CSV])
    monkeypatch.delenv("KAGGLE_API_TOKEN", raising=False)

    with pytest.raises(KaggleDataError) as info:
        ensure_adoption_data(tmp_path)

    photo = tmp_path / ADOPTION / "train_images/p1-1.jpg"
    assert str(info.value).startswith(f"The file {photo} is missing. ")
    assert "KAGGLE_API_TOKEN is not set" in str(info.value)


def test_no_data_and_no_token_names_train_csv(tmp_path, monkeypatch):
    monkeypatch.delenv("KAGGLE_API_TOKEN", raising=False)

    with pytest.raises(KaggleDataError) as info:
        ensure_adoption_data(tmp_path)

    assert str(info.value).startswith(f"The file {tmp_path / CSV} is missing. ")
    assert "KAGGLE_API_TOKEN is not set" in str(info.value)

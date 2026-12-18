"""Kaggle gives HTTP 429 after about 200 requests in a short time (B-50)."""

import zipfile
from pathlib import Path

import requests

import kaggle_data
from kaggle_data import FOLDER, ensure_data

LIMIT = 200
IDS = [f"p{n:03}" for n in range(LIMIT + 1)]
CSV = "Id,Pawpularity\n" + "".join(f"{i},50\n" for i in IDS)


class RateLimitedApi:
    """A fake Kaggle that refuses each request after the first LIMIT requests."""

    def __init__(self) -> None:
        self.archive_requests = 0
        self.file_requests = 0

    def _count(self) -> None:
        if self.archive_requests + self.file_requests > LIMIT:
            response = requests.Response()
            response.status_code = 429
            raise requests.HTTPError("429 Too Many Requests", response=response)

    def competition_download_files(self, competition, path, **kwargs):
        self.archive_requests += 1
        self._count()
        Path(path).mkdir(parents=True, exist_ok=True)
        with zipfile.ZipFile(Path(path) / f"{competition}.zip", "w") as archive:
            archive.writestr(f"{FOLDER}/train.csv", CSV)
            for i in IDS:
                archive.writestr(f"{FOLDER}/train/{i}.jpg", f"jpg {i}")

    def competition_download_file(self, competition, name, path, **kwargs):
        self.file_requests += 1
        self._count()
        target = Path(path) / name
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(CSV if name.endswith(".csv") else f"jpg {Path(name).stem}")


def test_all_photos_arrive_in_one_request_when_kaggle_limits_requests(tmp_path, monkeypatch):
    fake = RateLimitedApi()
    monkeypatch.setattr(kaggle_data, "_kaggle_api", lambda: fake)
    monkeypatch.setenv("KAGGLE_API_TOKEN", "KGAT_fake")

    folder = ensure_data(tmp_path)

    assert (fake.archive_requests, fake.file_requests) == (1, 0)
    assert (folder / "train.csv").is_file()
    photos = sorted(p.stem for p in (folder / "train").glob("*.jpg"))
    assert photos == IDS
    assert not any(p.is_file() for p in tmp_path.rglob("*.zip"))

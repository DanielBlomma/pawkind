"""Download the Pawpularity and the adoption data from the Fur Good competition on Kaggle.

The data is subject to the competition rules: non-commercial use for the
competition only, and never commit it to the repository (docs/competition.md,
section 9). The token comes only from the KAGGLE_API_TOKEN environment
variable. No message from this module contains the token value.
"""

import contextlib
import io
import os
import zipfile
from collections.abc import Callable
from pathlib import Path, PurePosixPath
from typing import Any

import pandas as pd
import requests

COMPETITION = "petfinder-ai-fur-good"
FOLDER = "petfinder-pawpularity-score"
TOKEN_VARIABLE = "KAGGLE_API_TOKEN"
RULES_URL = f"https://www.kaggle.com/competitions/{COMPETITION}/rules"
# Kaggle allows only about 200 requests in a short time, so the notebook downloads the
# full archive of the competition in one request and keeps only the files that it needs.
PHOTOS = PurePosixPath(FOLDER, "train")
# The adoption data of notebook 04: train.csv and the first photo of each animal.
ADOPTION = "petfinder-adoption-prediction"
ADOPTION_CSV = f"{ADOPTION}/train/train.csv"
ADOPTION_PHOTOS = PurePosixPath(ADOPTION, "train_images")


class KaggleDataError(RuntimeError):
    """A download problem, with a message that is safe to show."""


def ensure_data(data_dir: Path) -> Path:
    """Download the files that are not on the disk, and return the data folder.

    The notebook needs train.csv and one photo per row of train.csv. A file that
    is already on the disk is not downloaded again. When all files are there,
    the function needs no token and makes no call to Kaggle.
    """
    folder = data_dir / FOLDER
    if not _complete(folder):
        print("Downloading the competition archive from Kaggle (about 3.1 GB).")
        archive = _download_archive(data_dir / ".partial")
        _extract(archive, data_dir, _pawpularity_file)
        archive.unlink()
    return folder


def ensure_adoption_data(data_dir: Path) -> Path:
    """Download the adoption files that are not on the disk, and return their folder.

    Notebook 04 needs train/train.csv and the first photo ({PetID}-1.jpg) of each
    animal with a photo. It gets them from the same archive as ensure_data.
    """
    folder = data_dir / ADOPTION
    missing = _first_missing_adoption_file(folder)
    if missing is not None:
        print("Downloading the competition archive from Kaggle (about 3.1 GB).")
        try:
            archive = _download_archive(data_dir / ".partial")
        except KaggleDataError as error:
            raise KaggleDataError(f"The file {folder / missing} is missing. {error}") from None
        _extract(archive, data_dir, _adoption_file)
        archive.unlink()
    return folder


def _complete(folder: Path) -> bool:
    """True when train.csv and one photo for each row of train.csv are on the disk."""
    train_csv = folder / "train.csv"
    if not train_csv.is_file():
        return False
    ids = pd.read_csv(train_csv, usecols=["Id"])["Id"]
    return all((folder / f"train/{i}.jpg").is_file() for i in ids)


def _first_missing_adoption_file(folder: Path) -> str | None:
    """The path in folder of the first missing file: train.csv or a first photo. None: complete."""
    if not (folder / "train/train.csv").is_file():
        return "train/train.csv"
    pets = pd.read_csv(folder / "train/train.csv", usecols=["PetID", "PhotoAmt"])
    photos = (f"train_images/{i}-1.jpg" for i in pets.loc[pets["PhotoAmt"] > 0, "PetID"])
    return next((name for name in photos if not (folder / name).is_file()), None)


def _pawpularity_file(name: str) -> bool:
    path = PurePosixPath(name)
    photo = path.parent == PHOTOS and path.suffix == ".jpg"
    return photo or name == f"{FOLDER}/train.csv"


def _adoption_file(name: str) -> bool:
    path = PurePosixPath(name)
    photo = path.parent == ADOPTION_PHOTOS and path.name.endswith("-1.jpg")
    return photo or name == ADOPTION_CSV


def _extract(archive: Path, data_dir: Path, wanted: Callable[[str], bool]) -> None:
    """Extract the wanted files that are not on the disk.

    Each file goes to .partial first and then moves to its place, so a stopped
    run never leaves a file that looks complete.
    """
    with zipfile.ZipFile(archive) as content:
        for name in content.namelist():
            target = data_dir / name
            if wanted(name) and not target.is_file():
                target.parent.mkdir(parents=True, exist_ok=True)
                os.replace(content.extract(name, archive.parent), target)


def _download_archive(partial: Path) -> Path:
    """Authenticate with the token and download the archive of the competition."""
    if not os.environ.get(TOKEN_VARIABLE):
        raise KaggleDataError(
            f"The environment variable {TOKEN_VARIABLE} is not set. Create a token at "
            f"https://www.kaggle.com/settings/api, set {TOKEN_VARIABLE}, "
            "and run the notebook again."
        )
    try:
        api = _kaggle_api()
    except (Exception, SystemExit):
        # The SDK calls exit() for a bad token. In a Jupyter kernel that gives NameError.
        raise KaggleDataError(
            f"Kaggle did not accept the token in {TOKEN_VARIABLE}, or Kaggle is not reachable. "
            "Check that the token is correct and not expired, and that you are online."
        ) from None
    try:
        with _quiet():
            api.competition_download_files(COMPETITION, path=str(partial), force=True, quiet=True)
    except requests.HTTPError as error:
        status = getattr(error.response, "status_code", "unknown")
        raise KaggleDataError(
            f"Kaggle refused the download (HTTP {status}). Accept the competition rules at "
            f"{RULES_URL} with the Kaggle account of the token. For HTTP 429, Kaggle got too "
            "many requests: wait 10 minutes and run the notebook again."
        ) from None
    except (Exception, SystemExit) as error:
        raise KaggleDataError(
            f"The download from Kaggle failed ({type(error).__name__})."
        ) from None
    return partial / f"{COMPETITION}.zip"


def _kaggle_api() -> Any:
    """Return an authenticated KaggleApi. The kaggle package reads the token itself."""
    with _quiet():
        from kaggle.api.kaggle_api_extended import KaggleApi

        api = KaggleApi()
        api.authenticate()
    return api


@contextlib.contextmanager
def _quiet():
    """Hide the help and progress text of the kaggle package."""
    with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
        yield

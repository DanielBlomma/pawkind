"""Download the Pawpularity data from the Fur Good competition on Kaggle.

The data is subject to the competition rules: non-commercial use for the
competition only, and never commit it to the repository (docs/competition.md,
section 9). The token comes only from the KAGGLE_API_TOKEN environment
variable. No message from this module contains the token value.
"""

import contextlib
import io
import os
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from time import sleep
from typing import Any

import pandas as pd
import requests

COMPETITION = "petfinder-ai-fur-good"
FOLDER = "petfinder-pawpularity-score"
TOKEN_VARIABLE = "KAGGLE_API_TOKEN"
RULES_URL = f"https://www.kaggle.com/competitions/{COMPETITION}/rules"
DOWNLOAD_WORKERS = 8
ATTEMPTS = 4  # Kaggle sometimes gives a false HTTP 404, and the next attempt works.
RETRY_WAIT = 2  # Seconds; the wait after attempt n is RETRY_WAIT * n.


class KaggleDataError(RuntimeError):
    """A download problem, with a message that is safe to show."""


def ensure_data(data_dir: Path) -> Path:
    """Download the files that are not on the disk, and return the data folder.

    The notebook needs train.csv and one photo per row of train.csv. A file that
    is already on the disk is not downloaded again. When all files are there,
    the function needs no token and makes no call to Kaggle.
    """
    folder = data_dir / FOLDER
    train_csv = folder / "train.csv"
    download: Callable[[str], None] | None = None

    if not train_csv.is_file():
        download = _downloader(data_dir)
        with _quiet():
            download(f"{FOLDER}/train.csv")

    ids = pd.read_csv(train_csv, usecols=["Id"])["Id"]
    missing = [f"{FOLDER}/train/{i}.jpg" for i in ids if not (folder / f"train/{i}.jpg").is_file()]
    if missing:
        download = download or _downloader(data_dir)
        print(f"Downloading {len(missing)} photos from Kaggle.")
        # One _quiet() around the pool: redirect_stdout is not safe in each thread.
        with _quiet(), ThreadPoolExecutor(DOWNLOAD_WORKERS) as pool:
            list(pool.map(download, missing))
    return folder


def _downloader(data_dir: Path) -> Callable[[str], None]:
    """Authenticate with the token and return a function that downloads one file."""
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

    def download(name: str) -> None:
        for attempt in range(1, ATTEMPTS):
            try:
                return _download_once(api, name, data_dir)
            except KaggleDataError:
                sleep(RETRY_WAIT * attempt)
        _download_once(api, name, data_dir)

    return download


def _download_once(api: Any, name: str, data_dir: Path) -> None:
    """Download one file to .partial, then move it to its place."""
    partial = data_dir / ".partial"
    try:
        api.competition_download_file(
            COMPETITION, name, path=str(partial), force=True, quiet=True, unzip=True
        )
    except requests.HTTPError as error:
        status = getattr(error.response, "status_code", "unknown")
        raise KaggleDataError(
            f"Kaggle refused the download of {name} (HTTP {status}). Accept the competition "
            f"rules at {RULES_URL} with the Kaggle account of the token."
        ) from None
    except (Exception, SystemExit) as error:
        raise KaggleDataError(
            f"The download of {name} from Kaggle failed ({type(error).__name__})."
        ) from None
    target = data_dir / name
    target.parent.mkdir(parents=True, exist_ok=True)
    os.replace(partial / name, target)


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

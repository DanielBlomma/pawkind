"""Generated data and helpers to run 03-model.ipynb in a temp copy of the repo (B-29).

No Pawpularity data and no pretrained model are used. An extra first cell replaces
photo_model.ensure_pretrained and photo_model.embed with fakes that read fixed
embeddings from ml/data/embeddings.csv. All other cells run as they are.
"""

import re
from pathlib import Path

import nbformat
import numpy as np
import pandas as pd
from nbclient import NotebookClient
from notebook02_data import FLAGS
from PIL import Image

from photo_model import load_model

ROWS = 300
MODELS = ["mean score", "metadata only (ridge)", "photo model (DINOv2 + ridge)"]
PHOTO = MODELS[2]
FAKE = """from pathlib import Path
import pandas as pd
import photo_model
_file = Path.cwd().parent / "data" / "embeddings.csv"
_x = pd.read_csv(_file, index_col="Id")
photo_model.ensure_pretrained = lambda folder: _file
photo_model.embed = lambda paths, model_path: _x.loc[[Path(p).stem for p in paths]].to_numpy(float)

import matplotlib.pyplot as plt
import numpy as np
_show = plt.show


def _capture(*args, **kwargs):
    # Save the titles, the row labels and the pixels of the 12 photos of the errors figure.
    axes = plt.gcf().axes
    if len(axes) == 12:
        np.savez(
            _file.parent / "figure.npz",
            titles=[a.get_title() for a in axes],
            labels=[a.get_ylabel() for a in axes],
            images=np.stack([np.asarray(a.images[0].get_array()) for a in axes]),
        )
    return _show(*args, **kwargs)


plt.show = _capture
"""


def make_case(data_dir: Path, better: bool, seed: int = 29) -> pd.DataFrame:
    """Write train.csv, random-noise photos and embeddings.csv. Return train.csv.

    better: the score follows embedding e0. Else the score follows 3 flags, the
    embeddings are noise, and the flag Action is 0 on all rows (an empty subgroup).
    """
    photos = data_dir / "petfinder-pawpularity-score" / "train"
    photos.mkdir(parents=True)
    rng = np.random.default_rng(seed)
    ids = ["".join(rng.choice(list("0123456789abcdef"), 32)) for _ in range(ROWS)]
    for i in ids:
        noise = rng.integers(0, 256, (48, 48, 3), dtype=np.uint8)
        Image.fromarray(noise).save(photos / f"{i}.jpg", "JPEG", quality=90)
    train = pd.DataFrame(rng.integers(0, 2, (ROWS, len(FLAGS))), columns=FLAGS)
    x = rng.normal(size=(ROWS, 8))
    if better:
        u = rng.uniform(0, 1, ROWS)
        x[:, 0] = u + rng.normal(0, 0.05, ROWS)
        score = 10 + 80 * u
    else:
        train["Action"] = 0
        score = 25 + 30 * train["Eyes"] + 20 * train["Face"] - 15 * train["Blur"]
        score = score + rng.normal(0, 4, ROWS)
    train.insert(0, "Id", ids)
    train["Pawpularity"] = np.clip(np.round(score), 1, 100).astype(int)
    train.to_csv(photos.parent / "train.csv", index=False)
    embeddings = pd.DataFrame(x, columns=[f"e{i}" for i in range(8)])
    embeddings.insert(0, "Id", ids)
    embeddings.to_csv(data_dir / "embeddings.csv", index=False)
    return train.set_index("Id")


def execute03(notebooks: Path) -> nbformat.NotebookNode:
    """Run 03-model.ipynb with the fake first cell. Keep running after an error."""
    notebook = nbformat.read(notebooks / "03-model.ipynb", as_version=4)
    notebook.cells.insert(0, nbformat.v4.new_code_cell(FAKE))
    resources = {"metadata": {"path": notebooks}}
    NotebookClient(notebook, timeout=600, allow_errors=True, resources=resources).execute()
    return notebook


def results(text: str) -> pd.DataFrame:
    """The printed results table of section 6."""
    names = "|".join(re.escape(m) for m in MODELS)
    number = r"\s+([\d.]+)"
    pattern = rf"^\s*({names})\s+(\d+)" + number * 6 + "$"
    columns = ["model", "n", "rmse", "rmse_low", "rmse_high", "mae", "mae_low", "mae_high"]
    frame = pd.DataFrame(re.findall(pattern, text, re.MULTILINE), columns=columns)
    return frame.set_index("model").astype(float)


def subgroups(text: str) -> pd.DataFrame:
    """The printed subgroup table of section 8: flag, value, n and 4 metrics."""
    flags = "|".join(FLAGS)
    value = r"\s+([\d.]+|NaN)"
    pattern = rf"^\s*({flags})\s+([01])\s+(\d+)" + value * 4 + "$"
    rows = re.findall(pattern, text, re.MULTILINE)
    frame = pd.DataFrame(rows, columns=["flag", "value", "n", "m1", "m2", "m3", "m4"])
    return frame.replace("NaN", "nan").astype({c: float for c in frame.columns[1:]})


def predict_file(path: Path, x: np.ndarray) -> np.ndarray:
    """Predict with the saved JSON weights in plain numpy, after the check of load_model."""
    w = load_model(path)
    return (x - np.array(w["mean"])) / np.array(w["scale"]) @ np.array(w["coef"]) + w["intercept"]


def ridge_fit(x: np.ndarray, y: np.ndarray, alpha: float):
    """A scaler and a ridge with intercept in plain numpy. Return (mean, std, coef, b)."""
    mean, std = x.mean(0), x.std(0)
    z = (x - mean) / std
    zc, yc = z - z.mean(0), y - y.mean()
    coef = np.linalg.solve(zc.T @ zc + alpha * np.eye(x.shape[1]), zc.T @ yc)
    return mean, std, coef, y.mean() - z.mean(0) @ coef

"""A generated data set and helpers to run 02-baselines.ipynb in a temp copy of the repo.

No Pawpularity data is used. The photos are generated drawings and the matplotlib
sample photo. The known near-duplicate sets are returned with the data.
"""

import re
import shutil
from pathlib import Path

import nbformat
import numpy as np
import pandas as pd
from matplotlib import cbook
from nbclient import NotebookClient
from PIL import Image
from test_exploration import drawing

ROOT = Path(__file__).resolve().parents[2]
FLAGS = "Subject Focus,Eyes,Face,Near,Action,Accessory,Group,Collage,Human,Occlusion,Info,Blur"
FLAGS = FLAGS.split(",")
DRAWINGS = 240
RECOMPRESSED = 5


def copy_project(repo: Path) -> Path:
    """Copy the notebooks, the uv project and the documents that the notebook reads."""
    for name in ["ml/notebooks", "ml/pyproject.toml", "ml/uv.lock", "docs/competition.md"]:
        target = repo / name
        target.parent.mkdir(parents=True, exist_ok=True)
        copy = shutil.copytree if (ROOT / name).is_dir() else shutil.copy
        copy(ROOT / name, target)
    shutil.rmtree(repo / "ml/notebooks/output", ignore_errors=True)
    return repo / "ml/notebooks"


def make_data(data_dir: Path) -> tuple[pd.DataFrame, list[list[str]]]:
    """Write train.csv and the photos. Return train.csv and the known near-duplicate sets.

    The sets: the sample photo with a resized copy (dHash distance 0) and a 3 % crop
    (distance 5), a drawing with an exact copy, and a drawing with 5 recompressed copies.
    One more file is not a JPEG.
    """
    photos = data_dir / "petfinder-pawpularity-score" / "train"
    photos.mkdir(parents=True)
    rng = np.random.default_rng(24)
    count = DRAWINGS + 3 + 1 + RECOMPRESSED + 1
    ids = ["".join(rng.choice(list("0123456789abcdef"), 32)) for _ in range(count)]
    for i in range(DRAWINGS):
        drawing(500 + i).save(photos / f"{ids[i]}.jpg", "JPEG", quality=90)

    hopper = Image.open(cbook.get_sample_data("grace_hopper.jpg"))
    w, h = hopper.size
    hopper.save(photos / f"{ids[DRAWINGS]}.jpg", "JPEG", quality=95)
    hopper.resize((w // 2, h // 2)).save(photos / f"{ids[DRAWINGS + 1]}.jpg", "JPEG", quality=70)
    crop = hopper.crop((w * 3 // 100, h * 3 // 100, w * 97 // 100, h * 97 // 100))
    crop.save(photos / f"{ids[DRAWINGS + 2]}.jpg", "JPEG", quality=70)
    shutil.copy(photos / f"{ids[0]}.jpg", photos / f"{ids[DRAWINGS + 3]}.jpg")
    first = DRAWINGS + 4
    for i in range(first, first + RECOMPRESSED):
        drawing(501).save(photos / f"{ids[i]}.jpg", "JPEG", quality=40 + 10 * (i - first))
    (photos / f"{ids[-1]}.jpg").write_bytes(b"not a jpeg")

    known = [
        [ids[DRAWINGS], ids[DRAWINGS + 1], ids[DRAWINGS + 2]],
        [ids[0], ids[DRAWINGS + 3]],
        [ids[1], *ids[first : first + RECOMPRESSED]],
    ]
    train = pd.DataFrame(rng.integers(0, 2, (count, len(FLAGS))), columns=FLAGS)
    train.insert(0, "Id", ids)
    noise = rng.normal(0, 8, count)
    score = 25 + 12 * train["Eyes"] + 8 * train["Face"] - 6 * train["Blur"] + noise
    train["Pawpularity"] = score.round().clip(1, 100).astype(int)
    train.to_csv(photos.parent / "train.csv", index=False)
    return train, known


def execute(notebooks: Path) -> nbformat.NotebookNode:
    """Run 02-baselines.ipynb from start to end. Keep running after an error."""
    notebook = nbformat.read(notebooks / "02-baselines.ipynb", as_version=4)
    resources = {"metadata": {"path": notebooks}}
    NotebookClient(notebook, timeout=600, allow_errors=True, resources=resources).execute()
    return notebook


def cell_text(notebook, start: str) -> str:
    """The text output of the first code cell whose source contains start."""
    found = next(c for c in notebook.cells if start in c.source)
    parts = []
    for output in found.get("outputs", []):
        data = output.get("data", {})
        parts += [output.get("text", ""), data.get("text/plain", ""), data.get("text/markdown", "")]
    return "".join(parts)


def errors(notebook) -> list:
    return [o for c in notebook.cells for o in c.get("outputs", []) if o.output_type == "error"]


def table(notebook) -> pd.DataFrame:
    """The printed metrics table of section 5 as a DataFrame."""
    pattern = r"^\s*(mean score|metadata only \(ridge\))\s+(\w+)\s+(\d+)\s+([\d.]+)\s+([\d.]+)$"
    rows = re.findall(pattern, cell_text(notebook, "table = metrics_table"), re.MULTILINE)
    frame = pd.DataFrame(rows, columns=["model", "set", "n", "rmse", "mae"])
    return frame.astype({"n": int, "rmse": float, "mae": float})

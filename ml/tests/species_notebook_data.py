"""Generated adoption data and helpers to run 06-species.ipynb in a temp copy of the repo (B-141).

No Kaggle data, no token and no pretrained model. An extra first cell replaces
photo_model.ensure_pretrained and species_model.embed with fakes. The fake embed reads each
photo with photo_model.pixels, as the real embed does, and then gives the fixed embeddings of
ml/data/embeddings.csv. The cell also saves the split of group_split to ml/data/split.csv.
All other cells run as they are. make_gate writes a small gate catalog with noise photos (B-173).
"""

import hashlib
import re
from pathlib import Path

import nbformat
import numpy as np
import pandas as pd
from nbclient import NotebookClient
from notebook02_data import cell_text
from PIL import Image

FOLDER = "petfinder-adoption-prediction"
RESCUERS = 50
GATE_ROWS = {"cat": (12, 1), "dog": (12, 1), "other": (16, 6)}  # (fit, test) photos per label
FAKE = """from pathlib import Path
import pandas as pd
import baselines
import photo_model
import species_model
_data = Path.cwd().parent / "data"


def _embed(paths, model_path):
    for path in paths:
        photo_model.pixels(path)
    x = pd.read_csv(_data / "embeddings.csv", index_col="PetID")
    return x.loc[[Path(p).stem.removesuffix("-1") for p in paths]].to_numpy(float)


def _split(groups, seed=baselines.SEED):
    split = _group_split(groups, seed)
    pd.DataFrame({"rescuer": groups, "split": split}).to_csv(_data / "split.csv")
    return split


_group_split = baselines.group_split
baselines.group_split = _split
species_model.embed = _embed
photo_model.ensure_pretrained = lambda folder: _data / "embeddings.csv"
"""


def make_case(data_dir: Path, sep: float, seed: int = 141) -> pd.DataFrame:
    """Write train.csv, noise photos and embeddings.csv. Return train.csv with the embeddings.

    The class moves the first of 8 embedding numbers by sep. The last animal has no photo, and
    the second animal has the same photo bytes as the first animal.
    """
    rng = np.random.default_rng(seed)
    rescuers = np.repeat([f"r{k:03d}" for k in range(RESCUERS)], rng.integers(1, 15, RESCUERS))
    rng.shuffle(rescuers)
    n = len(rescuers)
    ids = [f"{k:09x}" for k in rng.choice(16**9, n, replace=False)]
    is_cat = rng.integers(0, 2, n)
    raw = pd.DataFrame(
        {"Type": 1 + is_cat, "PhotoAmt": rng.integers(1, 4, n), "RescuerID": rescuers},
        index=pd.Index(ids, name="PetID"),
    )
    raw.iloc[-1, raw.columns.get_loc("PhotoAmt")] = 0
    photos = data_dir / FOLDER / "train_images"
    photos.mkdir(parents=True)
    for i in ids[:-1]:
        noise = rng.integers(0, 256, (64, 64, 3), dtype=np.uint8)
        Image.fromarray(noise).save(photos / f"{i}-1.jpg", "JPEG", quality=90)
    (photos / f"{ids[1]}-1.jpg").write_bytes((photos / f"{ids[0]}-1.jpg").read_bytes())
    (data_dir / FOLDER / "train").mkdir()
    raw.to_csv(data_dir / FOLDER / "train/train.csv")
    x = pd.DataFrame(rng.normal(size=(n, 8)), index=raw.index).add_prefix("e")
    x["e0"] += sep * (2 * is_cat - 1)
    pd.concat([x, make_gate(data_dir.parent)]).to_csv(data_dir / "embeddings.csv")
    return raw.join(x)


def make_gate(ml_dir: Path, shift: float = 4.0, seed: int = 173) -> pd.DataFrame:
    """Write ml/species-gate/photos.csv, the test photos in git and the fit photos in ml/data.

    Return the embeddings of the gate photos: a cat or a dog moves the second number by +shift,
    an other photo by -shift.
    """
    rng = np.random.default_rng(seed)
    rows, x = [], {}
    for label, counts in GATE_ROWS.items():
        for part, count in zip(("fit", "test"), counts, strict=True):
            folder = ml_dir / ("species-gate/test" if part == "test" else "data/species-gate")
            folder.mkdir(parents=True, exist_ok=True)
            for k in range(count):
                name = f"gate_{part}_{label}_{k:02d}.jpg"
                noise = rng.integers(0, 256, (64, 64, 3), dtype=np.uint8)
                Image.fromarray(noise).save(folder / name, "JPEG", quality=90)
                sha = hashlib.sha256((folder / name).read_bytes()).hexdigest()
                rows.append([name, part, label, "c", f"File:{name}", "", "", sha, "a", "CC0", ""])
                x[Path(name).stem] = rng.normal(size=8)
                x[Path(name).stem][1] += shift if label != "other" else -shift
    columns = ["file", "set", "label", "category", "title", "source", "url", "sha256", "author"]
    columns += ["licence", "licence_url"]
    pd.DataFrame(rows, columns=columns).to_csv(ml_dir / "species-gate/photos.csv", index=False)
    frame = pd.DataFrame.from_dict(x, orient="index").add_prefix("e")
    frame.index.name = "PetID"
    return frame


def execute06(notebooks: Path) -> nbformat.NotebookNode:
    """Run 06-species.ipynb with the fake first cell. Keep running after an error."""
    notebook = nbformat.read(notebooks / "06-species.ipynb", as_version=4)
    notebook.cells.insert(0, nbformat.v4.new_code_cell(FAKE))
    resources = {"metadata": {"path": notebooks}}
    NotebookClient(notebook, timeout=600, allow_errors=True, resources=resources).execute()
    return notebook


def printed_test(notebook) -> dict:
    """The accuracy, the interval and n of the printed test line of section 6."""
    pattern = r"Test accuracy: ([\d.]+) \(95 % interval ([\d.]+) to ([\d.]+)\), n = (\d+)"
    found = re.search(pattern, cell_text(notebook, "metrics = held_out_metrics"))
    acc, low, high, n = found.groups()
    return {"accuracy": float(acc), "low": float(low), "high": float(high), "n": int(n)}


def printed_alpha(notebook) -> tuple[float, str]:
    """The selected alpha and the printed text of the alpha cell (the validation table)."""
    text = cell_text(notebook, "alpha, table = pick_alpha")
    return float(re.search(r"Selected alpha \(highest validation accuracy\): (\S+)", text)[1]), text

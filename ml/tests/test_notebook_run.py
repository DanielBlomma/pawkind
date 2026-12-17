"""Run 01-exploration.ipynb from start to end on a small generated data set.

The data set has generated drawings, one real photo from the matplotlib sample
data, a resized copy and a cropped copy of it (dHash distance 0 and 5), an exact
copy of a drawing and an unreadable file.
No Pawpularity data is used, and no token is set, so the run must not download.
"""

import re
import shutil
import tomllib
from pathlib import Path

import nbformat
import numpy as np
import pandas as pd
import pytest
from matplotlib import cbook
from nbclient import NotebookClient
from PIL import Image
from test_exploration import drawing

ROOT = Path(__file__).resolve().parents[2]
FLAGS = "Subject Focus,Eyes,Face,Near,Action,Accessory,Group,Collage,Human,Occlusion,Info,Blur"
FLAGS = FLAGS.split(",")
DRAWINGS = 40


def make_data(data_dir: Path) -> pd.DataFrame:
    """Write train.csv and the photos, and return train.csv as a table."""
    photos = data_dir / "petfinder-pawpularity-score" / "train"
    photos.mkdir(parents=True)
    rng = np.random.default_rng(11)
    ids = ["".join(rng.choice(list("0123456789abcdef"), 32)) for _ in range(DRAWINGS + 5)]
    for i in range(DRAWINGS):
        drawing(100 + i).save(photos / f"{ids[i]}.jpg", "JPEG", quality=90)
    hopper = Image.open(cbook.get_sample_data("grace_hopper.jpg"))
    hopper.save(photos / f"{ids[DRAWINGS]}.jpg", "JPEG", quality=95)
    small = hopper.resize((hopper.width // 2, hopper.height // 2))
    small.save(photos / f"{ids[DRAWINGS + 1]}.jpg", "JPEG", quality=70)
    shutil.copy(photos / f"{ids[0]}.jpg", photos / f"{ids[DRAWINGS + 2]}.jpg")
    (photos / f"{ids[DRAWINGS + 3]}.jpg").write_bytes(b"not a jpeg")
    w, h = hopper.size  # A 3 percent crop on each side gives a dHash distance of 5.
    crop = hopper.crop((w * 3 // 100, h * 3 // 100, w * 97 // 100, h * 97 // 100))
    crop.save(photos / f"{ids[DRAWINGS + 4]}.jpg", "JPEG", quality=70)

    train = pd.DataFrame(rng.integers(0, 2, (len(ids), len(FLAGS))), columns=FLAGS)
    train.insert(0, "Id", ids)
    train["Blur"] = train["Blur"].astype("Int64")
    train.loc[3, "Blur"] = pd.NA
    train["Pawpularity"] = rng.integers(1, 101, len(ids))
    train.to_csv(photos.parent / "train.csv", index=False)
    return train


def copy_project(repo: Path) -> Path:
    """Copy the notebook, its helpers and the documents that it reads."""
    for name in ["ml/notebooks", "ml/pyproject.toml", "ml/uv.lock", "docs/competition.md"]:
        target = repo / name
        target.parent.mkdir(parents=True, exist_ok=True)
        copy = shutil.copytree if (ROOT / name).is_dir() else shutil.copy
        copy(ROOT / name, target)
    shutil.rmtree(repo / "ml/notebooks/output", ignore_errors=True)
    return repo / "ml/notebooks"


@pytest.fixture(scope="module")
def run(tmp_path_factory):
    repo = tmp_path_factory.mktemp("repo")
    notebooks = copy_project(repo)
    train = make_data(repo / "ml/data")
    notebook = nbformat.read(notebooks / "01-exploration.ipynb", as_version=4)
    with pytest.MonkeyPatch.context() as patch:
        patch.delenv("KAGGLE_API_TOKEN", raising=False)
        client = NotebookClient(notebook, timeout=600, resources={"metadata": {"path": notebooks}})
        client.execute()
    return notebook, train, repo


def texts(cells) -> list[str]:
    """All text outputs of the cells: streams, plain text and markdown."""
    found = []
    for output in [output for cell in cells for output in cell.get("outputs", [])]:
        data = output.get("data", {})
        found += [output.get("text", ""), data.get("text/plain", ""), data.get("text/markdown", "")]
    return found


def cell(notebook, start: str):
    return next(c for c in notebook.cells if c.source.startswith(start))


def cell_text(notebook, start: str) -> str:
    """The text output of the code cell that starts with start."""
    return "".join(texts([cell(notebook, start)]))


def number(text: str, label: str) -> float:
    """The first number after label at the start of a line of text."""
    return float(re.search(rf"^{label}\s+(-?[0-9.]+)", text, re.MULTILINE)[1])


def lock_versions() -> dict[str, str]:
    lock = tomllib.loads((ROOT / "ml/uv.lock").read_text(encoding="utf-8"))
    return {package["name"]: package["version"] for package in lock["package"]}


def project_dependencies() -> list[str]:
    project = tomllib.loads((ROOT / "ml/pyproject.toml").read_text(encoding="utf-8"))["project"]
    return [re.match(r"[a-z0-9._-]+", spec)[0] for spec in project["dependencies"]]


def test_the_notebook_runs_to_the_end_and_downloads_nothing(run):
    notebook, _, repo = run
    code = [c for c in notebook.cells if c.cell_type == "code"]
    outputs = [output for c in code for output in c.outputs]
    assert all(c.execution_count for c in code)
    assert not [output for output in outputs if output.output_type == "error"]
    assert "Downloading" not in "".join(texts(code))
    assert not (repo / "ml/data/.partial").exists()


def test_the_score_the_missing_values_and_the_flags_are_shown(run):
    notebook, train, _ = run
    score = train["Pawpularity"]
    load = cell_text(notebook, "train = pd.read_csv")
    assert f"Rows: {len(train)}, columns: 14" in load
    assert "Photo flags (12): " + ", ".join(FLAGS) in load

    shown = cell_text(notebook, "print(score.describe()")
    assert number(shown, "mean") == pytest.approx(score.mean(), abs=0.005)
    assert number(shown, "std") == pytest.approx(score.std(), abs=0.005)
    assert f"mean-score baseline (std, ddof=0): {score.std(ddof=0):.2f}" in shown
    histogram = cell(notebook, "print(score.describe()").outputs
    assert [o for o in histogram if "image/png" in o.get("data", {})]

    missing = cell_text(notebook, "missing = pd.DataFrame")
    assert number(missing, "Blur") == 1
    assert sum(number(missing, name) for name in ["Id", "Pawpularity", *FLAGS]) == 1
    assert "Photos that are missing or unreadable: 1" in missing

    flags = cell_text(notebook, "flags = pd.DataFrame")
    for flag in FLAGS:
        assert number(flags, flag) == pytest.approx(train[flag].mean(), abs=0.0005)


def test_the_groups_file_joins_the_copies_and_only_the_copies(run):
    notebook, train, repo = run
    groups = pd.read_csv(repo / "ml/data/duplicate_groups.csv")
    assert list(groups.columns) == ["Id", "group_id"]
    assert groups["Id"].tolist() == sorted(train["Id"])

    group = groups.set_index("Id")["group_id"]
    ids = train["Id"]
    assert group[ids[DRAWINGS]] == group[ids[DRAWINGS + 1]]  # The photo and its resized copy.
    assert group[ids[DRAWINGS]] == group[ids[DRAWINGS + 4]]  # The photo and its cropped copy.
    assert group[ids[0]] == group[ids[DRAWINGS + 2]]  # The drawing and its exact copy.
    sizes = group.value_counts()
    assert sorted(sizes[sizes > 1].index) == sorted({group[ids[0]], group[ids[DRAWINGS]]})
    assert sizes[group[ids[0]]] == 2
    assert sizes[group[ids[DRAWINGS]]] == 3

    shown = cell_text(notebook, "MAX_DISTANCE = 6")
    assert "Exact duplicates: 2 photos in 1 sets of the same file" in shown
    assert "Duplicate groups (2 or more photos): 2" in shown


def test_the_source_the_license_and_the_versions_are_recorded(run):
    record = cell_text(run[0], 'print(f"Source:')
    source = "https://www.kaggle.com/competitions/petfinder-ai-fur-good/data"
    assert f"Source: {source}, folder petfinder-pawpularity-score" in record
    assert "## 9. License and allowed use of the Pawpularity data" in record
    assert "Subject to Competition Rules" in record
    assert "Non-commercial use only" in record

    versions = dict(re.findall(r"^\s*([a-z0-9._-]+)\s+(\d[0-9a-z.+]*)$", record, re.MULTILINE))
    assert versions.pop("python").startswith("3.12.")
    lock = lock_versions()
    assert versions == {name: lock[name] for name in project_dependencies()}


def test_the_outputs_have_no_data_rows_and_no_photos(run):
    notebook, train, _ = run
    shown = "".join(texts(notebook.cells))
    assert [photo_id for photo_id in train["Id"] if photo_id in shown] == []
    for c in notebook.cells:
        kinds = {kind for o in c.get("outputs", []) for kind in o.get("data", {})}
        pictures = {kind for kind in kinds if kind.startswith("image/") or kind == "text/html"}
        assert not pictures or ("plt.show()" in c.source and pictures == {"image/png"})

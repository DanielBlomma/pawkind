import io
from pathlib import Path

import numpy as np
import pandas as pd
from PIL import Image, ImageDraw

from exploration import (
    close_pairs,
    dependency_versions,
    dhash,
    duplicate_groups,
    license_section,
    photo_facts,
)

ROOT = Path(__file__).resolve().parents[2]


def drawing(seed: int, size=(400, 300)) -> Image.Image:
    """A generated test picture with random shapes. No real photo."""
    rng = np.random.default_rng(seed)
    image = Image.new("RGB", size, tuple(int(v) for v in rng.integers(0, 255, 3)))
    draw = ImageDraw.Draw(image)
    for _ in range(12):
        x, y = rng.integers(0, size[0]), rng.integers(0, size[1])
        w, h = rng.integers(20, 160, 2)
        draw.ellipse((x, y, x + w, y + h), fill=tuple(int(v) for v in rng.integers(0, 255, 3)))
    return image


def save_jpeg(image: Image.Image, path: Path, quality=90) -> None:
    image.save(path, "JPEG", quality=quality)


def groups_of(folder: Path, ids: list[str], max_distance=6) -> pd.Series:
    facts = photo_facts(folder, ids)
    ok = facts[facts["status"] == "ok"]
    pairs = close_pairs(ok["dhash"].to_numpy("uint64"), max_distance)
    return duplicate_groups(list(ok.index), pairs)


def test_exact_and_resized_copies_are_one_group_and_other_photos_are_not(tmp_path):
    save_jpeg(drawing(1), tmp_path / "a.jpg")
    (tmp_path / "b.jpg").write_bytes((tmp_path / "a.jpg").read_bytes())
    save_jpeg(drawing(1).resize((200, 150)), tmp_path / "c.jpg", quality=60)
    save_jpeg(drawing(2), tmp_path / "d.jpg")

    groups = groups_of(tmp_path, ["a", "b", "c", "d"])

    assert groups["a"] == groups["b"] == groups["c"]
    assert groups["d"] != groups["a"]


def test_a_chain_of_close_pairs_is_one_group():
    pairs = pd.DataFrame({"a": [0, 1], "b": [1, 2]})
    groups = duplicate_groups(["x", "y", "z", "w"], pairs)
    assert groups.nunique() == 2
    assert groups["x"] == groups["y"] == groups["z"]


def test_group_ids_follow_the_sorted_ids_and_not_the_input_order():
    pairs = pd.DataFrame({"a": [0], "b": [2]})
    groups = duplicate_groups(["c", "b", "a"], pairs)
    assert groups.to_dict() == {"c": 0, "b": 1, "a": 0}


def test_close_pairs_gives_each_pair_one_time_with_its_distance():
    hashes = np.array([0b0000, 0b0001, 0b0111, 2**64 - 1], dtype=np.uint64)
    pairs = close_pairs(hashes, 2)
    assert pairs.to_dict("list") == {"a": [0, 1], "b": [1, 2], "distance": [1, 2]}


def test_close_pairs_finds_pairs_across_chunks(monkeypatch):
    monkeypatch.setattr("exploration.PAIR_CHUNK", 2)
    hashes = np.array([5, 1, 2, 5, 3], dtype=np.uint64)
    pairs = close_pairs(hashes, 0)
    assert pairs[["a", "b"]].to_dict("list") == {"a": [0], "b": [3]}


def test_dhash_is_64_bits_and_stable_after_recompression():
    image = drawing(3)
    buffer = io.BytesIO()
    image.save(buffer, "JPEG", quality=50)
    copy = Image.open(io.BytesIO(buffer.getvalue()))
    assert 0 <= dhash(image) < 2**64
    assert (dhash(image) ^ dhash(copy)).bit_count() <= 2


def test_photo_facts_gives_size_and_status(tmp_path):
    save_jpeg(drawing(4, (320, 240)), tmp_path / "ok.jpg")
    (tmp_path / "bad.jpg").write_bytes(b"not a jpeg")

    facts = photo_facts(tmp_path, ["ok", "bad", "gone"])

    assert facts["status"].to_dict() == {"ok": "ok", "bad": "unreadable", "gone": "missing"}
    assert (facts.loc["ok", "width"], facts.loc["ok", "height"]) == (320, 240)
    assert facts.loc["ok", "file_bytes"] == (tmp_path / "ok.jpg").stat().st_size
    assert len(facts.loc["ok", "sha256"]) == 64
    assert facts.loc[["bad", "gone"], ["width", "dhash"]].isna().all().all()


def test_license_section_is_section_9_of_the_competition_document():
    text = license_section(ROOT / "docs/competition.md")
    assert text.startswith("## 9. License and allowed use of the Pawpularity data")
    assert "Subject to Competition Rules" in text
    assert "Non-commercial use only" in text
    assert "## 10." not in text


def test_dependency_versions_are_read_from_the_environment():
    versions = dependency_versions(ROOT / "ml/pyproject.toml").set_index("package")["version"]
    assert versions["python"].startswith("3.12.")
    assert versions["kaggle"] == "2.2.5"
    assert versions["pillow"] == Image.__version__
    assert versions["numpy"] == np.__version__
    assert {"pandas", "matplotlib", "nbconvert", "ipykernel", "six"} <= set(versions.index)

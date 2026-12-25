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
    return duplicate_groups(ids, close_pairs(ok["dhash"], max_distance))


def test_exact_and_resized_copies_are_one_group_and_other_photos_are_not(tmp_path):
    save_jpeg(drawing(1), tmp_path / "a.jpg")
    (tmp_path / "b.jpg").write_bytes((tmp_path / "a.jpg").read_bytes())
    save_jpeg(drawing(1).resize((200, 150)), tmp_path / "c.jpg", quality=60)
    save_jpeg(drawing(2), tmp_path / "d.jpg")

    groups = groups_of(tmp_path, ["a", "b", "c", "d"])

    assert groups["a"] == groups["b"] == groups["c"]
    assert groups["d"] != groups["a"]


def test_a_chain_of_close_pairs_is_one_group():
    pairs = pd.DataFrame({"a": ["x", "y"], "b": ["y", "z"]})
    groups = duplicate_groups(["x", "y", "z", "w"], pairs)
    assert groups.nunique() == 2
    assert groups["x"] == groups["y"] == groups["z"]


def test_group_ids_follow_the_sorted_ids_and_not_the_input_order():
    pairs = pd.DataFrame({"a": ["c"], "b": ["a"]})
    groups = duplicate_groups(["c", "b", "a"], pairs)
    assert groups.to_dict() == {"c": 0, "b": 1, "a": 0}


def hash_series(values: list[int]) -> pd.Series:
    ids = [f"p{i}" for i in range(len(values))]
    return pd.Series(values, index=ids, dtype="UInt64")


def test_close_pairs_gives_each_pair_one_time_with_its_ids_and_distance():
    pairs = close_pairs(hash_series([0b0000, 0b0001, 0b0111, 2**64 - 1]), 2)
    assert pairs.to_dict("list") == {"a": ["p0", "p1"], "b": ["p1", "p2"], "distance": [1, 2]}


def test_close_pairs_finds_pairs_across_chunks(monkeypatch):
    monkeypatch.setattr("exploration.PAIR_CHUNK", 2)
    pairs = close_pairs(hash_series([5, 1, 2, 5, 3]), 0)
    assert pairs[["a", "b"]].to_dict("list") == {"a": ["p0"], "b": ["p3"]}


def test_close_pairs_with_no_pair_is_empty():
    pairs = close_pairs(hash_series([0, 2**64 - 1]), 3)
    assert pairs.empty
    assert list(pairs.columns) == ["a", "b", "distance"]


def test_a_photo_without_a_hash_gets_a_group_of_its_own(tmp_path):
    save_jpeg(drawing(5), tmp_path / "a.jpg")
    (tmp_path / "b.jpg").write_bytes((tmp_path / "a.jpg").read_bytes())
    groups = groups_of(tmp_path, ["a", "b", "gone"])
    assert groups.index.tolist() == ["a", "b", "gone"]
    assert groups["a"] == groups["b"] != groups["gone"]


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


def test_license_section_10_is_the_adoption_data_section():
    text = license_section(ROOT / "docs/competition.md", 10)
    assert text.startswith("## 10. The Adoption Prediction data")
    assert "section B.4.a" in text
    assert "## 9." not in text and "## 11." not in text


def test_dependency_versions_are_read_from_the_environment():
    versions = dependency_versions(ROOT / "ml/pyproject.toml").set_index("package")["version"]
    assert versions["python"].startswith("3.12.")
    assert versions["kaggle"] == "2.2.5"
    assert versions["pillow"] == Image.__version__
    assert versions["numpy"] == np.__version__
    assert {"pandas", "matplotlib", "nbconvert", "ipykernel", "six"} <= set(versions.index)


def test_photo_facts_keeps_all_64_bits_of_the_hash_next_to_a_missing_photo(tmp_path):
    gradient = Image.linear_gradient("L").rotate(90).resize((90, 80))  # Bright to the right.
    save_jpeg(gradient.convert("RGB"), tmp_path / "bright.jpg", quality=95)

    facts = photo_facts(tmp_path, ["bright", "gone"])

    assert facts.loc["bright", "dhash"] == 2**64 - 1


def test_photo_facts_keeps_the_low_bits_of_large_hashes(tmp_path, monkeypatch):
    values = iter([2**63 + 0b11111111111, 2**63])
    monkeypatch.setattr("exploration.dhash", lambda image: next(values))
    for name in ("x", "y"):
        save_jpeg(drawing(6), tmp_path / f"{name}.jpg")

    facts = photo_facts(tmp_path, ["x", "y", "gone"])

    assert facts.loc[["x", "y"], "dhash"].tolist() == [2**63 + 0b11111111111, 2**63]
    assert close_pairs(facts["dhash"].dropna(), 6).empty

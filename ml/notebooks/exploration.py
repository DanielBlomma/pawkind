"""Helpers for the exploration notebook: photo facts, duplicate groups and provenance.

No function here returns or prints photos. The notebook shows only aggregates.
"""

import hashlib
import io
import platform
import re
import tomllib
from importlib.metadata import version
from pathlib import Path

import numpy as np
import pandas as pd
from PIL import Image

HASH_SIZE = 8  # 8 x 8 comparisons give a 64-bit hash.
PAIR_CHUNK = 256  # Rows per step in close_pairs, to keep the memory small.


def dhash(image: Image.Image) -> int:
    """Return the 64-bit difference hash of an image.

    Each bit tells if a pixel is brighter than its right neighbour in a 9 x 8
    grayscale copy. A resized or recompressed copy of a photo gets the same
    hash or a hash with few different bits.
    """
    small = image.convert("L").resize((HASH_SIZE + 1, HASH_SIZE), Image.Resampling.LANCZOS)
    pixels = np.asarray(small, dtype=np.int16)
    bits = (pixels[:, 1:] > pixels[:, :-1]).flatten()
    return int("".join("1" if bit else "0" for bit in bits), 2)


def photo_facts(photo_dir: Path, ids: list[str]) -> pd.DataFrame:
    """Read each photo <Id>.jpg one time, and return one row of facts per Id.

    The columns are status (ok, missing or unreadable), width, height,
    file_bytes, sha256 and dhash. A photo that is not ok has no values.
    """
    rows = []
    for photo_id in ids:
        path = photo_dir / f"{photo_id}.jpg"
        row: dict[str, object] = {"Id": photo_id, "status": "ok"}
        if not path.is_file():
            row["status"] = "missing"
        else:
            data = path.read_bytes()
            try:
                with Image.open(io.BytesIO(data)) as image:
                    width, height = image.size
                    image.draft("L", (64, 64))  # Faster JPEG decode at a smaller scale.
                    hash_value = dhash(image)
            except (OSError, ValueError):
                row["status"] = "unreadable"
            else:
                row |= {
                    "width": width,
                    "height": height,
                    "file_bytes": len(data),
                    "sha256": hashlib.sha256(data).hexdigest(),
                    "dhash": hash_value,
                }
        rows.append(row)
    columns = ["Id", "status", "width", "height", "file_bytes", "sha256", "dhash"]
    facts = pd.DataFrame(rows, columns=columns).set_index("Id")
    return facts.astype(
        {"width": "Int64", "height": "Int64", "file_bytes": "Int64", "dhash": "UInt64"}
    )


def close_pairs(hashes: np.ndarray, max_distance: int) -> pd.DataFrame:
    """Return each pair (a < b) of hashes with a Hamming distance of max_distance or less.

    The columns a and b are positions in hashes. The distance column is the
    count of different bits.
    """
    hashes = np.asarray(hashes, dtype=np.uint64)
    found = []
    for start in range(0, len(hashes), PAIR_CHUNK):
        block = hashes[start : start + PAIR_CHUNK]
        distance = np.bitwise_count(block[:, None] ^ hashes[None, :])
        row, b = np.nonzero(distance <= max_distance)
        a = row + start
        keep = a < b
        found.append(
            pd.DataFrame({"a": a[keep], "b": b[keep], "distance": distance[row[keep], b[keep]]})
        )
    pairs = pd.concat(found, ignore_index=True) if found else pd.DataFrame()
    return pairs.reindex(columns=["a", "b", "distance"]).astype("int64")


def duplicate_groups(ids: list[str], pairs: pd.DataFrame) -> pd.Series:
    """Join the pairs into groups, and return the group id of each Id.

    pairs has the columns a and b (positions in ids). An Id without a pair
    gets a group of its own. The group ids are 0, 1, 2 ... in the order of
    the first Id of each group in sorted ids, so the same input gives the same
    groups each time.
    """
    parent = list(range(len(ids)))

    def root(i: int) -> int:
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    for a, b in zip(pairs["a"], pairs["b"], strict=True):
        parent[root(a)] = root(b)

    numbers: dict[int, int] = {}
    group = [0] * len(ids)
    for i in sorted(range(len(ids)), key=lambda i: ids[i]):
        group[i] = numbers.setdefault(root(i), len(numbers))
    return pd.Series(group, index=pd.Index(ids, name="Id"), name="group_id")


def license_section(doc: Path) -> str:
    """Return section 9 (license and allowed use of the data) of docs/competition.md."""
    text = doc.read_text(encoding="utf-8")
    match = re.search(r"^## 9\. .*?(?=^## )", text, flags=re.MULTILINE | re.DOTALL)
    if match is None:
        raise ValueError(f"{doc} has no section 9.")
    return match.group(0).strip()


def dependency_versions(pyproject: Path) -> pd.DataFrame:
    """Return the Python version and the installed version of each project dependency."""
    project = tomllib.loads(pyproject.read_text(encoding="utf-8"))["project"]
    names = [re.match(r"[A-Za-z0-9._-]+", spec).group(0) for spec in project["dependencies"]]
    rows = [("python", platform.python_version())] + [(name, version(name)) for name in names]
    return pd.DataFrame(rows, columns=["package", "version"])

"""B-166 and B-197: the largest photo of each format must not need more memory than the API has.

Each case runs in a new process, because the peak memory of a process never decreases.
"""

import subprocess
import sys
from pathlib import Path
from typing import Any

import pytest
from PIL import Image

from tests.api.test_species_model import API

PEAK = """
import sys
from fastapi import HTTPException
from app.photos.clean import cleaned

def peak():
    with open("/proc/self/status") as status:
        return next(int(line.split()[1]) for line in status if line.startswith("VmHWM")) // 1024

before = peak()
answer = 201
with open(sys.argv[1], "rb") as photo:
    try:
        cleaned(photo)
    except HTTPException as error:
        answer = error.status_code
print(answer, peak() - before)
"""
JPEG, PNG, WEBP = (5000, 5000), (5000, 7000), (5000, 2600)  # 25, 35 and 13 million pixels.
PROGRESSIVE = {"progressive": True, "subsampling": 0}


def answer_and_added_mib(photo: Path) -> tuple[int, int]:
    result = subprocess.run(
        [sys.executable, "-c", PEAK, str(photo)],
        cwd=API,
        capture_output=True,
        text=True,
        check=True,
    )
    answer, added = result.stdout.split()
    return int(answer), int(added)


@pytest.mark.skipif(sys.platform != "linux", reason="/proc is only on Linux")
@pytest.mark.parametrize(
    ("form", "size", "mode", "rotated", "options"),
    [
        pytest.param("JPEG", JPEG, "RGB", True, {"subsampling": 0}, id="JPEG"),
        pytest.param("JPEG", JPEG, "RGB", False, PROGRESSIVE, id="progressive JPEG"),
        pytest.param("JPEG", JPEG, "CMYK", True, PROGRESSIVE, id="progressive CMYK JPEG"),
        pytest.param("PNG", PNG, "RGB", True, {}, id="PNG"),
        pytest.param("PNG", PNG, "RGBA", True, {}, id="PNG with transparency"),
        pytest.param("WEBP", WEBP, "RGB", True, {"method": 0}, id="WebP"),
        pytest.param("WEBP", WEBP, "RGBA", True, {"method": 0}, id="WebP with transparency"),
        pytest.param(
            "WEBP", WEBP, "RGBA", False, {"method": 0, "lossless": True}, id="lossless WebP"
        ),
    ],
)
def test_the_upload_of_the_largest_photo_adds_less_than_310_mib(
    tmp_path: Path,
    form: str,
    size: tuple[int, int],
    mode: str,
    rotated: bool,
    options: dict[str, Any],
) -> None:
    """The API and the worker need less than 200 MiB before the upload, and the limit is 512 MiB."""
    path = tmp_path / "photo"
    image = Image.new(mode, size, "orange")
    if mode == "RGBA":  # Many different alpha values, because they need the most memory.
        image.putalpha(Image.radial_gradient("L").resize(size))
    exif = Image.Exif()
    if rotated:
        exif[0x0112] = 6
    image.save(path, format=form, exif=exif, **options)

    answer, added = answer_and_added_mib(path)

    assert answer == 201
    assert added < 310


@pytest.mark.skipif(sys.platform != "linux", reason="/proc is only on Linux")
@pytest.mark.parametrize("mode", ["RGB", "RGBA"])
def test_a_refused_webp_adds_almost_no_memory(tmp_path: Path, mode: str) -> None:
    path = tmp_path / "photo"
    Image.new(mode, (5000, 8000), "orange").save(path, format="WEBP", method=0, lossless=True)

    answer, added = answer_and_added_mib(path)

    assert answer == 413
    assert added < 30

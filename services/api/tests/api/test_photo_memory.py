"""B-166: a photo of 40 million pixels must not need more memory than the API has.

Each case runs in a new process, because the peak memory of a process never decreases.
"""

import subprocess
import sys
from pathlib import Path

import pytest
from PIL import Image

from app.photos.clean import MAX_PHOTO_PIXELS
from tests.api.test_species_model import API

PEAK = """
import sys
from app.photos.clean import cleaned

def peak():
    with open("/proc/self/status") as status:
        return next(int(line.split()[1]) for line in status if line.startswith("VmHWM")) // 1024

before = peak()
with open(sys.argv[1], "rb") as photo:
    cleaned(photo)
print(peak() - before)
"""


@pytest.mark.skipif(sys.platform != "linux", reason="/proc is only on Linux")
@pytest.mark.parametrize(
    ("form", "options"), [("JPEG", {}), ("JPEG", {"progressive": True}), ("PNG", {})]
)
def test_the_upload_of_the_largest_photo_adds_less_than_450_mib(
    tmp_path: Path, form: str, options: dict[str, bool]
) -> None:
    path = tmp_path / "photo"
    size = (8000, MAX_PHOTO_PIXELS // 8000)
    Image.new("RGB", size, "orange").save(path, format=form, subsampling=0, **options)

    result = subprocess.run(
        [sys.executable, "-c", PEAK, str(path)], cwd=API, capture_output=True, text=True, check=True
    )

    assert int(result.stdout) < 450

"""B-205: two members upload the largest photo at the same time, and the API cleans one at a time.

The uploads go through the real routes, in a new process, because the peak memory of a process
never decreases. The two shelters are different, thus no database row makes one upload wait.
"""

import subprocess
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from PIL import Image
from sqlalchemy import Engine

from tests.api.pages import OTHER, SHELTER, page
from tests.api.photos import CAMPAIGN, own
from tests.api.shelter_campaigns import member
from tests.api.test_species_model import API

UPLOADS = """
import re, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from threading import Barrier

from fastapi.testclient import TestClient

from app import adoption, species
from app.main import app

adoption.MODEL = species.MODEL = None  # The limit of 512 MiB is for an API with no model.
file, *uploads = sys.argv[1:]
data = Path(file).read_bytes()
start = Barrier(2)

def memory(name):
    return int(re.search(rf"{name}:\\s+(\\d+)", Path("/proc/self/status").read_text())[1]) // 1024

def send(upload):
    method, path, cookie = upload.split(" ", 2)
    client = TestClient(app, base_url="https://testserver", headers={"Cookie": cookie})
    start.wait(10)
    return client.request(method, path, files={"file": ("photo", data)}).status_code

before = memory("VmRSS")
with ThreadPoolExecutor(2) as pool:
    codes = list(pool.map(send, uploads))
print(*codes, memory("VmHWM") - before)
"""


def cookie(staff: TestClient) -> str:
    return "; ".join(f"{name}={value}" for name, value in staff.cookies.items())


@pytest.mark.skipif(sys.platform != "linux", reason="/proc is only on Linux")
def test_two_uploads_at_the_same_time_do_not_add_the_memory_of_two(
    client: TestClient, engine: Engine, tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """One upload adds approximately 310 MiB, and two with no limit add approximately 590 MiB.

    The exact peak of the full image is in docs/deploy.md, step 12g (tests/deploy/photo-memory.py).
    """
    photo = tmp_path / "photo"
    options = {"progressive": True, "subsampling": 0}
    Image.new("CMYK", (5000, 5000), "orange").save(photo, format="JPEG", **options)
    first, second = cookie(member(client, engine)), cookie(member(client, engine, OTHER))
    monkeypatch.setenv("DATABASE_URL", engine.url.render_as_string(hide_password=False))
    monkeypatch.setenv("MEDIA_DIR", str(tmp_path / "media"))
    uploads = [f"POST {own(CAMPAIGN, SHELTER)} {first}", f"PUT {page(OTHER, '/photo')} {second}"]

    result = subprocess.run(
        [sys.executable, "-c", UPLOADS, str(photo), *uploads],
        cwd=API,
        capture_output=True,
        text=True,
        check=False,
    )

    assert result.returncode == 0, result.stderr
    one, two, added = map(int, result.stdout.split())
    assert (one, two) == (201, 200)
    assert added < 400

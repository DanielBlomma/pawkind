"""B-197: the peak memory of the full API image during the upload of the largest photo of each format.

docs/deploy.md, step 12g, has the commands. It needs a postgres container with the demo database "meas" on the
network, and an image of the API. Each case gets a new container and a new copy of the database, because a peak never
decreases. With --models (a folder with the four files of step 12f), suggestions run during each upload.

The peak is the sum of the VmHWM values (the exact peak of each process) of the API and the AI draft worker, set to
zero before the upload. A file page that two processes share counts two times. The files in /tmp, which Cloud Run
keeps in memory, are not in the peak: each photo of a case is max 5 MiB.
"""

import argparse
import io
import json
import subprocess
import time
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import httpx2
import numpy as np
from PIL import Image, ImageChops

ROOT = Path(__file__).parents[2]
CAT = ROOT / "ml/species-gate/test/cat.jpg"
MAX_BYTES = 5 * 1024 * 1024
EMAIL, PASSWORD, SHELTER = "memory@shelter.example", "correct horse battery staple", "selangor-stray-care"
ACCOUNT = f"""
from sqlalchemy.orm import Session
from app.auth.accounts import make_account
from app.db.session import engine
with Session(engine()) as session, session.begin():
    make_account(session, "{EMAIL}", "{PASSWORD}", "{SHELTER}")
"""
# In the container: the VmHWM and VmRSS of all processes but this one. With "reset", VmHWM starts again.
READ = """
import json, os, re, sys
total = {"VmHWM": 0, "VmRSS": 0}
for pid in filter(str.isdigit, os.listdir("/proc")):
    try:
        if int(pid) == os.getpid():
            continue
        if "reset" in sys.argv:
            open(f"/proc/{pid}/clear_refs", "w").write("5")
        status = open(f"/proc/{pid}/status").read()
        for key in total:
            total[key] += int(re.search(rf"{key}:\\s+(\\d+)", status)[1])
    except FileNotFoundError:
        pass  # The process stopped.
print(json.dumps({key: value // 1024 for key, value in total.items()}))
"""


def cat(size: tuple[int, int], detail: bool) -> Image.Image:
    """The cat photo in this size. With detail it has noise; without it, a file without loss is below 5 MB."""
    image = Image.open(CAT).convert("RGB")
    if not detail:
        return image.resize(size, Image.Resampling.NEAREST)
    noise = np.random.default_rng(1).integers(0, 24, (size[1] // 2, size[0] // 2), dtype=np.uint8)
    grey = Image.fromarray(noise).resize(size)
    return ImageChops.add(image.resize(size), Image.merge("RGB", (grey,) * 3))


def photo(form: str, size: tuple[int, int], mode: str = "RGB", rotated: bool = False, **options) -> bytes:
    """A photo in the best quality that gives a file of max 5 MB."""
    lossless = form == "PNG" or options.get("lossless", False)
    image = cat(size, detail=not lossless).convert(mode)
    if mode == "RGBA":
        image.putalpha(image.getchannel("G"))
    exif = Image.Exif()
    if rotated:
        exif[274] = 6
    for quality in (85, 60, 45, 30, 20, 10, 5, 0):
        out = io.BytesIO()
        image.save(out, format=form, exif=exif, quality=quality, **options)
        if len(out.getvalue()) <= MAX_BYTES:
            return out.getvalue()
    raise ValueError(f"The {form} photo of {size} is above 5 MB")


JPEG, PNG, WEBP = (5000, 5000), (5000, 7000), (5000, 2600)  # The limits of app/photos/clean.py.
FULL = {"form": "JPEG", "size": JPEG, "subsampling": 0}
FAST = {"form": "WEBP", "size": WEBP, "method": 0}
CMYK = {**FULL, "progressive": True, "mode": "CMYK", "rotated": True}
REFUSED = "WebP of 40 million pixels (refused)"
CASES = {
    "JPEG": [FULL],
    "JPEG, EXIF rotation": [{**FULL, "rotated": True}],
    "JPEG, progressive": [{**FULL, "progressive": True}],
    "JPEG, progressive, CMYK, EXIF rotation": [CMYK],
    "JPEG of a phone, 4032 x 3024": [{"form": "JPEG", "size": (4032, 3024)}],
    "PNG": [{"form": "PNG", "size": PNG, "rotated": True}],
    "PNG with transparency": [{"form": "PNG", "size": PNG, "mode": "RGBA", "rotated": True}],
    "WebP": [FAST],
    "WebP without loss": [{**FAST, "lossless": True}],
    "WebP with transparency": [{**FAST, "mode": "RGBA", "alpha_quality": 20}],
    "WebP with transparency, without loss": [{**FAST, "mode": "RGBA", "lossless": True}],
    REFUSED: [{**FAST, "size": (5000, 8000)}],
    "Two at the same time: PNG and WebP with transparency": [
        {"form": "PNG", "size": PNG, "mode": "RGBA"},
        {**FAST, "mode": "RGBA", "alpha_quality": 20},
    ],
    "Two at the same time: JPEG, progressive, CMYK, EXIF rotation": [CMYK, CMYK],
}


def docker(*command: str) -> str:
    done = subprocess.run(["docker", *command], check=False, capture_output=True, text=True)
    if done.returncode:
        raise RuntimeError(f"docker {command[0]}: {done.stderr}")
    return done.stdout


def psql(postgres: str, database: str, sql: str) -> None:
    docker("exec", postgres, "psql", "-qU", "postgres", database, "-c", sql)


def started(client: httpx2.Client) -> None:
    for _ in range(200):
        try:
            client.get("/health").raise_for_status()
            return
        except httpx2.TransportError:
            time.sleep(0.1)
    raise RuntimeError("The API did not start")


def timed(call: Callable, *values: object) -> tuple:
    """The result of the call, and its start and end time."""
    start = time.monotonic()
    result = call(*values)
    return result, start, time.monotonic()


def together(upload: tuple, suggestions: list[tuple]) -> bool:
    """True when the API gave a suggestion at the same time as the upload."""
    _, start, end = upload
    return any(found and begin < end and start < stop for found, begin, stop in suggestions)


def measure(args: argparse.Namespace, number: int, name: str, photos: list[bytes], small: bytes) -> str:
    """Start a container, upload the photos at the same time, two times, and give the row of the table."""
    port = args.port + number
    container, database = f"photo-memory-{port}", f"case{port}"
    url = f"postgresql+psycopg://postgres@{args.postgres}:5432/{database}"
    options = ["--name", container, "--network", args.network, "-p", f"127.0.0.1:{port}:8080"]
    options += ["-e", f"DATABASE_URL={url}", "-e", "MEDIA_DIR=/tmp/media"]
    if args.models:
        options += ["-v", f"{args.models.resolve()}:/models:ro"]
        options += ["-e", "SPECIES_MANIFEST_PATH=/models/species-manifest.json"]
    docker("run", "-d", *options, args.image)
    try:
        with httpx2.Client(base_url=f"http://127.0.0.1:{port}", timeout=60) as client:
            started(client)
            docker("exec", container, "python", "-c", ACCOUNT)
            login = client.post("/auth/login", json={"email": EMAIL, "password": PASSWORD}).raise_for_status()
            client.headers["Cookie"] = "; ".join(c.split(";")[0] for c in login.headers.get_list("set-cookie"))

            def suggest() -> bool:
                answer = client.post("/species/suggestion", files={"file": ("photo", small)}).raise_for_status()
                return answer.json()["suggestion"] is not None

            def upload(index: int) -> int:
                file = {"file": ("photo", photos[index])}
                if index:  # A different row, because two uploads for one campaign wait for each other.
                    return client.put(f"/shelters/{SHELTER}/page/photo", files=file).status_code
                return client.post(f"/shelters/{SHELTER}/campaigns/bella-leg-surgery/photos", files=file).status_code

            if suggest() != bool(args.models):
                raise RuntimeError("The model must give a suggestion only with --models:\n" + docker("logs", container))
            before = json.loads(docker("exec", container, "python", "-c", READ, "reset"))["VmRSS"]
            for _ in range(2):
                psql(args.postgres, database, "truncate rate_limit_counts")
                with ThreadPoolExecutor(len(photos)) as pool:
                    uploads = [pool.submit(timed, upload, index) for index in range(len(photos))]
                    suggested = [timed(suggest)]  # At the same time as the start of the uploads.
                    while not all(future.done() for future in uploads):
                        time.sleep(0.2)  # The rate limit permits 60 suggestions.
                        suggested.append(timed(suggest))
                    done = [future.result() for future in uploads]
                codes = [code for code, _, _ in done]
                if codes != ([413] if name == REFUSED else [201, 200][: len(codes)]):
                    raise RuntimeError(f"{name}: the upload gave {codes}")
                if args.models and not all(together(one, suggested) for one in done):
                    raise RuntimeError(f"{name}: no suggestion came at the same time as the upload")
            peak = json.loads(docker("exec", container, "python", "-c", READ))["VmHWM"]
    finally:
        docker("rm", "-f", container)
    return f"| {name} | {before} MiB | {peak} MiB |"


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("image")
    parser.add_argument("--postgres", required=True, help="the name of the postgres container")
    parser.add_argument("--network", required=True)
    parser.add_argument("--port", type=int, default=11000, help="the first of the ports of the cases")
    parser.add_argument("--models", type=Path, help="the folder with the files of the cat-or-dog model")
    args = parser.parse_args()

    small = photo("WEBP", (2000, 2000), mode="RGBA", method=0)  # The largest photo that gets a suggestion.
    for port in range(args.port, args.port + len(CASES)):
        psql(args.postgres, "postgres", f"drop database if exists case{port}")
        psql(args.postgres, "postgres", f"create database case{port} template meas")
    # Three at the same time: two processes for the photos, and up to 1 GiB for each container.
    with ThreadPoolExecutor(3) as pool:

        def case(number: int, name: str) -> str:
            return measure(args, number, name, [photo(**options) for options in CASES[name]], small)

        rows = [pool.submit(case, number, name) for number, name in enumerate(CASES)]
        print("| Photo | Before | Peak |\n| --- | --- | --- |")
        for row in rows:
            print(row.result(), flush=True)


if __name__ == "__main__":
    main()

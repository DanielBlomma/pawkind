#!/usr/bin/env python3
"""B-86: no private model file in the git history or in an image. Run from the root of a full clone:

    python3 tests/deploy/no-model-file.py [IMAGE...]

A private model file is a file with the SHA-256 of a manifest in MODEL_MANIFESTS (default: the adoption
model and the photo model of ml/models), or a file name that ends in .weights.json. The check reads each
blob of the history of HEAD, the file names of HEAD, and each file in each layer of each image
(docker save). It prints only paths and counts, and exits 1 when it finds a private model file.
"""

import hashlib
import json
import os
import subprocess
import sys
import tarfile
from typing import IO

DEFAULT_MANIFESTS = "ml/models/adoption-manifest.json ml/models/manifest.json"
SUFFIX = ".weights.json"


def forbidden_hashes() -> set[str]:
    paths = os.environ.get("MODEL_MANIFESTS", DEFAULT_MANIFESTS).split()
    return {json.load(open(path, encoding="utf-8"))["sha256"] for path in paths}


def git(*args: str) -> str:
    return subprocess.run(["git", *args], capture_output=True, check=True, text=True).stdout


def git_findings(hashes: set[str]) -> list[str]:
    """Each blob of the history of HEAD with a private SHA-256, and each name of HEAD with the suffix."""
    if git("rev-parse", "--is-shallow-repository").strip() != "false":
        return ["git: the clone is shallow, thus the history cannot be checked"]
    found = [f"git HEAD: {name}" for name in git("ls-tree", "-r", "--name-only", "HEAD").split("\n")
             if name.endswith(SUFFIX)]
    objects = dict((line + " ").split(" ", 1) for line in git("rev-list", "--objects", "HEAD").splitlines())
    batch = subprocess.run(["git", "cat-file", "--batch"], input="\n".join(objects).encode(),
                           capture_output=True, check=True).stdout
    at, blobs = 0, 0
    while at < len(batch):
        end = batch.index(b"\n", at)
        sha, kind, size = batch[at:end].decode().split(" ")
        content = batch[end + 1:end + 1 + int(size)]
        at = end + 2 + int(size)
        if kind == "blob":
            blobs += 1
            if hashlib.sha256(content).hexdigest() in hashes:
                found.append(f"git history: {objects[sha].strip() or sha}")
    print(f"git: {blobs} blobs in the history of HEAD")
    return found


def layer_findings(image: str, layer: IO[bytes], hashes: set[str]) -> tuple[int, list[str]]:
    count, found = 0, []
    with tarfile.open(fileobj=layer, mode="r|*") as files:
        for item in files:
            data = files.extractfile(item) if item.isfile() else None
            if data is None:
                continue
            count += 1
            if item.name.endswith(SUFFIX) or hashlib.file_digest(data, "sha256").hexdigest() in hashes:
                found.append(f"{image}: /{item.name}")
    return count, found


def saved_findings(image: str, outer: tarfile.TarFile, hashes: set[str]) -> tuple[int, list[str]]:
    count, found = 0, []
    for member in outer:
        blob = outer.extractfile(member) if member.isfile() else None
        try:
            files, items = layer_findings(image, blob, hashes) if blob else (0, [])
        except tarfile.ReadError:
            continue  # not a layer: the image config or the index
        count, found = count + files, found + items
    return count, found


def image_findings(image: str, hashes: set[str]) -> list[str]:
    """Each file in each layer of the image with the suffix or a private SHA-256."""
    save = subprocess.Popen(["docker", "save", image], stdout=subprocess.PIPE)
    try:
        with tarfile.open(fileobj=save.stdout, mode="r|") as outer:
            count, found = saved_findings(image, outer, hashes)
    except tarfile.ReadError:
        count, found = 0, []
    if save.wait() != 0 or count == 0:
        return [f"{image}: docker save failed or gave no files"]
    print(f"{image}: {count} files in the layers")
    return found


def main(images: list[str]) -> int:
    hashes = forbidden_hashes()
    found = git_findings(hashes)
    for image in images:
        found += image_findings(image, hashes)
    for line in found:
        print(f"FAIL private model file: {line}")
    print("ok   no private model file" if not found else f"FAIL {len(found)} private model files")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

"""The links of the documents for a new developer and a judge, and the list of sources (B-133).

docs/licenses.md must link to each image, font, data and model file in git, or to its folder.
A new file without a link fails here, so that it gets a source and a license in the list.
"""

import re
import subprocess
from pathlib import Path, PurePosixPath
from posixpath import normpath

import pytest

REPO = Path(__file__).parents[2]
LICENSES = "docs/licenses.md"
DOCUMENTS = ["README.md", "docs/architecture.md", LICENSES]
LINK = re.compile(r"\]\(([^)\s]+)\)")
FENCE = re.compile(r"^ *```.*?^ *```", re.M | re.S)

IMAGES = {".avif", ".gif", ".ico", ".jpeg", ".jpg", ".png", ".svg", ".tif", ".tiff", ".webp"}
FONTS = {".otf", ".ttf", ".woff", ".woff2"}
DATA = {".csv", ".json", ".jsonl", ".npy", ".npz", ".parquet", ".tsv"}
MODELS = {".joblib", ".onnx", ".pkl", ".pt", ".pth", ".safetensors"}
ASSETS = IMAGES | FONTS | DATA | MODELS
# JSON files that are not data: the settings of the tools, and the texts of the app.
NOT_DATA = re.compile(r"(^|/)(package|tsconfig[^/]*)\.json$|^apps/web/messages/[^/]+\.json$")


def files_in_git() -> set[str]:
    out = subprocess.run(["git", "ls-files", "-z"], cwd=REPO, capture_output=True, check=True)
    return set(out.stdout.decode().split("\0")) - {""}


def folders_of(files: set[str]) -> set[str]:
    return {str(folder) for file in files for folder in PurePosixPath(file).parents}


def links(document: str, text: str) -> list[tuple[str, str]]:
    """The path from the repo root and the anchor of each relative link."""
    folder = PurePosixPath(document).parent
    found = []
    for link in LINK.findall(FENCE.sub("", text)):
        if not re.match(r"[a-z]+:", link):
            path, _, anchor = link.partition("#")
            found.append((normpath(str(folder / path)) if path else document, anchor))
    return found


def anchors(text: str) -> set[str]:
    """The anchors that GitHub makes from the headings."""
    headings = re.findall(r"^#+ +(.+?) *$", FENCE.sub("", text), re.M)
    names = [re.sub(r"\[([^]]*)\]\([^)]*\)", r"\1", heading).lower() for heading in headings]
    return {re.sub(r"[^\w\- ]", "", name).replace(" ", "-") for name in names}


def dead_links(document: str, text: str, files: set[str]) -> list[str]:
    targets, dead = files | folders_of(files), []
    for path, anchor in links(document, text):
        if path not in targets:
            dead.append(path)
        elif anchor:
            target = text if path == document else (REPO / path).read_text()
            if anchor not in anchors(target):
                dead.append(f"{path}#{anchor}")
    return dead


def without_source(text: str, files: set[str]) -> list[str]:
    """The assets with no link to the file or to its folder.

    A folder covers only the files directly in it, so a new subfolder needs its own link. For
    pictures, a link to the README.md of the folder is enough, because it gives their sources.
    """
    linked = {path for path, _ in links(LICENSES, text)}
    missing = []
    for file in sorted(files):
        path = PurePosixPath(file)
        kind, folder = path.suffix.lower(), str(path.parent)
        enough = {file, folder} | ({f"{folder}/README.md"} if kind in IMAGES else set())
        if kind in ASSETS and not NOT_DATA.search(file) and not enough & linked:
            missing.append(file)
    return missing


@pytest.mark.parametrize("document", DOCUMENTS)
def test_each_relative_link_has_a_target(document: str) -> None:
    assert dead_links(document, (REPO / document).read_text(), files_in_git()) == []


def test_the_license_list_links_to_each_asset() -> None:
    assert without_source((REPO / LICENSES).read_text(), files_in_git()) == []

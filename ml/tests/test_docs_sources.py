"""The links of the documents for a new developer and a judge, and the list of sources (B-133).

docs/licenses.md must link to each image, font, data, model and design file in git, or to its
folder. In a folder, the name of the file must also be in the file list of the folder. A new file
without a record fails here, so that it gets a source and a license.
"""

import csv
import re
import subprocess
from collections.abc import Iterator
from html.parser import HTMLParser
from itertools import count
from pathlib import Path, PurePosixPath
from posixpath import normpath
from urllib.parse import unquote, urlsplit

import pytest
from markdown_it import MarkdownIt
from markdown_it.token import Token

REPO = Path(__file__).parents[2]
LICENSES = "docs/licenses.md"
DOCUMENTS = ["README.md", "docs/architecture.md", LICENSES]
MARKDOWN = MarkdownIt("commonmark").enable("table")

IMAGES = {".avif", ".gif", ".ico", ".jpeg", ".jpg", ".png", ".svg", ".tif", ".tiff", ".webp"}
FONTS = {".otf", ".ttf", ".woff", ".woff2"}
DATA = {".csv", ".json", ".jsonl", ".npy", ".npz", ".parquet", ".tsv"}
MODELS = {".joblib", ".onnx", ".pkl", ".pt", ".pth", ".safetensors"}
ASSETS = IMAGES | FONTS | DATA | MODELS | {".html"}  # The HTML files are the design snapshots.
# JSON files that are not data: the settings of the tools, and the texts of the app.
NOT_DATA = re.compile(r"(^|/)(package|tsconfig[^/]*)\.json$|^apps/web/messages/[^/]+\.json$")

# The folders that docs/licenses.md describes as one group, with no file list in the folder.
GROUPS = {
    "docs/design/artifact/images": ["hero.jpg", "story.jpg"],
    "apps/web/public/photos/shelters": [
        "island-animal-rescue.jpg",
        "johor-furry-friends.jpg",
        "paws-haven-kl.jpg",
        "selangor-stray-care.jpg",
    ],
    "services/api/app/bot": ["bot-logreg-1.2.0.model.json", "bot-manifest.json"],
    "tests/e2e/specs/b71t/model": ["adoption-manifest.json", "adoption-test.json"],
    "tests/e2e/specs/b94t/files": [
        "camera-mpf.jpg",
        *(f"photo.{kind}" for kind in ("gif", "jpg", "png", "svg", "tif", "webp")),
    ],
}


def files_in_git() -> set[str]:
    out = subprocess.run(["git", "ls-files", "-z"], cwd=REPO, capture_output=True, check=True)
    return set(out.stdout.decode().split("\0")) - {""}


def folders_of(files: set[str]) -> set[str]:
    return {str(folder) for file in files for folder in PurePosixPath(file).parents}


def tokens(text: str) -> Iterator[Token]:
    for block in MARKDOWN.parse(text):
        yield block
        yield from block.children or []


def links(document: str, text: str, names: tuple[str, ...] = ("href", "src")) -> list[tuple]:
    """The path from the repo root and the anchor of each link (href) and picture (src)."""
    addresses = [str(t.attrs[name]) for t in tokens(text) for name in names if name in t.attrs]
    found = []
    for url in map(urlsplit, filter(None, addresses)):
        if url.scheme or url.netloc:
            continue
        path = unquote(url.path)
        start = "." if path.startswith("/") else str(PurePosixPath(document).parent)
        target = normpath(f"{start}/{path.lstrip('/')}") if path else document
        found.append((target, unquote(url.fragment)))
    return found


class Anchors(HTMLParser):
    """The id of each element and the name of each <a>. A comment is not an element."""

    def __init__(self) -> None:
        super().__init__()
        self.found: set[str] = set()

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        self.found |= {v for k, v in attrs if v and (k == "id" or (tag, k) == ("a", "name"))}


def anchors(text: str) -> set[str]:
    """The anchors of the page. Each heading gets the id that GitHub makes: the first free one."""
    blocks, used = MARKDOWN.parse(text), set()
    for heading, inline in zip(blocks, blocks[1:], strict=False):
        if heading.type == "heading_open":
            parts = [t.content for t in inline.children or [] if t.type in ("text", "code_inline")]
            slug = re.sub(r"[^\w\- ]", "", "".join(parts).lower()).replace(" ", "-")
            free = (f"{slug}-{number}" if number else slug for number in count())
            anchor = next(name for name in free if name not in used)
            used.add(anchor)
            heading.attrSet("id", anchor)
    page = Anchors()
    page.feed(MARKDOWN.renderer.render(blocks, MARKDOWN.options, {}))
    return page.found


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


def listed(folder: str, files: set[str]) -> set[str]:
    """The files of a folder that have a record in GROUPS, photos.csv, fonts.css or README.md."""
    readme, fonts, pictures = f"{folder}/README.md", f"{folder}/fonts.css", set()
    if folder in GROUPS:
        names = GROUPS[folder]
    elif folder == "ml/species-gate/test":
        rows = csv.DictReader((REPO / "ml/species-gate/photos.csv").read_text().splitlines())
        names = [row["file"] for row in rows if row["set"] == "test"]
    elif fonts in files:
        names = re.findall(r"url\(([^)]+)\)", (REPO / fonts).read_text())
    elif readme in files:
        text = (REPO / readme).read_text()
        names = [name for cell in first_cells(text) for name in re.findall(r"[\w./-]+\.\w+", cell)]
        pictures = {path for path, _ in links(readme, text, ("src",))}
    else:
        names = []
    return {f"{folder}/{name}" for name in names} | pictures


def first_cells(text: str) -> list[str]:
    """The first cell of each row in the body of each table."""
    blocks = MARKDOWN.parse(text)
    rows = zip(blocks, blocks[1:], blocks[2:], strict=False)
    return [c.content for a, b, c in rows if (a.type, b.type) == ("tr_open", "td_open")]


def without_source(text: str, files: set[str]) -> list[str]:
    """The assets with no link to the file, and with no record in a folder that has a link."""
    linked = {path for path, _ in links(LICENSES, text)}
    missing = []
    for file in sorted(files):
        path = PurePosixPath(file)
        if path.suffix.lower() not in ASSETS or NOT_DATA.search(file) or file in linked:
            continue
        folder = str(path.parent)
        # The README.md of a folder gives the sources of pictures only.
        readme = {f"{folder}/README.md"} if path.suffix.lower() in IMAGES else set()
        if not ({folder} | readme) & linked or file not in listed(folder, files):
            missing.append(file)
    return missing


@pytest.mark.parametrize("document", DOCUMENTS)
def test_each_link_in_the_repo_has_a_target(document: str) -> None:
    assert dead_links(document, (REPO / document).read_text(), files_in_git()) == []


def test_the_license_list_has_a_source_for_each_asset() -> None:
    assert without_source((REPO / LICENSES).read_text(), files_in_git()) == []


def test_the_link_check_reads_markdown_as_github_does() -> None:
    text = """# Two `words`
## Same
## Same-1
## Same
<a id="own"></a> <!-- <a id="hidden"></a> -->
[`code`](/README.md) [b](#two-words) [c](#same-2) [d](#own) [e](x.md "title") [f][ref] [g](#same-3)
[h](#hidden)

[ref]: y.md
"""
    assert dead_links("docs/a.md", text, {"README.md", "docs/a.md"}) == [
        "docs/x.md",
        "docs/y.md",
        "docs/a.md#same-3",
        "docs/a.md#hidden",
    ]


def test_a_file_name_in_a_code_example_is_not_a_record() -> None:
    text = "| File |\n|---|\n| `a.jpg` |\n\n```\n| b.jpg |\n```\n"
    assert first_cells(text) == ["`a.jpg`"]

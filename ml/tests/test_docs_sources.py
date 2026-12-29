"""The links of the documents for a new developer and a judge, and the list of sources (B-133).

docs/licenses.md must link to each image, font, data, model and design file in git, or to its
folder. In a folder, the name of the file must also be in the file list of the folder. A new file
without a record fails here, so that it gets a source and a license.
"""

import csv
import re
import subprocess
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

# The reviewed files of Outfit, Inter and JetBrains Mono, with the names of Google Fonts.
FONT_FILES = [
    "QGYvz_MVcBeNP4NJtEtq.woff2",
    "QGYvz_MVcBeNP4NJuktqQ4E.woff2",
    "UcC53FwrK3iLTcvneQg7Ca725JhhKnNqk6L3UUMJng.woff2",
    "UcC53FwrK3iLTcvneQg7Ca725JhhKnNqk6L5UUM.woff2",
    "UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1ZL7.woff2",
    "UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa25L7SUc.woff2",
    "tDbY2o-flEEny0FZhsfKu5WU4zr3E_BX0PnT8RD8L6tTNFOVgaY.woff2",
    "tDbY2o-flEEny0FZhsfKu5WU4zr3E_BX0PnT8RD8L6tTOlOV.woff2",
    "tDba2o-flEEny0FZhsfKu5WU4xD-IQ-PuZJJXxfpAO-5fmOXmaI.woff2",
    "tDba2o-flEEny0FZhsfKu5WU4xD-IQ-PuZJJXxfpAO-5fmOZmaKjhw.woff2",
    "tDba2o-flEEny0FZhsfKu5WU4xD-IQ-PuZJJXxfpAO-LfmOXmaI.woff2",
    "tDba2o-flEEny0FZhsfKu5WU4xD-IQ-PuZJJXxfpAO-LfmOZmaKjhw.woff2",
    "tDba2o-flEEny0FZhsfKu5WU4xD-IQ-PuZJJXxfpAO9seWOXmaI.woff2",
    "tDba2o-flEEny0FZhsfKu5WU4xD-IQ-PuZJJXxfpAO9seWOZmaKjhw.woff2",
    "tDbv2o-flEEny0FZhsfKu5WU4zr3E_BX0PnT8RD8yKwBNntkaToggR7BYRbKPx7cwhsk.woff2",
    "tDbv2o-flEEny0FZhsfKu5WU4zr3E_BX0PnT8RD8yKwBNntkaToggR7BYRbKPxDcwg.woff2",
]
# The folders that docs/licenses.md describes as one group, with no file list in the folder.
GROUPS = {
    "apps/web/app/fonts": FONT_FILES,
    "docs/design/artifact/fonts": FONT_FILES,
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


class Page(HTMLParser):
    """The anchors, the links and the pictures of a Markdown text, from its HTML."""

    def __init__(self, text: str) -> None:
        super().__init__()
        self.anchors: set[str] = set()
        self.links: list[str] = []
        self.pictures: list[str] = []
        blocks = MARKDOWN.parse(text)
        set_heading_ids(blocks)
        self.feed(MARKDOWN.renderer.render(blocks, MARKDOWN.options, {}))

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        for name, value in attrs:
            if value and (name == "id" or (tag, name) == ("a", "name")):
                self.anchors.add(value)
            elif value and name == "href":
                self.links.append(value)
            elif value and name == "src":
                self.pictures.append(value)


def set_heading_ids(blocks: list[Token]) -> None:
    """Give each heading the id that GitHub makes: the first free one."""
    used: set[str] = set()
    for heading, inline in zip(blocks, blocks[1:], strict=False):
        if heading.type == "heading_open":
            parts = [t.content for t in inline.children or [] if t.type in ("text", "code_inline")]
            slug = re.sub(r"[^\w\- ]", "", "".join(parts).lower()).replace(" ", "-")
            free = (f"{slug}-{number}" if number else slug for number in count())
            anchor = next(name for name in free if name not in used)
            used.add(anchor)
            heading.attrSet("id", anchor)


def targets(document: str, addresses: list[str]) -> list[tuple[str, str]]:
    """The path from the repo root and the anchor of each address in this repo."""
    found = []
    for url in map(urlsplit, addresses):
        if url.scheme or url.netloc:
            continue
        path = unquote(url.path)
        start = "." if path.startswith("/") else str(PurePosixPath(document).parent)
        target = normpath(f"{start}/{path.lstrip('/')}") if path else document
        found.append((target, unquote(url.fragment)))
    return found


def dead_links(document: str, text: str, files: set[str]) -> list[str]:
    known, page, dead = files | folders_of(files), Page(text), []
    for path, anchor in targets(document, page.links + page.pictures):
        if path not in known:
            dead.append(path)
        elif anchor:
            other = page if path == document else Page((REPO / path).read_text())
            if anchor not in other.anchors:
                dead.append(f"{path}#{anchor}")
    return dead


def listed(folder: str, files: set[str]) -> set[str]:
    """The files of a folder that have a record in GROUPS, photos.csv or its README.md."""
    readme, pictures = f"{folder}/README.md", set()
    if folder in GROUPS:
        names = GROUPS[folder]
    elif folder == "ml/species-gate/test":
        rows = csv.DictReader((REPO / "ml/species-gate/photos.csv").read_text().splitlines())
        names = [row["file"] for row in rows if row["set"] == "test"]
    elif readme in files:
        text = (REPO / readme).read_text()
        names = [name for cell in first_cells(text) for name in re.findall(r"[\w./-]+\.\w+", cell)]
        pictures = {path for path, _ in targets(readme, Page(text).pictures)}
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
    linked = {path for path, _ in targets(LICENSES, Page(text).links)}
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
[h](#hidden) <a href="z.md">i</a> <img src="z.png">

[ref]: y.md
"""
    assert dead_links("docs/a.md", text, {"README.md", "docs/a.md"}) == [
        "docs/x.md",
        "docs/y.md",
        "docs/a.md#same-3",
        "docs/a.md#hidden",
        "docs/z.md",
        "docs/z.png",
    ]


def test_a_file_name_in_a_code_example_is_not_a_record() -> None:
    text = "| File |\n|---|\n| `a.jpg` |\n\n```\n| b.jpg |\n```\n"
    assert first_cells(text) == ["`a.jpg`"]

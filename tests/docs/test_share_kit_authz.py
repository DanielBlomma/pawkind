"""B-221 (tester): the Share kit section of docs/authz.md names the answer fields and the part kinds of the API.

It compares only sorted names with the models, never sentences, a sequence or a Markdown style. The ML environment has
the Markdown parser but not FastAPI, so the test reads the models from the source file and does not import them.

Run from the repository root: uv run --locked --project ml pytest tests/docs/test_share_kit_authz.py
"""

from __future__ import annotations

import ast
import json
from itertools import takewhile
from pathlib import Path

from check_submission import MARKDOWN
from markdown_it.tree import SyntaxTreeNode

ROOT = Path(__file__).resolve().parents[2]
CODE = ROOT / "services/api/app/shelter_campaigns/share_kit.py"
HEADING = "The Share kit of a campaign (B-139)"
ENDPOINT = "`GET /shelters/{shelter_id}/campaigns/{campaign_id}/share-kit`"


def fields(model: str) -> dict[str, ast.expr]:
    """The name and the type of each field of a model."""
    body = ast.parse(CODE.read_text(encoding="utf-8")).body
    [found] = [node for node in body if isinstance(node, ast.ClassDef) and node.name == model]
    typed = [field for field in found.body if isinstance(field, ast.AnnAssign)]
    return {ast.unparse(field.target): field.annotation for field in typed}


def section() -> list[SyntaxTreeNode]:
    """Each node of the section, from its heading to the next heading of the same level."""
    blocks = SyntaxTreeNode(MARKDOWN.parse((ROOT / "docs/authz.md").read_text(encoding="utf-8"))).children
    [start] = [i for i, block in enumerate(blocks) if block.type == "heading" and block.children[0].content == HEADING]
    body = takewhile(lambda block: (block.type, block.tag) != ("heading", "h2"), blocks[start + 1 :])
    return [node for block in body for node in block.walk()]


def label(item: SyntaxTreeNode) -> str:
    """The one code span before the colon in the plain text of a list item."""
    words = item.children[0].children[0].children
    before = takewhile(lambda word: word.type != "text" or ":" not in word.content, words)
    [name] = [word.content for word in before if word.type == "code_inline"]
    return name


def test_the_answer_has_each_field_of_the_model_and_no_other() -> None:
    texts = [node.children for node in section() if node.type == "inline" and node.content.startswith(ENDPOINT)]
    # The list item of the endpoint: its first code span is the endpoint, and the next one is the answer.
    [[_, answer, *_]] = [[word.content for word in words if word.type == "code_inline"] for words in texts]
    assert sorted(json.loads(f"[{answer[1:-1]}]")) == sorted(fields("ShareKitOut"))


def test_the_list_of_kinds_has_each_kind_and_no_other() -> None:
    nested = [node for node in section() if node.type == "bullet_list" and node.parent.type == "list_item"]
    # The list below the text that names the field `kind`.
    lists = [node for node in nested if "`kind`" in node.parent.children[0].children[0].content]
    kind = fields("TextPart")["kind"]
    assert isinstance(kind, ast.Subscript)
    assert sorted(label(item) for kinds in lists for item in kinds.children) == sorted(ast.literal_eval(kind.slice))

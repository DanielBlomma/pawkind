"""B-221 (tester): the Share kit section of docs/authz.md names the answer fields and the part kinds of the API.

It compares only sorted names with the models, never sentences, a sequence or a Markdown style. The ML environment has
the Markdown parser but not FastAPI, so the test reads the models from the source file and does not import them.

Run from the repository root: uv run --locked --project ml pytest tests/docs/test_share_kit_authz.py
"""

from __future__ import annotations

import ast
import re
from pathlib import Path

from check_submission import MARKDOWN
from markdown_it.tree import SyntaxTreeNode

ROOT = Path(__file__).resolve().parents[2]
CODE = ROOT / "services/api/app/shelter_campaigns/share_kit.py"
HEADING = "The Share kit of a campaign (B-139)"


def fields(model: str) -> dict[str, ast.expr]:
    """The name and the type of each field of a model."""
    body = ast.parse(CODE.read_text(encoding="utf-8")).body
    [found] = [node for node in body if isinstance(node, ast.ClassDef) and node.name == model]
    typed = [field for field in found.body if isinstance(field, ast.AnnAssign)]
    return {ast.unparse(field.target): field.annotation for field in typed}


def items() -> list[SyntaxTreeNode]:
    """The top list items of the section."""
    blocks = SyntaxTreeNode(MARKDOWN.parse((ROOT / "docs/authz.md").read_text(encoding="utf-8"))).children
    [start] = [i for i, block in enumerate(blocks) if block.type == "heading" and block.children[0].content == HEADING]
    [bullets] = [block for block in blocks[start + 1 : start + 2] if block.type == "bullet_list"]
    return bullets.children


def spans(node: SyntaxTreeNode) -> list[str]:
    return [child.content for child in node.walk() if child.type == "code_inline"]


def test_the_answer_has_each_field_of_the_model_and_no_other() -> None:
    [answer] = [span for item in items() for span in spans(item) if span.startswith("{") and '"state"' in span]
    assert sorted(re.findall(r'"(\w+)"', answer)) == sorted(fields("ShareKitOut"))


def test_the_list_of_kinds_has_each_kind_and_no_other() -> None:
    nested = [block for item in items() for block in item.children if block.type == "bullet_list"]
    listed = [spans(kind)[0] for block in nested for kind in block.children]
    kind = fields("TextPart")["kind"]
    assert isinstance(kind, ast.Subscript)
    assert sorted(listed) == sorted(ast.literal_eval(kind.slice))

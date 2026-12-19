"""Find each campaign status write in Python source with the ast module (B-26, B-80).

A write is:
- an assignment to an attribute named status (also in a tuple, list or annotated target),
- a status keyword argument, or a "status" or x.status key in a dict argument (also **{...}),
- each setattr call.
Each write gives the source text of the written value.
"""

import ast


def _is_status_target(target: ast.expr) -> bool:
    if isinstance(target, (ast.Tuple, ast.List)):
        return any(_is_status_target(item) for item in target.elts)
    if isinstance(target, ast.Starred):
        return _is_status_target(target.value)
    return isinstance(target, ast.Attribute) and target.attr == "status"


def _is_status_key(key: ast.expr | None) -> bool:
    if isinstance(key, ast.Constant):
        return key.value == "status"
    return isinstance(key, ast.Attribute) and key.attr == "status"


def _dict_writes(node: ast.expr) -> list[str]:
    if not isinstance(node, ast.Dict):
        return []
    return [
        ast.unparse(v) for k, v in zip(node.keys, node.values, strict=True) if _is_status_key(k)
    ]


def _call_writes(call: ast.Call) -> list[str]:
    if isinstance(call.func, ast.Name) and call.func.id == "setattr":
        return [ast.unparse(call)]
    found = [ast.unparse(k.value) for k in call.keywords if k.arg == "status"]
    for argument in [*call.args, *(k.value for k in call.keywords if k.arg is None)]:
        found += _dict_writes(argument)
    return found


def _assign_writes(node: ast.AST) -> list[str]:
    if isinstance(node, ast.Assign):
        targets = node.targets
    elif isinstance(node, (ast.AnnAssign, ast.AugAssign)):
        targets = [node.target]
    else:
        return []
    if node.value is None or not any(_is_status_target(t) for t in targets):
        return []
    return [ast.unparse(node.value)]


def status_writes(source: str) -> list[str]:
    found: list[str] = []
    for node in ast.walk(ast.parse(source)):
        found += _assign_writes(node)
        if isinstance(node, ast.Call):
            found += _call_writes(node)
    return found

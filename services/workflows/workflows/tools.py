"""The tools that a node can call, and the guard that permits only the allowlist of the workflow."""

from collections.abc import Callable, Mapping
from dataclasses import dataclass, field
from types import MappingProxyType
from typing import Any

from workflows.drafts.tool import draft_model

# A tool gets JSON arguments and gives JSON. It reads its keys from the environment.
Tool = Callable[[dict[str, Any]], dict[str, Any]]


class ToolRefused(Exception):
    """A node called a tool that is not on the allowlist of its workflow. The tool did not run."""


def word_count(args: dict[str, Any]) -> dict[str, Any]:
    """The demo tool."""
    return {"words": len(str(args.get("text", "")).split())}


# All the tools of the worker. A workflow can call only the names on its allowlist.
# The translation (B-66) uses the model client of the draft, with its own name.
TOOLS: Mapping[str, Tool] = MappingProxyType(
    {"word_count": word_count, "draft_model": draft_model, "translation_model": draft_model}
)


@dataclass
class Toolbox:
    """The guard for one node run. It records each call, also a call that it refuses."""

    registry: Mapping[str, Tool]
    # The allowlist comes only from the code of the workflow, never from the data of a job.
    allowlist: frozenset[str]
    calls: list[dict[str, str]] = field(default_factory=list)

    def call(self, name: str, args: dict[str, Any]) -> dict[str, Any]:
        if name not in self.allowlist or name not in self.registry:
            self.calls.append({"tool": name, "outcome": "refused"})
            raise ToolRefused
        self.calls.append({"tool": name, "outcome": "called"})
        return self.registry[name](args)

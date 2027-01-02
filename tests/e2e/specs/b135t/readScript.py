"""Prints the scenes of docs/demo-video-script.md as JSON, with the numbered steps. The script check reads the rest."""

import json
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[4]
sys.path.insert(0, str(root / "tests/docs"))

from check_demo_video import SCENE, parse, read_scenes, reader_text, visible_text  # noqa: E402

tokens = parse(root / "docs/demo-video-script.md")
scenes = {scene.number: {**vars(scene), "steps": []} for scene in read_scenes(tokens)}
current, numbered = None, False
for index, token in enumerate(tokens):
    if token.type == "heading_open" and token.level == 0:
        heading = SCENE.fullmatch(visible_text(tokens[index + 1].children))
        current = heading and heading[1]
    elif token.type in ("ordered_list_open", "ordered_list_close"):
        numbered = token.type == "ordered_list_open"
    elif token.type == "inline" and numbered and current:
        scenes[current]["steps"].append(reader_text([token]))
print(json.dumps(scenes, ensure_ascii=False))

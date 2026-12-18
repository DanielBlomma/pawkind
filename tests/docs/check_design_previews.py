#!/usr/bin/env python3
"""Checks docs/design/previews/, the pictures of the 3 design directions for Daniel (B-55).

The script fails (exit 1) when a picture is missing or extra, when a picture is 300,000 bytes or more,
when a picture is not a valid 8-bit PNG without interlace or has text or Exif metadata, or when
README.md has a broken image link, a picture under the wrong direction, a direction with no
description, or a recommended direction that is not Sunny Shelter.

Run from the repository root: python3 tests/docs/check_design_previews.py [folder]
It uses no network. A person compares the pictures with the directions.
"""

from __future__ import annotations

import re
import struct
import sys
import zlib
from pathlib import Path

DIRECTIONS = {"Sunny Shelter": "sunny-shelter", "Warm Clay": "warm-clay", "Calm Garden": "calm-garden"}
PAGES = ["discover", "campaign"]
MAX_BYTES = 300_000
DESCRIPTION = ["Palette:", "Font:", "Card style:"]
METADATA = {b"tEXt", b"zTXt", b"iTXt", b"eXIf"}
CRITICAL = {b"IHDR", b"PLTE", b"IDAT", b"IEND"}
IMAGE = re.compile(r"!\[[^\]]*\]\(([^)\s]*)\)")


def chunks(data: bytes) -> list[tuple[bytes, bytes]]:
    if data[:8] != b"\x89PNG\r\n\x1a\n":
        raise ValueError("no PNG signature")
    found, i = [], 8
    while i < len(data):
        (size,) = struct.unpack(">I", data[i : i + 4])
        kind, body = data[i + 4 : i + 8], data[i + 8 : i + 8 + size]
        (crc,) = struct.unpack(">I", data[i + 8 + size : i + 12 + size])
        if len(body) != size or zlib.crc32(kind + body) != crc:
            raise ValueError(f"bad chunk {kind!r}")
        found.append((kind, body))
        i += 12 + size
    return found


def png_error(data: bytes) -> str | None:
    try:
        found = chunks(data)
    except (ValueError, struct.error) as error:
        return str(error)
    kinds = [kind for kind, _ in found]
    if kinds[0] != b"IHDR" or kinds[-1] != b"IEND" or b"IDAT" not in kinds:
        return f"wrong chunk order {kinds}"
    if kinds.count(b"IHDR") != 1 or kinds.count(b"IEND") != 1:
        return "needs exactly one IHDR and one IEND"
    if unknown := [kind for kind in kinds if kind[:1].isupper() and kind not in CRITICAL]:
        return f"unknown critical chunk {unknown}"
    if METADATA & set(kinds):
        return "has text or Exif metadata"
    width, height, depth, colour, method, filt, lace = struct.unpack(">IIBBBBB", found[0][1])
    if width == 0 or height == 0 or depth != 8 or colour not in (2, 6) or method or filt or lace:
        return "IHDR is not 8-bit RGB or RGBA with method 0, filter 0 and no interlace"
    try:
        raw = zlib.decompress(b"".join(body for kind, body in found if kind == b"IDAT"))
    except zlib.error as error:
        return f"IDAT does not decompress: {error}"
    stride = 1 + width * (3 if colour == 2 else 4)
    if len(raw) != height * stride:
        return "IDAT has the wrong size"
    if any(raw[row * stride] > 4 for row in range(height)):
        return "a row has a filter byte that is not 0 to 4"
    return None


def picture_errors(folder: Path) -> list[str]:
    expected = {f"{slug}-{page}.png" for slug in DIRECTIONS.values() for page in PAGES}
    present = {path.name for path in folder.glob("*.png")}
    errors = [f"missing picture {name}" for name in sorted(expected - present)]
    errors += [f"extra picture {name}" for name in sorted(present - expected)]
    for name in sorted(expected & present):
        data = (folder / name).read_bytes()
        if len(data) >= MAX_BYTES:
            errors.append(f"{name} has {len(data)} bytes, the maximum is {MAX_BYTES - 1}")
        if error := png_error(data):
            errors.append(f"{name} is not a valid PNG: {error}")
    return errors


def readme_errors(folder: Path) -> list[str]:
    readme = folder / "README.md"
    if not readme.is_file():
        return ["README.md is missing"]
    text = readme.read_text(encoding="utf-8")
    errors = [f"broken link {link}" for link in IMAGE.findall(text) if not (folder / link).is_file()]
    sections = re.split(r"^## ", text, flags=re.M)[1:]
    headings = [section.splitlines()[0].strip() for section in sections]
    for name, slug in DIRECTIONS.items():
        matches = [s for s, h in zip(sections, headings) if h.removesuffix(" (recommended)") == name]
        if len(matches) != 1:
            errors.append(f"README needs one section '## {name}'")
            continue
        links = IMAGE.findall(matches[0])
        for page in PAGES:
            if links.count(f"{slug}-{page}.png") != 1 or IMAGE.findall(text).count(f"{slug}-{page}.png") != 1:
                errors.append(f"{slug}-{page}.png must have one link, in the section {name}")
        errors += [f"{name} has no '{part}' line" for part in DESCRIPTION if part not in matches[0]]
    if [h for h in headings if h.endswith("(recommended)")] != ["Sunny Shelter (recommended)"]:
        errors.append("only the heading 'Sunny Shelter (recommended)' must say recommended")
    return errors


def main() -> int:
    folder = Path(sys.argv[1] if len(sys.argv) > 1 else "docs/design/previews")
    if not folder.is_dir():
        print(f"FAIL: {folder} is missing")
        return 1
    errors = picture_errors(folder) + readme_errors(folder)
    for error in errors:
        print(f"FAIL: {error}")
    if not errors:
        print(f"OK: {folder} has the 6 pictures and a correct README.md")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())

#!/usr/bin/env python3
"""Render UTF-8 test logs as readable console-style PNG evidence."""

import argparse
import textwrap
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


def resolve_evidence_path(path: Path, evidence_root: Path) -> Path:
    resolved = path.resolve()
    try:
        resolved.relative_to(evidence_root)
    except ValueError as error:
        raise ValueError("Source and destination must be inside docs/evidencias.") from error
    return resolved


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("source", type=Path)
    parser.add_argument("destination", type=Path)
    parser.add_argument("--title", default="SALIDA DE CONSOLA RENDERIZADA")
    parser.add_argument("--width", type=int, default=1600)
    args = parser.parse_args()

    evidence_root = (Path(__file__).resolve().parents[1] / "docs" / "evidencias").resolve()
    try:
        source = resolve_evidence_path(args.source, evidence_root)
        destination = resolve_evidence_path(args.destination, evidence_root)
    except ValueError as error:
        parser.error(str(error))
    if source == destination:
        parser.error("Source and destination must be different files.")
    if not source.is_file():
        parser.error("Source must be an existing evidence file.")

    text = source.read_text(encoding="utf-8", errors="replace")
    font_candidates = [
        Path("C:/Windows/Fonts/consola.ttf"),
        Path("C:/Windows/Fonts/lucon.ttf"),
        Path("C:/Windows/Fonts/cour.ttf"),
    ]
    font_path = next((path for path in font_candidates if path.exists()), None)
    if font_path is None:
        raise FileNotFoundError("No monospaced Windows font is available.")

    font = ImageFont.truetype(str(font_path), 22)
    title_font = ImageFont.truetype(str(font_path), 24)
    char_width = font.getlength("M")
    max_chars = max(40, int((args.width - 64) / char_width))
    lines = []
    for line in text.splitlines():
        lines.extend(
            textwrap.wrap(
                line,
                width=max_chars,
                subsequent_indent="    ",
                replace_whitespace=False,
                drop_whitespace=False,
            )
            or [""]
        )

    line_height = 30
    header_height = 76
    height = max(600, header_height + line_height * len(lines) + 32)
    image = Image.new("RGB", (max(args.width, 1280), height), "#101820")
    draw = ImageDraw.Draw(image)
    draw.rectangle((0, 0, image.width, header_height), fill="#16324f")
    draw.text((32, 23), args.title, font=title_font, fill="#ffffff")

    y = header_height + 18
    for line in lines:
        draw.text((32, y), line, font=font, fill="#d9e2ec")
        y += line_height

    destination.parent.mkdir(parents=True, exist_ok=True)
    image.save(destination, format="PNG", optimize=True)


if __name__ == "__main__":
    main()

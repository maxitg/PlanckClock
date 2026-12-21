# /// script
# requires-python = ">=3.10"
# dependencies = ["fonttools==4.69.1", "skia-pathops==0.9.2", "brotli==1.2.1"]
# ///
"""Rebuild the text face from the clock's SVG drawings with uv run tools/argam.py."""

import json
from pathlib import Path
import subprocess

import pathops
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.svgLib.path import parse_path

root = Path(__file__).resolve().parents[1]
digits, marks = json.loads(subprocess.check_output([
    "node", "--input-type=module", "-e",
    "import {argam, dots} from './display.js'; console.log(JSON.stringify([argam, dots]))",
], cwd=root))

glyphs = {".notdef": TTGlyphPen(None).glyph()}
metrics = {".notdef": (640, 0)}
cmap = {}


def add(char, drawing, width=640, stroke=0):
    # Center the clock's 30 × 40 cell in a tabular advance. Slightly heavier
    # strokes keep the counters legible at table and input sizes.
    path = pathops.Path()
    parse_path(drawing, path.getPen())
    path = path.transform(20, 0, 0, -20, width / 2 - 300, 760)
    if stroke:
        path.stroke(stroke, pathops.LineCap.ROUND_CAP, pathops.LineJoin.ROUND_JOIN, 4)
        path.convertConicsToQuads(0.5)
    path.simplify(clockwise=True)
    pen = TTGlyphPen(None)
    path.draw(Cu2QuPen(pen, max_err=1))
    name = f"uni{ord(char):04X}"
    glyphs[name] = pen.glyph()
    metrics[name] = (width, round(path.bounds[0]))
    cmap[ord(char)] = cmap[ord(char.lower())] = name


for digit, drawing in digits.items():
    add(digit, drawing, stroke=84)
for mark, dots in zip("∷∵:·", marks, strict=True):
    r = 4 if len(dots) == 1 else 3
    drawing = "".join(f"M{15+x-r} {20+y}a{r} {r} 0 1 0 {2*r} 0a{r} {r} 0 1 0 {-2*r} 0Z" for x, y in dots)
    add(mark, drawing, 640 if len(dots) > 2 else 420)

font = FontBuilder(1000, isTTF=True)
font.setupGlyphOrder(list(glyphs))
font.setupCharacterMap(cmap)
font.setupGlyf(glyphs)
font.setupHorizontalMetrics(metrics)
font.setupHorizontalHeader(ascent=860, descent=-140)
font.setupNameTable({"familyName": "IPT Argam", "styleName": "Regular", "psName": "IPTArgam-Regular"})
font.setupOS2(sTypoAscender=860, sTypoDescender=-140, usWinAscent=860, usWinDescent=140)
font.setupPost()
# Use a fixed timestamp so regenerating unchanged drawings gives the same file.
font.setupHead(created=2082844800, modified=2082844800)
font.font.flavor = "woff2"
font.save(root / "assets/argam.woff2")

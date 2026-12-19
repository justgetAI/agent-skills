#!/usr/bin/env python3
"""Recolour one master SVG into named versions and export SVG, PDF and PNG. Shapes are never changed."""
import argparse
import copy
import re
import subprocess
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

from svg_shapes import geometry, load, outline, shapes, tag

ap = argparse.ArgumentParser(description=__doc__)
ap.add_argument("master", type=Path)
ap.add_argument("out", type=Path, nargs="?")
ap.add_argument("--name", help="file name prefix")
ap.add_argument("--version", action="append", default=[], help='"all-white=#FFFFFF" or "on-light=#111111,6:#E9601C"')
ap.add_argument("--png", default="256,512,1024,2048,4096", help="PNG widths")
ap.add_argument("--list", action="store_true", help="print shape numbers and stop")
a = ap.parse_args()

ET.register_namespace("", "http://www.w3.org/2000/svg")
master = load(a.master)
if a.list:
    for i, s in enumerate(shapes(master), 1):
        print(i, " ".join(geometry(s))[:90])
    sys.exit()
if not (a.out and a.name and a.version):
    ap.error("OUT, --name and at least one --version are needed")
if not master.get("viewBox"):
    sys.exit("master has no viewBox")
# Flat fills only. Anything else would be silently damaged by a recolour.
used = {tag(e) for e in master.iter()} & {"linearGradient", "radialGradient", "mask", "clipPath", "filter", "image", "use", "text", "pattern"}
source = a.master.read_text()
strokes = set(re.findall(r"\bstroke\s*[=:]\s*[\"']?\s*([^\"';}\s]+)", source)) - {"none"}
if used or strokes:
    sys.exit(f"master uses {', '.join(sorted(used)) or 'strokes'}: recolour this one by hand")

FILL = re.compile(r"(?<![\w-])fill\s*:[^;}]*;?", re.I)
for spec in a.version:
    version, _, colours = spec.partition("=")
    base, *overrides = colours.split(",")
    overrides = {int(k): v for k, v in (o.split(":") for o in overrides)}
    for c in [base, *overrides.values()]:
        if not re.fullmatch(r"#[0-9A-Fa-f]{6}", c):
            sys.exit(f"{version}: {c!r} is not a #RRGGBB colour")
    root = copy.deepcopy(master)
    for el in root.iter():
        # Drop only the fill colour. Rules such as fill-rule decide where the holes are.
        el.attrib.pop("fill", None)
        if el.get("style"):
            el.set("style", FILL.sub("", el.get("style")))
        if tag(el) == "style" and el.text:
            el.text = FILL.sub("", el.text)
    found = shapes(root)
    if bad := [k for k in overrides if not 1 <= k <= len(found)]:
        sys.exit(f"{version}: no shape {bad}, master has {len(found)}")
    for i, s in enumerate(found, 1):
        s.set("fill", overrides.get(i, base))
    files = {k: a.out / k / f"{a.name}-logo-{version}" for k in ("SVG", "PDF", "PNG")}
    for f in files.values():
        f.parent.mkdir(parents=True, exist_ok=True)
    svg = f"{files['SVG']}.svg"
    ET.ElementTree(root).write(svg, encoding="unicode")
    if outline(svg) != outline(a.master):
        Path(svg).unlink()
        sys.exit(f"{version}: recolouring changed the logo's outline, often from an unfilled or see-through shape. Recolour by hand.")
    subprocess.run(["rsvg-convert", "-f", "pdf", "-o", f"{files['PDF']}.pdf", svg], check=True)
    for w in a.png.split(","):
        subprocess.run(["rsvg-convert", "-w", w, "-o", f"{files['PNG']}-{w}px.png", svg], check=True)
    print("made", version)

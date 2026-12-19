#!/usr/bin/env python3
"""Open a handover zip the way a client would and report anything broken. Exits 1 on a problem."""
import argparse
import hashlib
import json
import re
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

from svg_shapes import geometry, load, shapes

# Words that tell a client about our process, not their brand.
DEFAULT_FORBID = [r"\bclaude\b", r"\bcodex\b", r"\bchatgpt\b", r"\bgpt-", r"\bgemini\b", r"\banthropic\b", r"\bopenai\b",
                  r"\bTODO\b", r"\bFIXME\b", r"lorem ipsum", r"localhost", r"/Users/", r"/home/\w"]
TEXT = {".txt", ".md", ".css", ".json", ".svg", ".html"}
FONT = {".ttf", ".otf", ".woff", ".woff2"}

ap = argparse.ArgumentParser(description=__doc__)
ap.add_argument("zip", type=Path)
ap.add_argument("--master", type=Path, required=True, help="the live logo SVG")
ap.add_argument("--book", type=Path, help="the approved PDF; the zip must hold the same file")
ap.add_argument("--forbid", action="append", default=[], help="extra text that must not appear")
a = ap.parse_args()

problems, notes = [], []
run = lambda *c: subprocess.run(c, check=True, capture_output=True, text=True).stdout


def outline(svg):
    """The logo's silhouette. Catches moved, stretched or filled-in shapes that path data alone misses."""
    png = subprocess.run(["rsvg-convert", "-w", "512", str(svg)], check=True, capture_output=True).stdout
    return subprocess.run(["magick", "png:-", "-alpha", "extract", "-depth", "8", "gray:-"], input=png, check=True, capture_output=True).stdout


sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
master = [geometry(s) for s in shapes(load(a.master))]
if not master:
    sys.exit("master has no shapes")
master_outline = outline(a.master)
patterns = [re.compile(p, re.I) for p in DEFAULT_FORBID + [re.escape(f) for f in a.forbid]]


def hits(text):
    flat = re.sub(r"\s+", " ", text)
    return [flat[max(0, m.start() - 25):m.end() + 25] for p in patterns for m in p.finditer(flat)]


if not hits("planted lorem\nipsum"):
    sys.exit("text search is broken: it missed the planted word")

with tempfile.TemporaryDirectory() as tmp:
    root = Path(tmp)
    with zipfile.ZipFile(a.zip) as z:
        z.extractall(root)
    files = sorted(p for p in root.rglob("*") if p.is_file())
    searched = logos = 0
    for p in files:
        rel, ext, text = p.relative_to(root), p.suffix.lower(), ""
        if p.name in {".DS_Store", "Thumbs.db"} or "__MACOSX" in rel.parts:
            problems.append(f"{rel}: system file")
            continue
        try:
            if not p.stat().st_size:
                raise ValueError("empty file")
            if ext in TEXT:
                text = p.read_text()
            if ext == ".json":
                json.loads(text)
            elif ext == ".svg":
                drawn = outline(p)
                if re.search(r"\blogos?\b", " ".join(rel.parts[:-1][-2:]), re.I):  # icons may hold only the mark
                    logos += 1
                    if drawn != master_outline or [geometry(s) for s in shapes(load(p))] != master:
                        problems.append(f"{rel}: shapes differ from the master logo")
            elif ext in {".png", ".jpg", ".jpeg", ".ico", ".webp"}:
                run("magick", "identify", str(p))
            elif ext == ".pdf":
                text = run("pdftotext", str(p), "-")
                pages = re.search(r"Pages:\s+(\d+)", run("pdfinfo", str(p)))[1]
                notes.append(f"{rel}: {pages} page(s)")
            elif ext in FONT:
                licence = [q.name for q in p.parent.iterdir() if re.search(r"licen[cs]e|OFL", q.name, re.I)]
                if licence:
                    notes.append(f"{rel}: ships with {licence[0]}, confirm it allows passing the font on")
                else:
                    problems.append(f"{rel}: font without a licence file beside it")
            elif ext not in TEXT:
                problems.append(f"{rel}: unexpected file type, remove it or check it by hand")
        except Exception as e:
            problems.append(f"{rel}: {getattr(e, 'stderr', '') or e}".strip())
        if text:
            searched += 1
            problems += [f"{rel}: contains '...{h}...'" for h in hits(text)]
    if a.book and sha(a.book) not in {sha(p) for p in files if p.suffix.lower() == ".pdf"}:
        problems.append("the approved book is not in the zip (missing or a different export)")
    if not logos:
        problems.append("no SVG found in a Logo folder, so no logo was compared with the master")
    if not any(p.name.lower().startswith("readme") for p in files):
        problems.append("no README")

print(f"{len(files)} files opened, {logos} SVGs compared with the master, text searched in {searched}")
for n in notes:
    print("note ", n)
for x in problems:
    print("PROBLEM", x)
print("FAILED" if problems else "PASSED", f"({len(problems)} problems)")
sys.exit(bool(problems))

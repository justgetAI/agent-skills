"""Shared by build_logos.py and check_pack.py: the drawable shapes of an SVG."""
import re
import xml.etree.ElementTree as ET

GEOMETRY = {
    "path": ["d"], "rect": ["x", "y", "width", "height", "rx", "ry"], "circle": ["cx", "cy", "r"],
    "ellipse": ["cx", "cy", "rx", "ry"], "polygon": ["points"], "polyline": ["points"], "line": ["x1", "y1", "x2", "y2"],
}


def tag(el):
    return el.tag.rsplit("}", 1)[-1] if isinstance(el.tag, str) else ""


def draws(d):
    """True if the path has a drawing command, or a move with extra points, which SVG reads as lines."""
    if re.search(r"[HVLCSQTA]", d, re.I):
        return True
    return any(len(re.findall(r"[-+]?(?:\d+\.?\d*|\.\d+)", part)) > 2 for part in re.split(r"[Mm]", d))


def shapes(root):
    """Shapes in document order, skipping paths that only move and draw nothing."""
    found = []
    for el in root.iter():
        if tag(el) not in GEOMETRY:
            continue
        if tag(el) == "path" and not draws(el.get("d", "")):
            continue
        found.append(el)
    return found


def geometry(el):
    return (tag(el), *(re.sub(r"\s+", " ", el.get(a, "")).strip() for a in GEOMETRY[tag(el)]), el.get("transform", ""))


def load(path):
    return ET.parse(path).getroot()

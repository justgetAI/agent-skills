"""Shared by build_logos.py and check_pack.py: the drawable shapes of an SVG."""
import re
import xml.etree.ElementTree as ET

GEOMETRY = {
    "path": ["d"], "rect": ["x", "y", "width", "height", "rx", "ry"], "circle": ["cx", "cy", "r"],
    "ellipse": ["cx", "cy", "rx", "ry"], "polygon": ["points"], "polyline": ["points"], "line": ["x1", "y1", "x2", "y2"],
}


def tag(el):
    return el.tag.rsplit("}", 1)[-1] if isinstance(el.tag, str) else ""


def shapes(root):
    """Shapes in document order, skipping paths that only move and draw nothing."""
    found = []
    for el in root.iter():
        if tag(el) not in GEOMETRY:
            continue
        if tag(el) == "path" and not re.search(r"[a-ln-zA-LN-Z]", el.get("d", "")):
            continue
        found.append(el)
    return found


def geometry(el):
    return (tag(el), *(re.sub(r"\s+", " ", el.get(a, "")).strip() for a in GEOMETRY[tag(el)]), el.get("transform", ""))


def load(path):
    return ET.parse(path).getroot()

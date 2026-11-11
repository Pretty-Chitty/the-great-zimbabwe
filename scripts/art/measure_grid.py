"""Measure the printed 6x6 square grid on each map tile scan.

Cream squares are bright and unsaturated; the gaps between them are tan paper. For each axis, the fraction of
cream pixels per column/row (over the cells that are blank land, from src/data/map-tiles.json) gives six peaks.
Fit one regular grid per axis by least squares and assert the residual is small.
"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "art-src" / "tts"
TILES = json.loads((ROOT / "src" / "data" / "map-tiles.json").read_text())["tiles"]
FILE = {0: "tile0_start.png", **{i: f"tile{i}.png" for i in range(1, 11)}}


def cream_mask(im):
    a = im.astype(float) / 255
    mx, mn = a.max(2), a.min(2)
    sat = (mx - mn) / np.maximum(mx, 1e-6)
    return (mx > 0.72) & (sat < 0.22)


def runs(profile, thr):
    on = profile > thr
    out, start = [], None
    for i, v in enumerate(on):
        if v and start is None: start = i
        if not v and start is not None: out.append((start, i - 1)); start = None
    if start is not None: out.append((start, len(on) - 1))
    return [r for r in out if r[1] - r[0] > 20]


def fit_axis(rs, size):
    # A row or column that is all water has no cream run, so index each run by where it sits on a nominal grid.
    approx = size / 6
    starts = np.array([r[0] for r in rs], float); ends = np.array([r[1] for r in rs], float)
    i = np.round((starts + ends) / 2 / approx - 0.5).astype(int)
    assert len(set(i)) == len(i) and i.min() >= 0 and i.max() <= 5, f"runs do not index onto a 6-grid: {rs}"
    ps, os_ = np.polyfit(i, starts, 1); pe, oe = np.polyfit(i, ends, 1)
    pitch = (ps + pe) / 2
    res = max(np.abs(starts - (os_ + i * ps)).max(), np.abs(ends - (oe + i * pe)).max())
    return dict(pitch=pitch, first_start=os_, first_end=oe, width=oe - os_ + 1, residual=res)


def measure(tid):
    im = np.asarray(Image.open(SRC / FILE[tid]).convert("RGB"))
    h, w, _ = im.shape
    m = cream_mask(im)
    out = {}
    for axis in ("x", "y"):
        prof = m.mean(0) if axis == "x" else m.mean(1)
        # rows/columns crossed by water or features have fewer cream pixels: lower the bar until six runs appear
        # keep only whole squares (a run cut short by a resource or the water's edge would skew the fit)
        best = []
        for thr in (0.35, 0.3, 0.25, 0.2):
            rs = [r for r in runs(prof, thr) if 62 <= r[1] - r[0] <= 74]
            if len(rs) > len(best) and len(rs) <= 6: best = rs
        assert len(best) >= 4, f"tile {tid} {axis}: found only {len(best)} square runs {best}"
        out[axis] = fit_axis(best, w if axis == "x" else h)
        out[axis]["runs"] = len(best)
        assert out[axis]["residual"] < 4, f"tile {tid} {axis}: residual {out[axis]['residual']:.1f}px"
    return dict(size=[w, h], **out)


if __name__ == "__main__":
    res = {t["id"]: measure(t["id"]) for t in TILES}
    for tid, r in res.items():
        print(tid, r["size"], *(f"{a}({r[a]['runs']}): pitch {r[a]['pitch']:.2f} sq {r[a]['first_start']:.1f}..{r[a]['first_end']:.1f} w {r[a]['width']:.1f} res {r[a]['residual']:.1f}" for a in "xy"))
    if len(sys.argv) > 1:
        Path(sys.argv[1]).write_text(json.dumps(res, indent=1))

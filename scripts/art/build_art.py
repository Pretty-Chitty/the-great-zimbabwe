#!/usr/bin/env python3
"""Build every shipped image from the TTS mod scans in art-src/tts, then ship them into src/assets.

usage: python3 -I scripts/art/build_art.py

Stage 1 cuts into art-build/ (cheap, as many cuts as we like). Stage 2 empties each sprite folder (sprite.json
survives) and copies only what MANIFEST names, so nothing stale can ride along.

The map is data (src/data/map-tiles.json): a tile is a blank 6x6 grid background with separate chits for its
water squares, printed resources and starting areas. So the map tile scans are cut into ingredients:
  - blank grid backgrounds (a scan with its feature cells replaced by blank cells from the same scan),
  - water square textures (the painted inside of water cells, several variants),
  - the starting-area square.
Wooden pieces are traced from the mod's token images into src/geometry/shapes.ts.
"""
import json, shutil
from pathlib import Path
import numpy as np
import cv2
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "art-src" / "tts"
BUILD = ROOT / "art-build"
ASSETS = ROOT / "src" / "assets"
TILES = {t["id"]: t for t in json.loads((ROOT / "src" / "data" / "map-tiles.json").read_text())["tiles"]}
TILE_FILE = {0: "tile0_start.png", **{i: f"tile{i}.png" for i in range(1, 11)}}

CELL = 83                      # px per map square in the aligned tile images (6 cells = 498 px)
SQUARE_INSET = 7               # the printed cream square sits 7 px inside its cell on every side (measured: gap 14 px)


def rgb(path):
    return np.asarray(Image.open(path).convert("RGB"))


def save_jpg(a, path, q=90):
    path.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(a.astype(np.uint8)).save(path, quality=q)


def save_png(a, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(a.astype(np.uint8)).save(path)


# ---------------------------------------------------------------- map tiles: align to the printed grid

def measure_grid():
    import importlib.util
    spec = importlib.util.spec_from_file_location("measure_grid", ROOT / "scripts" / "art" / "measure_grid.py")
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    return {tid: m.measure(tid) for tid in TILES}


def aligned_tile(tid, g):
    """The scan cropped so its 6x6 cells land exactly on a 498x498 image (cell i spans i*83..(i+1)*83)."""
    im = rgb(SRC / TILE_FILE[tid])
    box = []
    for axis in "xy":
        a = g[axis]
        gap = a["pitch"] - a["width"]
        start = a["first_start"] - gap / 2
        box.append((start, start + 6 * a["pitch"]))
    (x0, x1), (y0, y1) = box
    pad = 12
    padded = cv2.copyMakeBorder(im, pad, pad, pad, pad, cv2.BORDER_REPLICATE)
    src = np.float32([[x0 + pad, y0 + pad], [x1 + pad, y0 + pad], [x0 + pad, y1 + pad]])
    dst = np.float32([[0, 0], [6 * CELL, 0], [0, 6 * CELL]])
    M = cv2.getAffineTransform(src, dst)
    return cv2.warpAffine(padded, M, (6 * CELL, 6 * CELL), flags=cv2.INTER_AREA)


def cell(a, r, c, inset=0):
    return a[r * CELL + inset:(r + 1) * CELL - inset, c * CELL + inset:(c + 1) * CELL - inset]


def clean_cells(aligned):
    """Donor cells (square + half the gap round it) with no feature in or beside them, grouped by where they sit on
    the tile (corner / edge / interior), so a background's edge cells keep the tile's printed border."""
    cls = lambda i: 0 if i == 0 else 2 if i == 5 else 1
    pools = {}
    for tid, a in aligned.items():
        rows = TILES[tid]["rows"]
        for r in range(6):
            for c in range(6):
                near = [(r, c), (r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1)]
                if all(rows[rr][cc] == "." for rr, cc in near if 0 <= rr < 6 and 0 <= cc < 6):
                    pools.setdefault((cls(r), cls(c)), []).append((tid, r, c))
    for k in [(a, b) for a in range(3) for b in range(3)]:
        assert len(pools.get(k, [])) >= 3, f"too few clean donor cells of class {k}: {pools.get(k)}"
    return pools, cls


def blank_background(seed, aligned, pools, cls):
    """A blank 6x6 grid built from 36 real blank cells, each from a clean cell in the same position class. Each
    donor is taken with a margin and the margins are blended (tent weights) so the paper gaps join without seams."""
    m = 8
    n = 6 * CELL
    padded = {tid: cv2.copyMakeBorder(a, m, m, m, m, cv2.BORDER_REFLECT) for tid, a in aligned.items()}
    ramp = np.minimum(np.arange(CELL + 2 * m) + 0.5, (CELL + 2 * m) - np.arange(CELL + 2 * m) - 0.5)
    ramp = np.clip(ramp / (2 * m), 0, 1)
    w = (ramp[:, None] * ramp[None, :])[..., None]
    acc = np.zeros((n + 2 * m, n + 2 * m, 3), np.float64)
    wsum = np.zeros((n + 2 * m, n + 2 * m, 1), np.float64)
    rng = np.random.default_rng(seed)
    for r in range(6):
        for c in range(6):
            pool = pools[(cls(r), cls(c))]
            tid, dr, dc = pool[rng.integers(len(pool))]
            crop = padded[tid][dr * CELL:dr * CELL + CELL + 2 * m, dc * CELL:dc * CELL + CELL + 2 * m]
            acc[r * CELL:r * CELL + CELL + 2 * m, c * CELL:c * CELL + CELL + 2 * m] += w * crop
            wsum[r * CELL:r * CELL + CELL + 2 * m, c * CELL:c * CELL + CELL + 2 * m] += w
    out = acc / np.maximum(wsum, 1e-6)
    return out[m:m + n, m:m + n]


def build_map(grid):
    aligned = {tid: aligned_tile(tid, grid[tid]) for tid in TILES}
    pools, cls = clean_cells(aligned)
    for tid, a in aligned.items():
        save_jpg(a, BUILD / "aligned" / f"tile{tid}.jpg")
    for seed in range(6):
        save_jpg(blank_background(seed, aligned, pools, cls), BUILD / "bg" / f"bg{seed}.jpg")
    # water textures: the painted inside of a water cell, a few px clear of its edges, from several scans
    WATER = [(1, 1, 4), (2, 2, 1), (3, 1, 1), (4, 2, 2), (5, 1, 2), (6, 0, 3), (7, 4, 1), (8, 2, 5), (10, 1, 0)]
    for i, (tid, r, c) in enumerate(WATER):
        assert TILES[tid]["rows"][r][c] == "W", f"tile {tid} cell {r},{c} is not water"
        w = cell(aligned[tid], r, c, inset=SQUARE_INSET + 2)
        save_jpg(cv2.resize(w, (128, 128), interpolation=cv2.INTER_CUBIC), BUILD / "water" / f"water{i}.jpg")
    # starting areas: every one on the start tile; the cleanest ships
    for r in range(6):
        for c in range(6):
            if TILES[0]["rows"][r][c] == "S":
                s = cell(aligned[0], r, c, inset=SQUARE_INSET - 1)
                save_jpg(cv2.resize(s, (128, 128), interpolation=cv2.INTER_CUBIC), BUILD / "start" / f"start_{r}{c}.jpg")
    # printed resources, for comparing against the shaman tile scans (which ship as the canonical resource)
    for tid, t in TILES.items():
        for r in range(6):
            for c in range(6):
                ch = t["rows"][r][c]
                if ch in "CTID":
                    s = cell(aligned[tid], r, c, inset=SQUARE_INSET - 1)
                    save_jpg(cv2.resize(s, (128, 128)), BUILD / "printed" / f"{ch}_t{tid}_{r}{c}.jpg")
    return aligned


# ---------------------------------------------------------------- cards

TECH_SHEET = [  # sheet_Gcard_E_10x7.jpg, row-major from the top left (761 x 500 cells)
    "DiamondCutter1", "DiamondCutter2", "IvoryCarver1", "IvoryCarver2", "Potter1", "Potter2",
    "Sculptor1", "Sculptor2", "ThroneMaker1", "ThroneMaker2", "VesselMaker1", "VesselMaker2",
    "WoodCarver1", "WoodCarver2",
]
GOD_SHEET = [  # sheet_card1_E_10x7.jpg, row-major (500 x 764 cells)
    "godAnansi", "godAtete", "godDziva", "godElegua", "godEngai", "godEshu", "godGu", "godObatala",
    "godQamata", "godShadipinyi", "godTsuiGoab", "godXango",
    "specBuilder", "specHerd", "specNomads", "specRainCeremony", "specShaman",
]


# Printed text is removed from the card art and drawn by the card faces instead, larger and crisp. Boxes are
# (x0, y0, x1, y1) in the card's own pixels: where the white title / VR text is printed. A god or specialist's
# rules text is found per card (it runs from 1 to 4 lines up from the bottom edge).
TECH_TEXT = [(370, 0, 761, 80), (500, 70, 761, 185)]
GOD_TITLE = (0, 0, 500, 205)   # from the left edge: "Rain Ceremony" spans the card


def white_strokes(card):
    """Thin pure-white strokes: the printed text (white top-hat, bright, unsaturated)."""
    grey = cv2.cvtColor(card, cv2.COLOR_RGB2GRAY)
    hat = cv2.morphologyEx(grey, cv2.MORPH_TOPHAT, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31)))
    sat = cv2.cvtColor(card, cv2.COLOR_RGB2HSV)[..., 1]
    return (hat > 38) & (grey > 150) & (sat < 90)


def rules_box(strokes, w, h):
    """The rules-text block: rows with text strokes, from the bottom edge up, allowing the gap between lines."""
    density = strokes[:, 20:w - 20].sum(1)
    top, gap = h, 0
    for y in range(h - 1, h // 2, -1):
        if density[y] > 12: top, gap = y, 0
        else:
            gap += 1
            if gap > 22 and top < h: break
    # the longest printed text (Builder) is four lines, 123 px; a white illustration above the text (Obatala's
    # mask) would otherwise join the block
    top = max(top, h - 160)
    return (0, top - 6, w, h)


def strip_text(card, boxes):
    strokes = white_strokes(card)
    region = np.zeros(strokes.shape, bool)
    for x0, y0, x1, y1 in boxes:
        region[y0:y1, x0:x1] = True
    mask = (strokes & region).astype(np.uint8) * 255
    mask = cv2.dilate(mask, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    return cv2.inpaint(card, mask, 7, cv2.INPAINT_TELEA), mask


# The table: a photographed wood top (ambientCG Wood049, CC0; the developer asked for "an actual table, or dirt").
# Ground103, a dry packed earth, is the alternative: set TABLE_SOURCE to it.
TABLE_SOURCE = ROOT / "art-src" / "cc0" / "Wood049_Color.jpg"


def build_table():
    """The table's grain only: greyscale, centred on mid-grey with more contrast, so the colour laid over it in each
    panel is the only colour (a coloured surface shifts every tint: black read as blue, yellow as green). The source
    tiles seamlessly, so the panels repeat it plainly."""
    top = rgb(TABLE_SOURCE).astype(np.float32)
    grey = top @ np.array([0.299, 0.587, 0.114], np.float32)
    grey = np.clip(128 + (grey - grey.mean()) * 1.8, 0, 255)
    save_jpg(np.repeat(grey[..., None], 3, axis=2), BUILD / "table" / "table.jpg")


def build_tabs():
    board = rgb(SRC / "vp_track_board_en.png")
    save_jpg(board[165:380, 1130:1345], BUILD / "tabs" / "tabKings.jpg")        # the level-5 "Scoring" ziggurat
    gu = rgb(BUILD / "cardart" / "godGu.jpg")
    save_jpg(gu[110:300, 95:285], BUILD / "tabs" / "tabGods.jpg")             # Gu's figure


# ---------------------------------------------------------------- technology card icons (wreaths = VP, cattle = cost)

def _kind(sheet_name):
    return sheet_name[0].lower() + sheet_name[1:-1]


def tech_table():
    """Cost and VP per craftsman, read from src/consts.ts, so the print can check the data (cross-foot)."""
    import re
    src = (ROOT / "src" / "consts.ts").read_text()
    rows = re.findall(r'kind: "(\w+)".*?cost: (\d+), vp: (\d+)', src)
    assert len(rows) == 7, f"expected 7 craftsman rows in consts.ts, got {len(rows)}"
    return {k: (int(c), int(v)) for k, c, v in rows}


def gold_mask(card):
    hsv = cv2.cvtColor(card, cv2.COLOR_RGB2HSV).astype(int)
    m = (hsv[..., 0] >= 12) & (hsv[..., 0] <= 35) & (hsv[..., 1] > 110) & (hsv[..., 2] > 120)
    m[:330] = False
    m[:, 380:] = False
    return m


def white_mask(card):
    m = card.min(2) > 205
    m[:250] = False
    m[:, :240] = False
    return m


def icon_instances(card, kind):
    """Bounding boxes of each printed wreath and cow on a technology card."""
    out = {}
    # a wreath's leaves join under a 7 px closing; neighbouring wreaths (gap ~6 px) do not until 11
    for name, mask, close, (wmin, wmax) in [("wreath", gold_mask(card), 7, (60, 90)), ("cow", white_mask(card), 5, (60, 95))]:
        m = cv2.morphologyEx(mask.astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (close, close)))
        n, lab, st, ce = cv2.connectedComponentsWithStats(m)
        boxes = [tuple(st[i, :4]) for i in range(1, n) if wmin <= st[i, 2] <= wmax and st[i, 4] > 400]
        out[name] = sorted(boxes, key=lambda b: (round(b[1] / 40), b[0]))
    return out


def soft(card, name):
    a = card.astype(np.float32)
    if name == "cow":
        # the cattle are white with grey shading; what is round them is dark, or strongly coloured
        hsv = cv2.cvtColor(card, cv2.COLOR_RGB2HSV).astype(np.float32)
        return np.clip((hsv[..., 2] - 135) / 40, 0, 1) * np.clip((75 - hsv[..., 1]) / 30, 0, 1)
    hsv = cv2.cvtColor(card, cv2.COLOR_RGB2HSV).astype(np.float32)
    hue = ((hsv[..., 0] >= 10) & (hsv[..., 0] <= 37)).astype(np.float32)
    return hue * np.clip((hsv[..., 1] - 80) / 60, 0, 1) * np.clip((hsv[..., 2] - 100) / 60, 0, 1)


def average_icon(patches, up=8):
    """Upsample each patch, shift it so its centre of mass sits at the patch centre (subpixel; robust for solid
    silhouettes), and take the median (robust to a neighbour's stray edge or a speck of print)."""
    out = []
    for p in patches:
        b_ = cv2.resize(p, None, fx=up, fy=up, interpolation=cv2.INTER_CUBIC)
        mo = cv2.moments(np.clip(b_, 0, 1))
        cx, cy = mo["m10"] / mo["m00"], mo["m01"] / mo["m00"]
        M = np.float32([[1, 0, b_.shape[1] / 2 - cx], [0, 1, b_.shape[0] / 2 - cy]])
        out.append(cv2.warpAffine(b_, M, (b_.shape[1], b_.shape[0]), flags=cv2.INTER_LINEAR))
    return np.median(out, axis=0).astype(np.float32)


def trace_icon(mean, min_frac=0.002, eps=0.9):
    m = (cv2.GaussianBlur(mean, (0, 0), 2.0) > 0.5).astype(np.uint8)
    # fill pinholes (print speckle that survived the average)
    filled = m.copy()
    h_, w_ = m.shape
    flood = np.zeros((h_ + 2, w_ + 2), np.uint8)
    cv2.floodFill(filled, flood, (0, 0), 1)
    m = m | (1 - filled)
    cnts, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    total = m.sum()
    cnts = [c for c in cnts if cv2.contourArea(c) > min_frac * total]
    pts = np.concatenate([c[:, 0, :] for c in cnts]).astype(float)
    x0, y0 = pts.min(0); x1, y1 = pts.max(0)
    s = max(x1 - x0, y1 - y0)
    paths = []
    for c in cnts:
        poly = cv2.approxPolyDP(c, eps, True)[:, 0, :].astype(float)
        paths.append([[round((x - (x0 + x1) / 2) / s, 4), round((y - (y0 + y1) / 2) / s, 4)] for x, y in poly])
    return paths, round((x1 - x0) / s, 4), round((y1 - y0) / s, 4), m


def build_tech_icons(cards):
    """cards: {sheet name: card image}. Writes src/geometry/cardIcons.ts and returns the icon masks for stripping."""
    table = tech_table()
    PATCH = {"wreath": (88, 84), "cow": (96, 60)}     # cows print in rows 60 px apart: keep the next row out
    patches = {"wreath": [], "cow": []}
    layout, sizes = {}, {"wreath": [], "cow": []}
    for name, card in cards.items():
        kind = _kind(name)
        inst = icon_instances(card, kind)
        cost, vp = table[kind]
        assert len(inst["wreath"]) == vp, f"{name}: {len(inst['wreath'])} wreaths printed, consts says vp {vp}"
        assert len(inst["cow"]) == cost, f"{name}: {len(inst['cow'])} cattle printed, consts says cost {cost}"
        for fam in ("wreath", "cow"):
            pw, ph = PATCH[fam]
            sc = soft(card, fam)
            for x, y, w, h in inst[fam]:
                cx, cy = x + w / 2, y + h / 2
                sizes[fam].append(w)
                M = np.float32([[1, 0, pw / 2 - cx], [0, 1, ph / 2 - cy]])
                patches[fam].append(cv2.warpAffine(sc, M, (pw, ph), flags=cv2.INTER_LINEAR))
        if name.endswith("1"):
            def centres(boxes):
                cs = [[x + w / 2, y + h / 2] for x, y, w, h in boxes]
                rows = {}
                for c in cs:
                    rows.setdefault(round(c[1] / 40), []).append(c)
                for r in rows.values():             # one straight line per printed row
                    my = sum(c[1] for c in r) / len(r)
                    for c in r: c[1] = my
                return [[round(x, 1), round(y, 1)] for x, y in cs]
            layout[kind] = {"wreaths": centres(inst["wreath"]), "cows": centres(inst["cow"])}
    icons = {}
    for fam in ("wreath", "cow"):
        mean = average_icon(patches[fam])
        paths, w, h, m = trace_icon(mean)
        save_png((m * 255).astype(np.uint8), BUILD / "icons" / f"{fam}_mask.png")
        icons[fam] = dict(paths=paths, w=w, h=h, px=float(np.median(sizes[fam])), n=len(patches[fam]))
    # the printed colours
    def core(c):  # the solid middle of the leaves, not their antialiased edges
        hsv = cv2.cvtColor(c, cv2.COLOR_RGB2HSV)
        return c[gold_mask(c) & (hsv[..., 1] > 190) & (hsv[..., 2] > 175)]
    gold = np.median(np.concatenate([core(c) for c in cards.values()]), axis=0)
    out = ROOT / "src" / "geometry" / "cardIcons.ts"
    lines = [
        "// Generated by scripts/art/build_art.py: every printed wreath and cow on the 14 technology cards, aligned,",
        "// averaged at 8x and traced. Do not edit; rerun the script.",
        f"// {icons['wreath']['n']} wreaths and {icons['cow']['n']} cattle; counts asserted against consts.ts (vp, cost).",
        "",
        "/** Paths are normalised: centred, longer side 1, y down. `px` is the printed width on a 761 px card. */",
    ]
    for fam in ("wreath", "cow"):
        i = icons[fam]
        lines.append(f"export const {fam}Icon = {{ w: {i['w']}, h: {i['h']}, px: {i['px']:.1f}, paths: {json.dumps(i['paths'])} as [number, number][][] }};")
    lines.append(f'export const wreathGold = "{hexcol(gold)}";')
    lines.append("/** Where each technology card prints its wreaths and cattle (centres, px on the 761 x 500 card). */")
    lines.append(f"export const techIconLayout: Record<string, {{ wreaths: [number, number][]; cows: [number, number][] }}> = {json.dumps(layout)};")
    out.write_text("\n".join(lines) + "\n")
    print("icons:", {f: (icons[f]["n"], len(icons[f]["paths"]), sum(len(p) for p in icons[f]["paths"])) for f in icons})


def strip_icons(card):
    """Remove the printed wreaths and cattle (the face draws them as vectors)."""
    m = (gold_mask(card) | white_mask(card)).astype(np.uint8) * 255
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
    m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    return cv2.inpaint(card, m, 7, cv2.INPAINT_TELEA)


# Every technology card's good panel and its object lie inside PANEL (measured: panels span x 169–531, y 34–330).
# The title and VR are drawn larger than printed and reach over the panel's top-right corner, so the panel moves down
# and to the left — only as far as there is real paper beside it to mirror into the gap it leaves (22 px above the
# rectangle; the paper right of it), since synthesised paper shows as a smooth patch.
PANEL = (160, 22, 540, 338)
PANEL_SHIFT = (-15, 22)


def move_panel(card):
    x0, y0, x1, y1 = PANEL
    dx, dy = PANEL_SHIFT
    assert dy <= y0 and -dx <= card.shape[1] - x1, "the mirrored fill needs that much paper beside the panel"
    f = card.astype(np.float32)
    base = f.copy()
    for i in range(dy):                       # the band it leaves at the top: the rows above, mirrored down
        base[y0 + i, x0:x1] = f[y0 - 1 - i, x0:x1]
    for j in range(-dx):                      # the band it leaves on the right: the columns beyond, mirrored in
        base[y0:y1, x1 - 1 - j] = f[y0:y1, x1 + j]
    ph, pw = y1 - y0, x1 - x0
    a = np.ones((ph, pw), np.float32)
    ramp = 12
    for i in range(ramp):
        v = (i + 1) / (ramp + 1)
        a[i, :] = np.minimum(a[i, :], v); a[-1 - i, :] = np.minimum(a[-1 - i, :], v)
        a[:, i] = np.minimum(a[:, i], v); a[:, -1 - i] = np.minimum(a[:, -1 - i], v)
    region = base[y0 + dy:y1 + dy, x0 + dx:x1 + dx]
    base[y0 + dy:y1 + dy, x0 + dx:x1 + dx] = region * (1 - a[..., None]) + f[y0:y1, x0:x1] * a[..., None]
    return np.clip(base, 0, 255).astype(np.uint8)


def build_cards():
    sheet = rgb(SRC / "sheet_Gcard_E_10x7.jpg")
    tech = {}
    for i, name in enumerate(TECH_SHEET):
        r, c = divmod(i, 10)
        tech[name] = sheet[r * 500:(r + 1) * 500, c * 761:(c + 1) * 761]
    build_tech_icons(tech)
    for name, card in tech.items():
        save_jpg(card, BUILD / "cards" / f"tech{name}.jpg")
        clean, mask = strip_text(strip_icons(card), TECH_TEXT)
        clean = move_panel(clean)
        save_jpg(clean, BUILD / "cardart" / f"tech{name}.jpg")
        save_png(mask, BUILD / "cardmask" / f"tech{name}.png")
    sheet = rgb(SRC / "sheet_card1_E_10x7.jpg")
    for i, name in enumerate(GOD_SHEET):
        r, c = divmod(i, 10)
        card = sheet[r * 764:(r + 1) * 764, c * 500:(c + 1) * 500]
        save_jpg(card, BUILD / "cards" / f"{name}.jpg")
        clean, mask = strip_text(card, [GOD_TITLE, rules_box(white_strokes(card), 500, 764)])
        save_jpg(clean, BUILD / "cardart" / f"{name}.jpg")
        save_png(mask, BUILD / "cardmask" / f"{name}.png")


# ---------------------------------------------------------------- traced wooden pieces

def trace(path, eps_frac=0.008):
    """Largest alpha contour, simplified, normalised so the shape's longer side is 1 and it is centred."""
    a = np.asarray(Image.open(path).convert("RGBA"))
    mask = (a[..., 3] > 128).astype(np.uint8)
    cnts, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    c = max(cnts, key=cv2.contourArea)
    eps = eps_frac * cv2.arcLength(c, True)
    poly = cv2.approxPolyDP(c, eps, True)[:, 0, :].astype(float)
    x0, y0 = poly.min(0); x1, y1 = poly.max(0)
    s = max(x1 - x0, y1 - y0)
    pts = (poly - [(x0 + x1) / 2, (y0 + y1) / 2]) / s
    pts[:, 1] *= -1                                       # image y runs down; the table's y runs up
    colour = cv2.mean(a[..., :3], mask=mask)[:3]
    return pts, (x1 - x0) / s, (y1 - y0) / s, colour


def hexcol(c):
    return "#%02x%02x%02x" % tuple(int(round(v)) for v in c)


def build_shapes():
    shapes = {}
    for name, f in [("shield", "shield_red.png"), ("cattle", "cattle_silver_1.png"), ("used", "used_marker.png")]:
        pts, w, h, col = trace(SRC / f)
        assert 6 <= len(pts) <= 80, f"{name}: traced {len(pts)} points"
        shapes[name] = dict(w=round(w, 4), h=round(h, 4), points=[[round(x, 4), round(y, 4)] for x, y in pts], colour=hexcol(col))
    colours = {}
    for c in ["red", "green", "yellow", "black", "white"]:
        _, _, _, col = trace(SRC / f"shield_{c}.png")
        colours[c] = hexcol(col)
    colours["cattleSilver"] = shapes["cattle"]["colour"]
    colours["cattleGold"] = hexcol(trace(SRC / "cattle_gold_3.png")[3])
    colours["usedWood"] = shapes["used"]["colour"]
    out = ROOT / "src" / "geometry" / "shapes.ts"
    out.parent.mkdir(parents=True, exist_ok=True)
    lines = ["// Generated by scripts/art/build_art.py from the TTS mod's token images. Do not edit; rerun the script.",
             "// Outlines are normalised: centred, longer side 1, y up.", ""]
    for name, s in shapes.items():
        lines.append(f"export const {name}Outline = {{ w: {s['w']}, h: {s['h']}, points: {json.dumps(s['points'])} as [number, number][] }};")
    lines.append("")
    lines.append(f"/** Colours sampled from the token scans (the wood of each player colour, the cattle, the used marker). */")
    lines.append(f"export const sampledColours = {json.dumps(colours, indent=2)} as const;")
    out.write_text("\n".join(lines) + "\n")
    return shapes, colours


# ---------------------------------------------------------------- ship

def jpg_from(src, dst, size=None):
    im = Image.open(src).convert("RGB")
    if size: im = im.resize(size, Image.LANCZOS)
    dst.parent.mkdir(parents=True, exist_ok=True)
    im.save(dst, quality=92)


MANIFEST = {
    # folder -> {shipped file name: build file (relative to art-build) or ("src", tts file)}
    "map": {
        "bgA.jpg": "bg/bg0.jpg", "bgB.jpg": "bg/bg1.jpg", "bgC.jpg": "bg/bg2.jpg",
        # seven water squares: water6 (very dark) and water8 (green) are left out
        **{f"water{i}.jpg": f"water/water{j}.jpg" for i, j in enumerate([0, 1, 2, 3, 4, 5, 7])},
        "start.jpg": "start/start_02.jpg",
        "clay.jpg": ("src", "resource_clay.png"), "wood.jpg": ("src", "resource_wood.png"),
        "ivory.jpg": ("src", "resource_ivory.png"), "diamond.jpg": ("src", "resource_diamond.png"),
        "rainWater.jpg": ("src", "water_1x2.png"),
    },
    "craftsmen": {
        "potter.jpg": ("src", "craftsman_potter_1x2.png"), "woodCarver.jpg": ("src", "craftsman_woodcarver_1x2.png"),
        "throneMaker.jpg": ("src", "craftsman_thronemaker_1x2.png"), "ivoryCarver.jpg": ("src", "craftsman_ivorycarver_2x2.png"),
        "diamondCutter.jpg": ("src", "craftsman_diamondcutter_2x2.png"), "sculptor.jpg": ("src", "craftsman_sculptor_2x2.png"),
        "vesselMaker.jpg": ("src", "craftsman_vesselmaker_2x2.png"),
    },
    # card art with the printed text removed: the faces draw title, VR and rules text themselves
    # (the two cards of a technology differ only in their VR, which is drawn: one image per technology)
    "cards": {**{f"tech{n[:-1]}.jpg": f"cardart/tech{n}.jpg" for n in TECH_SHEET if n.endswith("1")},
              **{f"{n}.jpg": f"cardart/{n}.jpg" for n in GOD_SHEET}},
    "boards": {
        "vpBoard.jpg": ("src", "vp_track_board_en.png"),
        "plaqueRed.jpg": ("src", "plaque_red_back.png"), "plaqueGreen.jpg": ("src", "plaque_green_back.png"),
        "plaqueYellow.jpg": ("src", "plaque_yellow_back.png"), "plaqueBlack.jpg": ("src", "plaque_black_back.png"),
        "plaqueWhite.jpg": ("src", "plaque_white_back.png"), "plaqueShadipinyi.jpg": ("src", "plaque_shadipinyi.png"),
    },
    "tokens": {"price1.jpg": ("src", "price_1.png"), "price2.jpg": ("src", "price_2.png"), "price3.jpg": ("src", "price_3.png")},
    # panel tab icons, each cut from its own panel's art
    "tabs": {"tabKings.jpg": "tabs/tabKings.jpg", "tabGods.jpg": "tabs/tabGods.jpg"},
    # the table top: a CC0 wood photo's grain (build_table)
    "environment": {"table.jpg": "table/table.jpg"},
}

SPRITES = {
    "map": {"overrides": {"^bg": {"maxWidth": 498, "format": "jpg"}}, "default": {"maxWidth": 128, "format": "jpg"}},
    "craftsmen": {"default": {"maxWidth": 256, "format": "jpg"}},
    "cards": {"overrides": {"^tech": {"maxWidth": 761, "format": "jpg"}}, "default": {"maxWidth": 500, "format": "jpg"}},
    "boards": {"overrides": {"^vpBoard": {"maxWidth": 1500, "format": "jpg"}}, "default": {"maxWidth": 320, "format": "jpg"}},
    "tokens": {"default": {"maxWidth": 128, "format": "jpg"}},
    "tabs": {"default": {"maxWidth": 96, "format": "jpg"}},
    "environment": {"default": {"maxWidth": 1024, "format": "jpg"}},
}


def ship():
    for folder, files in MANIFEST.items():
        srcs = {}
        for name, f in files.items():
            p = SRC / f[1] if isinstance(f, tuple) else BUILD / f
            assert p.exists(), f"{folder}/{name}: missing {p}"
            srcs[name] = p
        out = ASSETS / folder
        out.mkdir(parents=True, exist_ok=True)
        for old in out.iterdir():
            if old.name != "sprite.json": old.unlink()
        for name, p in srcs.items():
            jpg_from(p, out / name)
        (out / "sprite.json").write_text(json.dumps(SPRITES[folder], indent=2) + "\n")
        print(f"shipped {len(srcs)} -> src/assets/{folder}")


if __name__ == "__main__":
    grid = measure_grid()
    build_map(grid)
    build_cards()
    build_tabs()
    build_table()
    shapes, colours = build_shapes()
    print("traced", {k: len(v["points"]) for k, v in shapes.items()}, colours)
    ship()

/** Placing a new piece on the map: it waits on the staging mat beside the map, and the player drags it onto a legal
 *  spot. The live spots are outlined at the piece's own size; once down it can be dragged again, or turned, until the
 *  player confirms. */
import { Chit, DragTarget, Turn } from "@pretty-chitty/core";
import { DoneButton, RotateButton } from "../ButtonLibrary";
import type { Placement } from "../rules";
import type { Root } from "../chits/Root";
import type { Player } from "../chits/Player";
import type { Square } from "../chits/Square";
import type { MapDropTarget } from "../chits/MapDropTarget";

type T = Turn<any, Player, Root>;

interface Tile extends Chit {
  x: number;
  y: number;
  ox: number;
  oy: number;
  rotation: number;
}

/** A tile covering several squares (a craftsman, a water tile). `anchors[r]` are its legal top-left squares in
 *  rotation r, worked out before it is on the map; `size(r)` its footprint; `put` sets it down on the map. */
export async function dragTile(
  root: Root,
  t: T,
  p: Player,
  tile: Tile,
  anchors: Placement[][],
  size: (rotation: number) => { w: number; h: number },
  put: (tile: Tile) => void,
  message: string,
  ai: string,
): Promise<Placement> {
  const board = root.map;
  if (!anchors[tile.rotation]?.length) tile.rotation = anchors[0].length ? 0 : 1;
  board.stage.piece = tile;
  let at: Placement | undefined;
  let done = false;
  t.markZipStartPoint();
  while (!done) {
    const { w, h } = size(tile.rotation);
    // never offer the spot it is on: dropping it there would change nothing
    const spots = anchors[tile.rotation].filter((a) => !at || a.x !== at.x || a.y !== at.y);
    const targets = board.setDropTargets(spots, w, h);
    const other = anchors[1 - tile.rotation]?.length ?? 0;
    const turned = at ? turnInPlace(at, size, anchors[1 - tile.rotation] ?? []) : undefined;
    await t.pick([
      Chit.dragPick(
        tile,
        DragTarget.from<MapDropTarget, Tile>(targets, (tl, tg) => {
          at = { x: tg.x, y: tg.y, rotation: tl.rotation };
          Object.assign(tl, { x: tg.x, y: tg.y, ox: tg.ox, oy: tg.oy });
          put(tl);
        }),
      )
        .message(at ? "drag it elsewhere" : message) // the Done button adds "or confirm the placement"
        .help("Drag it onto one of the outlined places.")
        .focus(board)
        .ai(`${ai}.drag`),
      (at ? !!turned : other > 0) &&
        new RotateButton(() => {
          // on the mat it just turns; on the map it turns where it lies, onto the legal spot that covers the most of
          // the squares it covered
          tile.rotation = 1 - tile.rotation;
          if (at && turned) {
            const s = size(tile.rotation);
            Object.assign(tile, { x: turned.x, y: turned.y }, board.centre(turned.x + (s.w - 1) / 2, turned.y + (s.h - 1) / 2));
            at = { ...turned, rotation: tile.rotation };
          }
        })
          .pick()
          .ai(`${ai}.rotate`),
      at && new DoneButton(() => { done = true; }).pick().message("confirm the placement").ai(`${ai}.confirm`),
    ]);
    p.decisions++;
    t.flush();
    t.zip();
  }
  board.clearDropTargets();
  return at!;
}

/** The legal spot in the other rotation that shares the most squares with the tile where it lies (ties: the one whose
 *  centre is nearest), so a turn keeps the tile in place. */
function turnInPlace(at: Placement, size: (r: number) => { w: number; h: number }, other: Placement[]): Placement | undefined {
  const cells = (x: number, y: number, r: number) => {
    const { w, h } = size(r);
    const out: string[] = [];
    for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) out.push(`${x + dx},${y + dy}`);
    return out;
  };
  const centre = (x: number, y: number, r: number) => {
    const { w, h } = size(r);
    return [x + w / 2, y + h / 2];
  };
  const here = new Set(cells(at.x, at.y, at.rotation));
  const [cx, cy] = centre(at.x, at.y, at.rotation);
  let best: Placement | undefined;
  let bestKey = [0, Infinity];
  for (const o of other) {
    const shared = cells(o.x, o.y, o.rotation).filter((c) => here.has(c)).length;
    if (!shared) continue;
    const [ox, oy] = centre(o.x, o.y, o.rotation);
    const d = Math.hypot(ox - cx, oy - cy);
    if (shared > bestKey[0] || (shared === bestKey[0] && d < bestKey[1])) {
      best = o;
      bestKey = [shared, d];
    }
  }
  return best;
}

/** A one-square piece (a monument disc, a resource tile), dropped onto a square. Returns the square, or undefined if
 *  an extra pick (a Skip) ended it unplaced. */
export async function dragToSquare(
  root: Root,
  t: T,
  p: Player,
  piece: Chit,
  squares: Square[],
  put: (sq: Square) => void,
  message: string,
  ai: string,
  extra: (placed: boolean, end: () => void) => unknown[] = () => [],
): Promise<Square | undefined> {
  root.map.stage.piece = piece;
  let at: Square | undefined;
  let done = false;
  t.markZipStartPoint();
  while (!done) {
    const spots = squares.filter((s) => s !== at);
    await t.pick([
      spots.length > 0 &&
        Chit.dragPick(
          piece,
          DragTarget.from<Square, Chit>(spots, (_pc, sq) => {
            at = sq;
            put(sq);
          }),
        )
          .message(at ? "drag it elsewhere" : message) // the Done button adds "or confirm the placement"
          .help("Drag it onto one of the outlined squares.")
          .focus(root.map)
          .ai(`${ai}.drag`),
      at && new DoneButton(() => { done = true; }).pick().message("confirm the placement").ai(`${ai}.confirm`),
      ...(extra(!!at, () => {
        done = true;
      }) as any[]),
    ]);
    p.decisions++;
    t.flush();
    t.zip();
  }
  return at;
}

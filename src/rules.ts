/** Rule queries over the board: what is empty, what is in range, where pieces may go. Each returns only legal
 *  choices; the phases build their picks from them. */
import { CRAFTSMAN, CraftsmanKind, MAX_VR, ResourceKind } from "./consts";
import { MapGraph } from "./map";
import type { Root } from "./chits/Root";
import type { Player } from "./chits/Player";
import type { Square } from "./chits/Square";
import type { CraftsmanTile } from "./chits/CraftsmanTile";
import type { MainBoard } from "./chits/MainBoard";

export interface Placement {
  x: number;
  y: number;
  rotation: number;
}

/** G.ESHU: on the Eshu player's turn every range is 6 (C32 otherwise 3). */
export function rangeFor(active: Player | undefined): number {
  return active?.god?.god === "eshu" ? 6 : 3;
}

/** Squares covered by a w x h footprint anchored at its top-left square. */
export function footprint(x: number, y: number, w: number, h: number): [number, number][] {
  const out: [number, number][] = [];
  for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) out.push([x + dx, y + dy]);
  return out;
}

export function craftsmanSize(kind: CraftsmanKind, rotation: number): { w: number; h: number } {
  const d = CRAFTSMAN[kind];
  return rotation % 2 ? { w: d.h, h: d.w } : { w: d.w, h: d.h };
}

/** A per-query view of the map: graph, occupancy, monuments. Build one, ask it questions, throw it away. */
export class MapView {
  readonly graph: MapGraph;
  readonly squares: Square[];
  private readonly occupied = new Map<number, CraftsmanTile>();
  private readonly waterTiled = new Set<number>();

  constructor(readonly board: MainBoard) {
    this.squares = board.squares.copy();
    this.graph = board.graph();
    for (const c of board.craftsmen.copy()) for (const i of this.craftsmanIndices(c)) this.occupied.set(i, c);
  }

  index(sq: Square): number {
    return this.graph.index(sq.x, sq.y)!;
  }
  node(sq: Square): number {
    return this.graph.node[this.index(sq)];
  }
  at(x: number, y: number): Square | undefined {
    const i = this.graph.index(x, y);
    return i === undefined ? undefined : this.squares[i];
  }

  craftsmanIndices(c: CraftsmanTile): number[] {
    const { w, h } = craftsmanSize(c.kind, c.rotation);
    return footprint(c.x, c.y, w, h)
      .map(([x, y]) => this.graph.index(x, y))
      .filter((i): i is number => i !== undefined);
  }
  craftsmanNodes(c: CraftsmanTile): number[] {
    return this.craftsmanIndices(c).map((i) => this.graph.node[i]);
  }
  craftsmanAt(sq: Square): CraftsmanTile | undefined {
    return this.occupied.get(this.index(sq));
  }

  isMonumentNode = (node: number): boolean => node < this.squares.length && this.squares[node].monument.length > 0;

  /** C9: land with no water, resource, craftsman, starting area or monument. */
  isEmpty(sq: Square): boolean {
    return sq.terrain === "land" && !sq.resourceKind() && sq.monument.length === 0 && !this.occupied.has(this.index(sq));
  }

  hasMonumentAround(sq: Square): boolean {
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++) {
        const n = this.at(sq.x + dx, sq.y + dy);
        if (n && n.monument.length > 0) return true;
      }
    return false;
  }

  resourceSquares(kind?: ResourceKind): Square[] {
    return this.squares.filter((s) => s.terrain !== "water" && s.resourceKind() && (!kind || s.resourceKind() === kind));
  }

  /** Resource squares of the craftsman's kind within range, no hubs (P2.46, C40). */
  resourcesInRange(c: CraftsmanTile, range: number): Square[] {
    const d = this.graph.distances(this.craftsmanNodes(c), range);
    return this.resourceSquares(CRAFTSMAN[c.kind].resource).filter((s) => d[this.node(s)] >= 0);
  }

  /** Fewest hubs from a set of nodes to each node (C37–C39). */
  hubsFrom(nodes: number[], range: number): Int16Array {
    return this.graph.hubDistances(nodes, range, this.isMonumentNode);
  }
}

/** P2.14, P2.15, SP.NOMADS: where a new monument may go. */
export function monumentSquares(view: MapView, nomads: boolean): Square[] {
  return view.squares.filter((s) => view.isEmpty(s) && (nomads || !view.hasMonumentAround(s)));
}

/** S11: a free starting area. */
export function startSquares(view: MapView): Square[] {
  return view.squares.filter((s) => s.terrain === "start" && s.monument.length === 0);
}

/** Every anchor where a w x h piece covers only empty areas (P2.24, SP.RAIN). */
export function emptyFootprints(view: MapView, w: number, h: number): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  for (const s of view.squares) {
    const cells = footprint(s.x, s.y, w, h).map(([x, y]) => view.at(x, y));
    if (cells.every((c) => c && view.isEmpty(c))) out.push({ x: s.x, y: s.y });
  }
  return out;
}

/** P2.24–P2.31: every legal place for a craftsman of this kind, in this rotation. */
export function craftsmanPlacements(view: MapView, kind: CraftsmanKind, rotation: number, range: number): Placement[] {
  const def = CRAFTSMAN[kind];
  const { w, h } = craftsmanSize(kind, rotation);
  // P2.26: a resource of its kind not yet in range of another craftsman of the same kind
  const claimed = new Set<Square>();
  for (const c of view.board.craftsmen.copy()) if (c.kind === kind) for (const r of view.resourcesInRange(c, range)) claimed.add(r);
  const free = view.resourceSquares(def.resource).filter((r) => !claimed.has(r));
  if (!free.length) return [];
  const toFree = view.graph.distances(
    free.map((r) => view.node(r)),
    range,
  );
  // P2.31: a secondary reaches a primary of its input kind, by range or hubs (free here, C42)
  let toPrimary: Int16Array | undefined;
  if (def.input) {
    const primaries = view.board.craftsmen.copy().filter((c) => c.kind === def.input);
    if (!primaries.length) return [];
    toPrimary = view.hubsFrom(primaries.flatMap((c) => view.craftsmanNodes(c)), range);
  }
  return emptyFootprints(view, w, h)
    .filter(({ x, y }) => {
      const nodes = footprint(x, y, w, h).map(([fx, fy]) => view.graph.node[view.graph.index(fx, fy)!]);
      return nodes.some((n) => toFree[n] >= 0) && (!toPrimary || nodes.some((n) => toPrimary![n] >= 0));
    })
    .map(({ x, y }) => ({ x, y, rotation }));
}

/** The technology card a player would use or take to build this kind, and whether they may (P2.19–P2.23). */
export function techFor(root: Root, player: Player, kind: CraftsmanKind): { owned: boolean; ok: boolean } {
  if (player.techs.find((t) => t.kind === kind)) return { owned: true, ok: true };
  const stack = root.supply.stack(kind);
  const top = stack.cards.length ? stack.cards.last() : undefined;
  if (!top) return { owned: false, ok: false };
  const gain = player.god?.god === "gu" ? 1 : CRAFTSMAN[kind].vr[top.copy];
  return { owned: false, ok: player.vr() + gain <= MAX_VR };
}

/** Whether a player may place a craftsman of this kind now: technology, a tile left, the secondary rule (P2.32), the
 *  cost, and at least one legal place in some rotation. */
export function canPlaceCraftsman(
  root: Root,
  player: Player,
  kind: CraftsmanKind,
  view: MapView,
  range: number,
  primariesAtTurnStart: CraftsmanKind[],
): boolean {
  const def = CRAFTSMAN[kind];
  if (!root.supply.stack(kind).tiles.length) return false; // P2.28
  if (!techFor(root, player, kind).ok) return false;
  if (def.input && !primariesAtTurnStart.includes(def.input)) return false; // P2.32
  if (player.cattleCount() < def.cost) return false; // P2.29
  const rotations = def.w === def.h ? [0] : [0, 1];
  return rotations.some((r) => craftsmanPlacements(view, kind, r, range).length > 0);
}

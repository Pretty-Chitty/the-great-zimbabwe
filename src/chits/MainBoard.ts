import { COVER } from "../consts";
import { Chit, ChildOutlet, ChitRenderSpec, CameraSpec, Ordered, OrderedOutlet, PanelTab } from "@pretty-chitty/core";
import { MapStage, STAGE_SIZE } from "./MapStage";
import { MapDropTarget } from "./MapDropTarget";
import { GRID_BACKGROUNDS, MAP_PATTERNS, MAP_TILES, RESOURCE_LETTER, TILE_SIZE, WATER_VARIANTS } from "../consts";
import { startArt } from "../art";
import { setupTable } from "../render";
import { shuffle } from "../util";
import { MapGraph } from "../map";
import { MapTile } from "./MapTile";
import { Square } from "./Square";
import { Terrain } from "./Terrain";
import type { CraftsmanTile } from "./CraftsmanTile";
import type { WaterTile } from "./WaterTile";

/** Turn a tile's displayed cell back to the cell of its data: one quarter turn anticlockwise maps data (r, c) to
 *  (5 - c, r), so displayed (r, c) came from (c, 5 - r). */
function dataCell(r: number, c: number, quarterTurns: number): [number, number] {
  for (let i = 0; i < quarterTurns; i++) [r, c] = [c, TILE_SIZE - 1 - r];
  return [r, c];
}

/** The map (C1–C9): tiles in the pattern for the player count, the squares on them, and every piece on the map. */
export class MainBoard extends Chit {
  /** Size of the map's bounding box, in squares. */
  cols = 12;
  rows = 12;

  @Ordered public tiles = new OrderedOutlet<MapTile>();
  @Ordered public terrain = new OrderedOutlet<Terrain>();
  @Ordered public squares = new OrderedOutlet<Square>();
  @Ordered public craftsmen = new OrderedOutlet<CraftsmanTile>();
  @Ordered public waterTiles = new OrderedOutlet<WaterTile>();
  /** New pieces wait here, beside the map, until they are dragged into place. */
  @ChildOutlet public stage = new MapStage();
  /** Drop targets for the tile being placed, and the pool of unused ones (never drawn). */
  @Ordered public dropTargets = new OrderedOutlet<MapDropTarget>();
  @Ordered public spareTargets = new OrderedOutlet<MapDropTarget>();

  override shouldRenderChild(child: Chit): boolean {
    return child.parentOutlet !== "spareTargets";
  }

  /** Put the drop targets on these footprints (w x h squares from each anchor), reusing pooled ones. */
  setDropTargets(anchors: { x: number; y: number }[], w: number, h: number): MapDropTarget[] {
    for (const t of this.dropTargets.copy()) this.spareTargets.add(t);
    return anchors.map(({ x, y }) => {
      const t = this.spareTargets.length ? this.spareTargets.pop()! : new MapDropTarget();
      const c = this.centre(x + (w - 1) / 2, y + (h - 1) / 2);
      Object.assign(t, { x, y, w, h, ox: c.ox, oy: c.oy });
      this.dropTargets.add(t);
      return t;
    });
  }

  clearDropTargets() {
    for (const t of this.dropTargets.copy()) this.spareTargets.add(t);
  }

  public get panelTab(): PanelTab {
    return { icon: startArt, color: COVER.rose };
  }

  /** World centre of square (x, y). */
  centre(x: number, y: number): { ox: number; oy: number } {
    return { ox: x + 0.5 - this.cols / 2, oy: this.rows / 2 - (y + 0.5) };
  }

  /** The range graph (C32–C35), rebuilt when water changes (the rain ceremony). A derived cache, never state. */
  private _graph?: MapGraph;
  private _graphKey = "";
  graph(): MapGraph {
    const squares = this.squares.copy();
    const key = `${squares.length}:${squares.filter((s) => s.terrain === "water").length}`;
    if (!this._graph || key !== this._graphKey) {
      this._graph = new MapGraph(squares.map((s) => ({ x: s.x, y: s.y, water: s.terrain === "water" })));
      this._graphKey = key;
    }
    return this._graph;
  }

  /** S1, S2: the start tile in its place, the other tiles shuffled into the pattern, each turned at random (Q1: the
   *  start tile too). Each tile's data becomes squares and Terrain chits, turned with it. */
  build(players: number, rng: () => number) {
    const pattern = MAP_PATTERNS[players];
    this.cols = pattern[0].length * TILE_SIZE;
    this.rows = pattern.length * TILE_SIZE;
    // the staging mat: in an empty tile slot touching the map where the pattern has one (3 and 4 players), otherwise
    // beside the map's right edge
    const hole = [
      [2, 0],
      [1, 0],
      [0, 1],
      [0, 2],
    ].find(([gx, gy]) => pattern[gy]?.[gx] === ".");
    if (hole) {
      const [gx, gy] = hole;
      Object.assign(this.stage, {
        ox: gx * TILE_SIZE + TILE_SIZE / 2 - this.cols / 2,
        oy: this.rows / 2 - (gy * TILE_SIZE + TILE_SIZE / 2),
      });
    } else Object.assign(this.stage, { ox: this.cols / 2 + 0.5 + STAGE_SIZE / 2, oy: 0 });
    const others = shuffle(
      MAP_TILES.filter((t) => !t.start),
      rng,
    );
    const start = MAP_TILES.find((t) => t.start)!;
    let next = 0;
    pattern.forEach((line, gy) =>
      [...line].forEach((ch, gx) => {
        if (ch === ".") return;
        const def = ch === "S" ? start : others[next++];
        const rotation = Math.floor(rng() * 4);
        const tile = new MapTile().set((t) => {
          t.tileId = def.id;
          t.gx = gx;
          t.gy = gy;
          t.rotation = rotation;
          t.background = Math.floor(rng() * GRID_BACKGROUNDS);
          t.ox = gx * TILE_SIZE + TILE_SIZE / 2 - this.cols / 2;
          t.oy = this.rows / 2 - (gy * TILE_SIZE + TILE_SIZE / 2);
        });
        this.tiles.add(tile);
        for (let r = 0; r < TILE_SIZE; r++) {
          for (let c = 0; c < TILE_SIZE; c++) {
            const [dr, dc] = dataCell(r, c, rotation);
            const letter = def.rows[dr][dc];
            const x = gx * TILE_SIZE + c;
            const y = gy * TILE_SIZE + r;
            const { ox, oy } = this.centre(x, y);
            this.squares.add(
              new Square().set((s) => {
                s.x = x;
                s.y = y;
                s.ox = ox;
                s.oy = oy;
                s.terrain = letter === "W" ? "water" : letter === "S" ? "start" : "land";
                s.printed = RESOURCE_LETTER[letter] ?? "";
              }),
            );
            if (letter !== ".") {
              this.terrain.add(
                new Terrain().set((t) => {
                  t.kind = letter === "W" ? "water" : letter === "S" ? "start" : RESOURCE_LETTER[letter];
                  t.variant = letter === "W" ? Math.floor(rng() * WATER_VARIANTS) : 0;
                  t.ox = ox;
                  t.oy = oy;
                }),
              );
            }
          }
        }
      }),
    );
  }

  override render(spec: ChitRenderSpec): void {
    setupTable(spec);
    spec.camera = new CameraSpec();
    spec.camera.paddingTop = 6;
    spec.camera.paddingBottom = 6;
    spec.camera.paddingLeft = 6;
    spec.camera.paddingRight = 6;
    spec.camera.maxZoom = 3;
    spec.childrenOffsetZ = 0;
    spec.worthSlidingToPanelToShowChange = false;
  }
}

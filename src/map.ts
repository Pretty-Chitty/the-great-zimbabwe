/** Transportation range on the map (RULES C32–C42), as a graph: every land square is a node; every orthogonally
 *  connected water area is one node (C4, C35); nodes are joined when any of their squares touch, orthogonally or
 *  diagonally (C3, C32). Built from square terrain only; monuments are flagged per query. */
export interface GraphSquare {
  x: number;
  y: number;
  water: boolean;
}

export class MapGraph {
  /** Node of each square (its own index for land; the water area's node for water). */
  readonly node: number[];
  readonly nb: number[][];
  readonly size: number;
  private readonly at = new Map<string, number>();

  constructor(squares: GraphSquare[]) {
    const n = squares.length;
    squares.forEach((s, i) => this.at.set(`${s.x},${s.y}`, i));
    this.node = squares.map((_, i) => i);
    // C4: water joined orthogonally is one area
    let areas = 0;
    const area = new Array<number>(n).fill(-1);
    for (let i = 0; i < n; i++) {
      if (!squares[i].water || area[i] >= 0) continue;
      const id = n + areas++;
      const stack = [i];
      area[i] = id;
      while (stack.length) {
        const j = stack.pop()!;
        const { x, y } = squares[j];
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const k = this.at.get(`${x + dx},${y + dy}`);
          if (k !== undefined && squares[k].water && area[k] < 0) {
            area[k] = id;
            stack.push(k);
          }
        }
      }
    }
    for (let i = 0; i < n; i++) if (area[i] >= 0) this.node[i] = area[i];
    this.size = n + areas;
    const sets = Array.from({ length: this.size }, () => new Set<number>());
    for (let i = 0; i < n; i++) {
      const { x, y } = squares[i];
      for (let dx = -1; dx <= 1; dx++)
        for (let dy = -1; dy <= 1; dy++) {
          if (!dx && !dy) continue;
          const k = this.at.get(`${x + dx},${y + dy}`);
          if (k === undefined) continue;
          const u = this.node[i];
          const v = this.node[k];
          if (u !== v) {
            sets[u].add(v);
            sets[v].add(u);
          }
        }
    }
    this.nb = sets.map((s) => [...s]);
  }

  index(x: number, y: number): number | undefined {
    return this.at.get(`${x},${y}`);
  }

  /** Steps from the nearest source to every node, up to `range` (-1 beyond). Nothing blocks: craftsmen and
   *  resources don't (C33), and a path to a resource passes monuments by (C40). */
  distances(sources: number[], range: number): Int16Array {
    const d = new Int16Array(this.size).fill(-1);
    let frontier: number[] = [];
    for (const s of sources) if (d[s] < 0) (d[s] = 0), frontier.push(s);
    for (let step = 1; step <= range && frontier.length; step++) {
      const next: number[] = [];
      for (const u of frontier)
        for (const v of this.nb[u])
          if (d[v] < 0) {
            d[v] = step;
            next.push(v);
          }
      frontier = next;
    }
    return d;
  }

  /** Range to a craftsman with hubs (C37–C39): from the sources, up to `range` steps; a monument reached is a hub,
   *  and a path may not pass a monument without using it. Returns, for every node reached, the fewest hubs used to
   *  reach it (-1 if unreachable). Range is symmetric, so this also answers "which nodes can reach the sources". */
  hubDistances(sources: number[], range: number, isMonument: (node: number) => boolean): Int16Array {
    const hubs = new Int16Array(this.size).fill(-1);
    const usedHub = new Set<number>(sources);
    let layer = [...new Set(sources)];
    for (let h = 0; layer.length; h++) {
      const seen = new Set<number>(layer);
      for (const s of layer) if (hubs[s] < 0) hubs[s] = h;
      let frontier = layer;
      const nextLayer: number[] = [];
      for (let step = 1; step <= range && frontier.length; step++) {
        const next: number[] = [];
        for (const u of frontier)
          for (const v of this.nb[u]) {
            if (seen.has(v)) continue;
            seen.add(v);
            if (isMonument(v)) {
              // a hub: reached at this count; used (and paid for) from here on, never passed through
              if (!usedHub.has(v)) {
                usedHub.add(v);
                nextLayer.push(v);
              }
              continue;
            }
            if (hubs[v] < 0) hubs[v] = h;
            next.push(v);
          }
        frontier = next;
      }
      layer = nextLayer;
    }
    return hubs;
  }
}

/** Raising monuments (P2.38–P2.49): which ritual goods a player can still buy for a monument, and whether a raise can
 *  be finished. Built fresh after every purchase, from the board as it stands. */
import { CRAFTSMAN, CraftsmanKind } from "./consts";
import { MapView } from "./rules";
import type { Root } from "./chits/Root";
import type { Player } from "./chits/Player";
import type { Square } from "./chits/Square";
import type { CraftsmanTile } from "./chits/CraftsmanTile";

export interface GoodOption {
  craftsman: CraftsmanTile;
  /** For a secondary good, the primary craftsman that supplies its input (P2.47). */
  primary?: CraftsmanTile;
  kind: CraftsmanKind;
  /** Hub uses, monument to craftsman plus secondary to primary (C41). */
  hubs: number;
  /** Prices paid to technology cards (P2.45, G.ANANSI) plus hub fees. */
  cost: number;
}

/** The price a raiser pays a craftsman: its owner's price for that technology (P2.45), or 1 with Anansi. */
export function priceOf(root: Root, raiser: Player, c: CraftsmanTile): number {
  if (raiser.god?.god === "anansi") return 1;
  const owner = root.players.find((p) => p.colourKey === c.shield?.colour);
  return owner?.techs.find((t) => t.kind === c.kind)?.price?.value ?? 1;
}

export class RitualSolver {
  readonly view: MapView;
  readonly options: GoodOption[];
  readonly budget: number;
  private readonly tsuiGoab: boolean;
  private readonly capacity = new Map<number, number>();
  private readonly reach = new Map<CraftsmanTile, number[]>();

  constructor(
    readonly root: Root,
    readonly player: Player,
    readonly monument: Square,
    readonly range: number,
  ) {
    this.view = new MapView(root.map);
    this.budget = player.cattleCount();
    this.tsuiGoab = player.god?.god === "tsuiGoab";
    const atete = player.god?.god === "atete";
    const craftsmen = root.map.craftsmen.copy();
    // C13, G.ATETE: a resource takes one used marker, or two for the Atete player
    for (const r of this.view.resourceSquares()) {
      const left = (atete ? 2 : 1) - r.used.length;
      if (left > 0) this.capacity.set(this.view.index(r), left);
    }
    for (const c of craftsmen)
      this.reach.set(
        c,
        this.view.resourcesInRange(c, range).map((r) => this.view.index(r)),
      );
    // P2.43: a primary good can't be used once its secondary craftsman is on the board
    const superseded = new Set(craftsmen.filter((c) => CRAFTSMAN[c.kind].input).map((c) => CRAFTSMAN[c.kind].input!));
    const fromMonument = this.view.hubsFrom([this.view.node(monument)], range);
    const hubsTo = (h: Int16Array, c: CraftsmanTile) => {
      const ds = this.view.craftsmanNodes(c).map((n) => h[n]).filter((d) => d >= 0);
      return ds.length ? Math.min(...ds) : -1;
    };
    const options: GoodOption[] = [];
    for (const c of craftsmen) {
      const def = CRAFTSMAN[c.kind];
      if (def.primary && superseded.has(c.kind)) continue;
      const h1 = hubsTo(fromMonument, c); // P2.44
      if (h1 < 0) continue;
      const price = priceOf(root, player, c);
      if (def.primary) {
        options.push({ craftsman: c, kind: c.kind, hubs: h1, cost: price + h1 });
        continue;
      }
      const fromSecondary = this.view.hubsFrom(this.view.craftsmanNodes(c), range); // P2.47
      for (const p of craftsmen) {
        if (p.kind !== def.input) continue;
        const h2 = hubsTo(fromSecondary, p);
        if (h2 < 0) continue;
        options.push({ craftsman: c, primary: p, kind: c.kind, hubs: h1 + h2, cost: price + priceOf(root, player, p) + h1 + h2 });
      }
    }
    this.options = options.sort((a, b) => a.cost - b.cost);
  }

  /** Can every production get its own resource (P2.46)? A capacity-aware bipartite matching. */
  private matchable(prods: CraftsmanTile[], capacity: Map<number, number>): boolean {
    const assigned = new Map<number, number[]>();
    const tryAssign = (i: number, seen: Set<number>): boolean => {
      for (const r of this.reach.get(prods[i]) ?? []) {
        const cap = capacity.get(r) ?? 0;
        if (cap <= 0 || seen.has(r)) continue;
        seen.add(r);
        const holders = assigned.get(r) ?? [];
        if (holders.length < cap) {
          assigned.set(r, [...holders, i]);
          return true;
        }
        for (const j of holders) {
          if (tryAssign(j, seen)) {
            assigned.set(
              r,
              holders.map((k) => (k === j ? i : k)),
            );
            return true;
          }
        }
      }
      return false;
    };
    for (let i = 0; i < prods.length; i++) if (!tryAssign(i, new Set())) return false;
    return true;
  }

  private prods(o: GoodOption): CraftsmanTile[] {
    return o.primary ? [o.craftsman, o.primary] : [o.craftsman];
  }

  /** Can `need` more goods be bought, of kinds not in `used` (P2.41, G.TSUIGOAB), within `budget`, with resources for
   *  them and for the `pending` productions already chosen? */
  feasible(need: number, used: CraftsmanKind[], budget: number, pending: CraftsmanTile[] = [], capacity = this.capacity): boolean {
    if (!this.matchable(pending, capacity)) return false;
    const go = (from: number, left: number, kinds: CraftsmanKind[], spent: number, prods: CraftsmanTile[]): boolean => {
      if (left === 0) return true;
      for (let i = from; i < this.options.length; i++) {
        const o = this.options[i];
        if (spent + o.cost > budget) continue;
        if (!this.tsuiGoab && kinds.includes(o.kind)) continue;
        const next = [...prods, ...this.prods(o)];
        if (!this.matchable(next, capacity)) continue;
        // with Tsui-Goab the same good may be bought again (and from the same craftsman, P2.48)
        if (go(this.tsuiGoab ? i : i + 1, left - 1, [...kinds, o.kind], spent + o.cost, next)) return true;
      }
      return false;
    };
    return go(0, need, used, 0, pending);
  }

  /** The least a whole raise of `need` goods would cost now, whatever the player holds, or undefined if the goods
   *  can't be had at all (for the player aid). Options are sorted by cost, so a branch stops at the first too dear. */
  cheapest(need: number): number | undefined {
    let best = Infinity;
    const go = (from: number, left: number, kinds: CraftsmanKind[], spent: number, prods: CraftsmanTile[]) => {
      if (left === 0) {
        best = Math.min(best, spent);
        return;
      }
      for (let i = from; i < this.options.length; i++) {
        const o = this.options[i];
        if (spent + o.cost >= best) break;
        if (!this.tsuiGoab && kinds.includes(o.kind)) continue;
        const next = [...prods, ...this.prods(o)];
        if (!this.matchable(next, this.capacity)) continue;
        go(this.tsuiGoab ? i : i + 1, left - 1, [...kinds, o.kind], spent + o.cost, next);
      }
    };
    go(0, need, [], 0, []);
    return best === Infinity ? undefined : best;
  }

  /** The goods that can be bought next, leaving the rest of the raise possible. */
  nextGoods(need: number, used: CraftsmanKind[]): GoodOption[] {
    return this.options.filter(
      (o) =>
        (this.tsuiGoab || !used.includes(o.kind)) &&
        o.cost <= this.budget &&
        this.feasible(need - 1, [...used, o.kind], this.budget - o.cost, this.prods(o)),
    );
  }

  /** The resources a production may use, leaving the rest possible (`rest` goods still to buy, `pending` productions
   *  still to be given resources, `spentAfter` cattle already committed beyond the budget this solver was built on). */
  resourcesFor(c: CraftsmanTile, rest: number, used: CraftsmanKind[], pending: CraftsmanTile[], budget: number): Square[] {
    return (this.reach.get(c) ?? [])
      .filter((r) => (this.capacity.get(r) ?? 0) > 0)
      .filter((r) => {
        const cap = new Map(this.capacity);
        cap.set(r, cap.get(r)! - 1);
        return this.feasible(rest, used, budget, pending, cap);
      })
      .map((r) => this.view.squares[r]);
  }
}

/** A monument the player may raise now: theirs, below level 5, not raised this turn, and a full raise possible. */
export function raisableMonuments(root: Root, player: Player, range: number): Square[] {
  return root.map.squares
    .filter(
      (s) =>
        s.monument.length > 0 &&
        s.monument.length < 5 &&
        s.monument.get(0).colour === player.colourKey &&
        s.raisedOn !== root.turnSerial &&
        player.discSpark.value > 0,
    )
    .filter((s) => new RitualSolver(root, player, s, range).feasible(s.monument.length, [], player.cattleCount()));
}

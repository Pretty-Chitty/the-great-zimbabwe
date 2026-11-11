/** The v2 bot: every option valued in VP from the board, against the game clock. VR is a cost in VP (it is the
 *  target), cattle are worth `w.cattle` VP each, and a benefit that pays every round is worth the rounds left.
 *  Rules not overridden here fall back to v1 (`src/ai.ts`). */
import type { AiContext, AiOption } from "@pretty-chitty/core";
import { CRAFTSMAN, CRAFTSMEN, CraftsmanKind, GOD, GodId, MONUMENT_VP, SPECIALIST, SpecialistId } from "../consts";
import { MapView, canPlaceCraftsman, rangeFor, techFor } from "../rules";
import { RitualSolver, priceOf, raisableMonuments } from "../rituals";
import type { Root } from "../chits/Root";
import type { Player } from "../chits/Player";
import type { Square } from "../chits/Square";
import type { GodCard } from "../chits/GodCard";
import type { SpecialistCard } from "../chits/SpecialistCard";
import type { ActionCard } from "../chits/ActionCard";
import type { CraftsmanTile } from "../chits/CraftsmanTile";
import type { PricePile } from "../chits/PricePile";
import type { TechCard } from "../chits/TechCard";

/** Every constant the tuner may move: the champion of results/tune-2026-11-02T09-48-09 (c67, 15 generations of
 *  self-play), which finished ahead of the hand-set defaults' seats 73% to 61% over 1,200 games. */
export const W2 = {
  /** VP per head of cattle, while the stock is small and the game far from over. */
  cattle: 0.373,
  /** Above this stock, each further head is worth proportionally less (cattle score nothing at the end). */
  hoard: 9.757,
  /** VP a player gains in a round, for the clock. */
  roundVp: 2.897,
  /** Cattle a craftsman earns its owner per round, per monument on the board, shared with same-kind rivals. */
  salesPerMonument: 0.109,
  /** At most this many cattle of sales per round from one craftsman. */
  salesCap: 1.986,
  /** A good nobody can buy yet: the first craftsman of a kind opens it for our raises (and everyone's). */
  newGood: 3.442,
  /** Per monument of ours (up to 3): goods from our own craftsmen cost us nothing in the end. */
  ownSupply: 0.5,
  /** Worth of a new monument site per distinct good it can reach (it can be raised later). */
  siteGood: 0.678,
  /** Cattle per round on Shadipinyi's plaque; Elegua's saving per round. */
  shadipinyi: 2.693,
  elegua: 1.5,
  /** Per-round worth of the rule-bending gods, in cattle. */
  anansi: 2.885,
  eshu: 0.995,
  tsuiGoab: 1.306,
  atete: 0.782,
  qamata: 1.103,
  dziva: 0.18,
  /** The shaman's extra sales per round once a resource is added by a craftsman of ours. */
  shamanSales: 0,
  /** Fraction of the herd's +3 a bot can really take each round (it ties up 6 cattle in the turn). */
  herdUse: 0.371,
  /** Extra worth of raising the monument that sets our income. */
  incomeRaise: 0.936,
  /** Share of a gift that is lost (the rest comes back on our own plaque, or keeps the order). */
  giftLoss: 0.477,
  /** VP worth of moving first in Phase II. */
  firstPlace: 4.824,
};
export type Weights2 = typeof W2;

/** How far the tuner may move each weight (scripts/tune/run.mjs reads these through `Game.botTuning`). */
export const RANGES2: Record<keyof Weights2, [number, number]> = {
  cattle: [0.15, 0.9],
  hoard: [4, 16],
  roundVp: [2, 5],
  salesPerMonument: [0, 0.4],
  salesCap: [0.5, 3],
  newGood: [0, 4],
  ownSupply: [0, 1.5],
  siteGood: [0, 1.5],
  shadipinyi: [0, 5],
  elegua: [0, 3],
  anansi: [0, 3],
  eshu: [0, 3],
  tsuiGoab: [0, 3],
  atete: [0, 2],
  qamata: [0, 3],
  dziva: [0, 1],
  shamanSales: [0, 2],
  herdUse: [0, 1],
  incomeRaise: [0, 2],
  giftLoss: [0.2, 1],
  firstPlace: [0, 6],
};

type Ctx = AiContext<Player, Root, any>;
const weights = (ctx: Ctx): Weights2 => ({ ...W2, ...((ctx.params?.weights as Partial<Weights2>) ?? {}) });

/** What one head of cattle is worth to this player now: less when hoarded, nothing once the game is ending. */
function cattleValue(view: Root, me: Player, w: Weights2): number {
  const stock = me.cattleCount();
  const hoarded = stock > w.hoard ? w.hoard / stock : 1;
  return w.cattle * hoarded * Math.min(1, roundsLeft(view, w) / 3);
}

// ---------------------------------------------------------------- the clock and the board

/** Rounds the game probably has left: the closest player's gap over a round's VP. */
function roundsLeft(view: Root, w: Weights2): number {
  const gaps = view.players.copy().map((p) => p.vr() - p.vp());
  return Math.max(1, Math.min(10, Math.min(...gaps) / w.roundVp + 1));
}

function myMonuments(view: Root, me: Player): Square[] {
  return view.map.squares.filter((s) => s.monument.length > 0 && s.monument.get(0).colour === me.colourKey);
}

/** Monuments within range of a set of nodes: the buyers a craftsman there would have, and how many are ours. */
function monumentsNear(mv: MapView, nodes: number[], range: number, colour: string): { mine: number; all: number } {
  const d = mv.graph.distances(nodes, range);
  let all = 0, mine = 0;
  for (const s of mv.squares)
    if (s.monument.length && d[mv.node(s)] >= 0) {
      all++;
      if (s.monument.get(0).colour === colour) mine++;
    }
  return { all, mine };
}

// ---------------------------------------------------------------- gods and specialists

function godValue(view: Root, me: Player, g: GodId, w: Weights2): number {
  const R = roundsLeft(view, w);
  const c = w.cattle;
  const rebate = g === "gu" ? me.techs.copy().reduce((s, t) => s + CRAFTSMAN[t.kind].vr[t.copy] - 1, 0) : 0;
  const vr = GOD[g].vr - rebate;
  let gain = 0;
  switch (g) {
    case "engai": gain = 2 * R * c; break;
    case "shadipinyi": gain = w.shadipinyi * R * c; break;
    case "elegua": gain = w.elegua * R * c; break;
    case "anansi": gain = w.anansi * R * c; break;
    case "eshu": gain = w.eshu * R * c; break;
    case "tsuiGoab": gain = w.tsuiGoab * R * c; break;
    case "atete": gain = w.atete * R * c; break;
    case "qamata": gain = w.qamata * R * c; break;
    case "dziva": gain = w.dziva * R * c; break;
    case "gu": gain = 1.5 * Math.min(2, R / 3); break; // future technologies at 1 VR
    case "obatala": gain = Math.min(2, R / 3); break;
    case "xango": gain = 0.3; break;
  }
  return gain - vr;
}

function specialistValue(view: Root, me: Player, s: SpecialistId, w: Weights2): number {
  const R = roundsLeft(view, w);
  const c = w.cattle;
  const cost = SPECIALIST[s].cost * c; // paid and used the turn it is taken (P2.9), comes back in Phase III
  let gain = 0;
  switch (s) {
    case "herd": gain = 3 * w.herdUse * R * c; break;
    case "builder": gain = 0.5 * R * 2 * c - cost * 0.2; break;
    case "shaman": gain = view.map.craftsmen.some((x) => x.shield?.colour === me.colourKey) ? w.shamanSales * R * c - cost * 0.3 : -1; break;
    case "nomads": gain = -0.5; break;
    case "rainCeremony": gain = -1; break;
  }
  return gain - SPECIALIST[s].vr;
}

// ---------------------------------------------------------------- main actions

/** The best raise now: VP gained minus the goods' cost, plus income if it lifts our highest monument. */
function raiseValue(view: Root, me: Player, sq: Square, w: Weights2): number {
  const level = sq.monument.length;
  const cost = new RitualSolver(view, me, sq, rangeFor(me)).cheapest(level);
  if (cost === undefined || cost > me.cattleCount()) return -Infinity;
  const gain = MONUMENT_VP[level + 1] - MONUMENT_VP[level];
  const c = cattleValue(view, me, w);
  const income = level + 1 > me.highestMonument() ? w.incomeRaise * roundsLeft(view, w) * w.cattle : 0;
  return gain + income - cost * c;
}

/** A craftsman of this kind: its VP, the technology's VR if new, its cost, and what it may earn. */
function craftsmanValue(view: Root, me: Player, kind: CraftsmanKind, w: Weights2): number {
  const def = CRAFTSMAN[kind];
  const tech = techFor(view, me, kind);
  const vr = tech.owned ? 0 : me.god?.god === "gu" ? 1 : def.vr[view.supply.stack(kind).cards.last()?.copy ?? 1];
  const R = roundsLeft(view, w);
  // buyers: every monument, a little; a competitor of the same kind halves it
  const rivals = view.map.craftsmen.filter((c) => c.kind === kind && c.shield?.colour !== me.colourKey).length;
  const monuments = view.map.squares.filter((s) => s.monument.length > 0).length;
  const sales = Math.min(w.salesCap, (w.salesPerMonument * monuments) / (1 + rivals));
  const opens = view.map.craftsmen.some((c) => c.kind === kind) ? 0 : w.newGood;
  const supply = w.ownSupply * Math.min(3, myMonuments(view, me).length) * Math.min(1, R / 4);
  return def.vp - vr - def.cost * cattleValue(view, me, w) + sales * (R - 1) * w.cattle + opens + supply;
}

function buildValue(view: Root, me: Player, w: Weights2): number {
  const mine = myMonuments(view, me).length;
  // a monument site is worth the goods it could reach; more monuments than we can raise are worth less
  const kinds = new Set(view.map.craftsmen.map((c) => c.kind)).size;
  // the third monument is a spare raise target; past that a monument is its 1 VP and a used disc
  const site = mine < 2 ? 1 : mine < 3 ? 0.4 : 0;
  return 1 + w.siteGood * Math.min(4, kinds) * site * Math.min(1, roundsLeft(view, w) / 3) - (mine >= 4 ? 0.3 : 0);
}

function actionValue(view: Root, me: Player, a: string, w: Weights2): number {
  if (a === "raise") {
    const vals = raisableMonuments(view, me, rangeFor(me)).map((s) => raiseValue(view, me, s, w)).filter(Number.isFinite).sort((x, y) => y - x);
    return vals.length ? vals[0] + 0.5 * Math.max(0, vals[1] ?? 0) : -Infinity;
  }
  if (a === "craftsmen") {
    const mv = new MapView(view.map);
    const primaries = [...new Set(view.map.craftsmen.filter((c) => CRAFTSMAN[c.kind].primary).map((c) => c.kind))];
    const vals = CRAFTSMEN.filter((k) => canPlaceCraftsman(view, me, k, mv, rangeFor(me), primaries)).map((k) => craftsmanValue(view, me, k, w));
    return vals.length ? Math.max(...vals) : 0.1; // only raising prices
  }
  return buildValue(view, me, w);
}

// ---------------------------------------------------------------- the rules

type Rule = (opt: AiOption, ctx: Ctx) => number;
const chitOf = <T>(opt: AiOption) => (opt as unknown as { chit: T }).chit;

export const V2_RULES: Record<string, Rule> = {
  "turn.action": (opt, ctx) => actionValue(ctx.view, ctx.me, chitOf<ActionCard>(opt).action, weights(ctx)),
  "turn.god": (opt, ctx) => godValue(ctx.view, ctx.me, chitOf<GodCard>(opt).god, weights(ctx)),
  "turn.specialist": (opt, ctx) => specialistValue(ctx.view, ctx.me, chitOf<SpecialistCard>(opt).specialist, weights(ctx)),
  "turn.use": (opt, ctx) => {
    const s = chitOf<SpecialistCard>(opt).specialist;
    // the herd after the main action, when the cattle are no longer needed this turn
    if (s === "herd") return ctx.me.cattleCount() >= 2 && ctx.me.mainActionDone ? 1 : -1;
    if (s === "builder") return -1;
    return -1;
  },
  "herd.pay": (opt, ctx) => {
    const { amount } = (opt.data ?? {}) as { amount: number };
    return amount <= ctx.me.cattleCount() ? amount : -amount;
  },
  "place.tile": (opt, ctx) => {
    const w = weights(ctx);
    const tile = chitOf<CraftsmanTile>(opt);
    const placed = ctx.view.map.craftsmen.filter((c) => c.shield?.colour === ctx.me.colourKey && c.placedOn === ctx.view.turnSerial).length;
    return craftsmanValue(ctx.view, ctx.me, tile.kind, w) - placed * 0.5;
  },
  "place.done": () => 0,
  "place.drag": (opt, ctx) => {
    if (opt.kind !== "drag") return 0;
    const t = opt.target as unknown as { x: number; y: number };
    const tile = opt.chit as unknown as CraftsmanTile;
    const mv = new MapView(ctx.view.map);
    const { w: fw, h: fh } = tile.rotation % 2 ? { w: CRAFTSMAN[tile.kind].h, h: CRAFTSMAN[tile.kind].w } : { w: CRAFTSMAN[tile.kind].w, h: CRAFTSMAN[tile.kind].h };
    const nodes: number[] = [];
    for (let dy = 0; dy < fh; dy++) for (let dx = 0; dx < fw; dx++) {
      const i = mv.graph.index(t.x + dx, t.y + dy);
      if (i !== undefined) nodes.push(mv.graph.node[i]);
    }
    const near = monumentsNear(mv, nodes, rangeFor(ctx.me), ctx.me.colourKey);
    // our own monuments buy for free (we pay ourselves); others' bring income
    return 5 + near.mine * 1.2 + (near.all - near.mine) * 0.6 + ctx.random() * 0.1;
  },
  "price.set": (opt, ctx) => {
    const v = chitOf<PricePile>(opt).value;
    const kind = (opt.data as { kind: CraftsmanKind } | undefined)?.kind;
    const rivals = kind ? ctx.view.players.filter((p) => p !== ctx.me && p.techs.some((t) => t.kind === kind)).length : 1;
    // alone with a technology, charge the most; against a rival, undercut
    const want = rivals === 0 ? 3 : 2;
    return -Math.abs(v - want);
  },
  "price.raise": (opt, ctx) => {
    const card = chitOf<TechCard>(opt);
    const rivals = ctx.view.players.filter((p) => p !== ctx.me && p.techs.some((t) => t.kind === card.kind)).length;
    return rivals === 0 ? 1 : -1;
  },
  "raise.monument": (opt, ctx) => {
    const v = raiseValue(ctx.view, ctx.me, chitOf<Square>(opt), weights(ctx));
    return Number.isFinite(v) ? v : -5;
  },
  "raise.done": () => 0,
  "raise.good": (opt, ctx) => {
    const c = chitOf<CraftsmanTile>(opt);
    const own = c.shield?.colour === ctx.me.colourKey;
    // paying ourselves only parks the cattle until Phase III
    return -priceOf(ctx.view, ctx.me, c) * (own ? 0.2 : 1);
  },
  "raise.primary": (opt, ctx) => {
    const c = chitOf<CraftsmanTile>(opt);
    const own = c.shield?.colour === ctx.me.colourKey;
    return -priceOf(ctx.view, ctx.me, c) * (own ? 0.2 : 1);
  },
  "bid.give": (opt, ctx) => {
    const w = weights(ctx);
    const { amount } = (opt.data ?? {}) as { amount: number };
    // what moving up is worth against what the gift costs; keep enough for a raise
    const keep = Math.max(2, ctx.me.highestMonument());
    if (ctx.me.cattleCount() - amount < keep) return -10;
    return w.firstPlace - amount * w.cattle * w.giftLoss;
  },
  "bid.step": () => -20,
  "bid.pass": () => 0,
};

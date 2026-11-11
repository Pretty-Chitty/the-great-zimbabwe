/** The AI seats: one scoring rule per `.ai(key)`, reading only the seat's own view. Heuristics, not search. */
import { AiRule, defineAi } from "@pretty-chitty/core";
import { V2_RULES } from "./bots/v2";
import { CRAFTSMAN, GOD, GodId, SPECIALIST, SpecialistId } from "./consts";
import { MapView } from "./rules";
import { priceOf } from "./rituals";
import type { Root } from "./chits/Root";
import type { Player } from "./chits/Player";
import type { Square } from "./chits/Square";
import type { GodCard } from "./chits/GodCard";
import type { SpecialistCard } from "./chits/SpecialistCard";
import type { ActionCard } from "./chits/ActionCard";
import type { CraftsmanTile } from "./chits/CraftsmanTile";
import type { PricePile } from "./chits/PricePile";

type Memory = Record<string, never>;

/** How useful a god is to a typical game, before its VR. */
const GOD_VALUE: Record<GodId, number> = {
  anansi: 3.5, atete: 3, dziva: 1, elegua: 2, engai: 4, eshu: 3, gu: 3,
  obatala: 4, qamata: 2, shadipinyi: 3, tsuiGoab: 3.5, xango: 2,
};
const SPECIALIST_VALUE: Record<SpecialistId, number> = { herd: 2, builder: 0.5, nomads: 0, shaman: 0.5, rainCeremony: -1 };

/** Resources within reach of a square: what a monument or craftsman there could use. */
function resourcesNear(view: Root, sq: Square): number {
  const mv = new MapView(view.map);
  const d = mv.graph.distances([mv.node(sq)], 3);
  return mv.resourceSquares().filter((r) => d[mv.node(r)] >= 0).length;
}

function myMonuments(view: Root, me: Player): Square[] {
  return view.map.squares.filter((s) => s.monument.length > 0 && s.monument.get(0).colour === me.colourKey);
}

function myCraftsmen(view: Root, me: Player): CraftsmanTile[] {
  return view.map.craftsmen.filter((c) => c.shield?.colour === me.colourKey);
}

/** v1: fixed heuristics, the baseline the tuned bots are measured against. */
const V1_RULES: Record<string, AiRule<Player, Root, Memory>> = {
    // S11 and P2.14: start where the resources are
    "firstMonument.drag": (opt, { view, random }) => (opt.kind === "drag" ? resourcesNear(view, opt.target as Square) + random() * 0.2 : 0),
    "firstMonument.confirm": () => 100,
    "build.drag": (opt, { view, random }) => (opt.kind === "drag" ? resourcesNear(view, opt.target as Square) + random() * 0.2 : 0),
    "build.confirm": () => 100,
    "build.skip": () => -5,

    // Phase I: give up to a share of the purse, more as the game goes on
    "bid.give": (opt, { me, view }) => {
      const { amount } = (opt.data ?? {}) as { amount: number };
      const share = view.round <= 2 ? 0.25 : 0.4;
      return amount <= Math.floor(me.cattleCount() * share) ? 5 : -5;
    },
    "bid.step": () => -2,
    "bid.pass": () => 0,

    // the turn menu: the main action first, then a god if worth its VR
    "turn.action": (opt, { view, me }) => {
      const a = ((opt as { chit: unknown }).chit as ActionCard).action;
      if (a === "raise") return 10;
      if (a === "craftsmen") return myCraftsmen(view, me).length < 3 ? 7 : 3;
      return myMonuments(view, me).length < 3 ? 6 : 2;
    },
    "turn.god": (opt) => {
      const g = ((opt as { chit: unknown }).chit as GodCard).god;
      return GOD_VALUE[g] - GOD[g].vr * 0.4;
    },
    "turn.specialist": (opt) => {
      const s = ((opt as { chit: unknown }).chit as SpecialistCard).specialist;
      return SPECIALIST_VALUE[s] - SPECIALIST[s].vr * 0.4;
    },
    "turn.use": (opt, { me }) => {
      const s = ((opt as { chit: unknown }).chit as SpecialistCard).specialist;
      return s === "herd" && me.cattleCount() >= 6 ? 2 : -1;
    },
    "turn.end": () => 0,
    "herd.pay": (opt, { me }) => {
      const { amount } = (opt.data ?? {}) as { amount: number };
      return amount <= me.cattleCount() - 4 ? amount / 2 : -amount;
    },

    // placing craftsmen: a few, keeping cattle for rituals
    "place.tile": (opt, { view, me }) => {
      const tile = (opt as { chit: unknown }).chit as CraftsmanTile;
      const def = CRAFTSMAN[tile.kind];
      const placed = view.map.craftsmen.filter((c) => c.shield?.colour === me.colourKey && c.placedOn === view.turnSerial).length;
      const owned = me.techs.some((t) => t.kind === tile.kind);
      const left = me.cattleCount() - def.cost;
      return (def.primary ? 4 : 3) + def.vp * 0.5 - (owned ? 0 : 1.5) - placed * 3 - (left < 3 ? 5 : 0);
    },
    "place.done": () => 0,
    "place.drag": (opt, { view, me, random }) => {
      if (opt.kind !== "drag") return 0;
      const sq = opt.target as unknown as { x: number; y: number };
      const mine = myMonuments(view, me);
      const near = mine.length ? Math.min(...mine.map((m) => Math.max(Math.abs(m.x - sq.x), Math.abs(m.y - sq.y)))) : 5;
      // always above rotating: a rotation changes the board, so a bot that prefers it turns the tile forever
      return 5 - near * 0.25 + random() * 0.1;
    },
    "place.rotate": () => -10,
    "place.confirm": () => 100,
    "price.set": (opt) => {
      const v = ((opt as { chit: unknown }).chit as PricePile).value;
      return v === 2 ? 2 : v === 1 ? 1 : 0.5;
    },
    "price.raise": () => -1,
    "price.done": () => 0,
    "dziva.price": () => -1,
    "dziva.done": () => 0,

    // raising: the highest monument first, the cheapest goods, our own craftsmen when equal
    "raise.monument": (opt) => ((opt as { chit: unknown }).chit as Square).monument.length * 2,
    "raise.done": () => -1,
    "raise.good": (opt, { view, me }) => {
      const c = (opt as { chit: unknown }).chit as CraftsmanTile;
      return -priceOf(view, me, c) + (c.shield?.colour === me.colourKey ? 0.5 : 0);
    },
    "raise.primary": (opt, { view, me }) => {
      const c = (opt as { chit: unknown }).chit as CraftsmanTile;
      return -priceOf(view, me, c) + (c.shield?.colour === me.colourKey ? 0.5 : 0);
    },
    "raise.resource": () => 0,

    "shaman.kind": () => 0,
    "shaman.drag": () => 5,
    "shaman.confirm": () => 100,
    "rain.drag": () => 5,
    "rain.rotate": () => -10,
    "rain.confirm": () => 100,
};

const keys = [...new Set([...Object.keys(V1_RULES), ...Object.keys(V2_RULES)])];

/** v2 by default; a seat whose params say `version: "v1"` plays the baseline (for head-to-head checks). */
export const ai = defineAi<Player, Root, Memory>({
  initialMemory: () => ({}),
  rules: Object.fromEntries(
    keys.map((k): [string, AiRule<Player, Root, Memory>] => [
      k,
      (opt, ctx) => ((ctx.params as { version?: string } | undefined)?.version === "v1" || !V2_RULES[k] ? V1_RULES[k] : V2_RULES[k])(opt, ctx),
    ]),
  ),
});

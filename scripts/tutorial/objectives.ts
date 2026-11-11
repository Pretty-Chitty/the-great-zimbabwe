// What makes a good run of each stretch of the tutorial, for `search` (scripts/tutorial/cli.ts). An objective scores
// a finished run (higher is better; -Infinity rejects it) and may `prepare` the draws it wants fixed before the run.
import type { RunResult } from "./harness";
import type { Pins } from "../../src/tutorial/script";
import type { Player } from "../../src/chits/Player";

export type Objective = {
  describe: string;
  prepare?: (pins: Pins, random: () => number) => Pins;
  score: (r: RunResult) => number;
};

const godIds = (r: RunResult) => r.root?.display.gods.map((g) => g.god) ?? [];
const meOf = (r: RunResult): Player | undefined => r.me;

export const objectives: { [name: string]: Objective } = {
  /**
   * The deal: a fresh setup draw (the seating shuffle keeps its order). Best when the gods the lesson shows are in
   * play (Engai and Xango to choose from, Dziva for "only Dziva lowers prices"), you place your first monument last
   * (you watch the bots first), and your start has a resource of each primary kind within reach.
   */
  deal: {
    describe: "The deal: the lesson's gods in play, you place last, resources near your start",
    prepare: (pins, random) => ({ ...pins, setup: [[0, 0, 0, 0, 0, 0], Array.from({ length: 400 }, () => random())] }),
    score: (r) => {
      const root = r.root, me = meOf(r);
      if (!root || !me) return -Infinity;
      const gods = godIds(r);
      let s = 0;
      if (gods.includes("engai")) s += 3;
      if (gods.includes("xango")) s += 3;
      if (gods.includes("dziva")) s += 1;
      // you place last: the bottom of the VR stack
      if (root.players.every((p) => p === me || p.vrArrival > me.vrArrival)) s += 4;
      return s + r.visited.length * 0.01;
    },
  },
  /** Any run that gets through: for stretches with no particular wish. */
  through: { describe: "Any run that completes", score: (r) => (r.outcome === "completed" ? r.visited.length : -Infinity) },
};

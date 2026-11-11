// Plays one game and prints every turn-menu decision of every seat: the options' scores and the choice, with the
// seat's round, VP/VR and cattle. For reading what the AI weighs.  node scripts/trace-turns.mjs [players] [seed] [version]
import { loadEngine, out, playMatch, silence } from "./lib/harness.mjs";

silence();
const [n = "3", seed = "7", version = "v2"] = process.argv.slice(2);
const E = await loadEngine();
const res = await playMatch(E, {
  n: +n,
  seed: +seed,
  rngSeed: +seed,
  seat: () => ({
    params: { version },
    onDecision: (d) => {
      const msg = d.prompt.message ?? "";
      if (!/play the turn|raise another|choose a monument/.test(msg)) return;
      const me = d.ctx.me, r = d.ctx.view;
      const label = (o) => o.option.chit?.action ?? o.option.chit?.god ?? o.option.chit?.specialist ?? (o.option.chit?.monument ? `L${o.option.chit.monument.length}@${o.option.chit.x},${o.option.chit.y}` : o.option.button?.label ?? o.option.key);
      out(`r${r.round} ${me.colourKey.padEnd(6)} VP ${me.vp()}/${me.vr()} cattle ${me.cattleCount()} | ${msg} | ` +
        d.scored.map((o, i) => `${i === d.chosen ? "*" : ""}${label(o)} ${Number.isFinite(o.score) ? o.score.toFixed(2) : o.score}`).join("  "));
    },
  }),
});
out(res.ok ? "finished" : `failed: ${res.why}`);
process.exit(0);

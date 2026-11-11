// Plays one all-bot game and prints its log, for reading as a player.  node scripts/print-log.mjs [players] [seed]
import { loadEngine, out, playMatch, silence } from "./lib/harness.mjs";

silence();
const [n = "3", seed = "11"] = process.argv.slice(2);
const E = await loadEngine();
const res = await playMatch(E, { n: +n, seed: +seed, rngSeed: +seed });
const walk = (t) => (t?.clockSteps ?? []).flatMap((st) => [...(st.log ? [st.log] : []), ...(st.turns ?? []).flatMap(walk)]);
for (const l of walk(res.match.turn.value)) out(l);
out(res.ok ? "(finished)" : `(failed: ${res.why})`);
process.exit(0);

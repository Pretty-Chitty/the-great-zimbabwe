// One testbed worker: plays games headlessly with the game's AI in every seat and prints one
// `RESULT {json}` line per game (see run.mjs). Uses the production node bundle (yarn build first).
//   node scripts/testbed/worker.mjs <games> <playerCounts e.g. 2,3,4> <seedBase> <timeoutSec>
import { errors, loadEngine, out, playMatch, silence } from "../lib/harness.mjs";

silence();
const E = await loadEngine();
const [gamesArg = "1", countsArg = "4", seedArg = "0", timeoutArg = "400"] = process.argv.slice(2);
const games = +gamesArg, counts = countsArg.split(",").map(Number), seedBase = +seedArg, timeoutSec = +timeoutArg;

/** Every game-log line in order, walking flushes and sub-turns. */
function logLines(turn) {
  const lines = [];
  const walk = (t) => {
    for (const st of t?.clockSteps ?? []) {
      if (st.log) lines.push(st.log);
      for (const sub of st.turns ?? []) walk(sub);
    }
  };
  walk(turn);
  return lines;
}

/** What each player did, read from the log (":p2: placed a Potter, taking the technology"). */
function fromLog(lines) {
  const per = {};
  const get = (id) => (per[id] ??= { builds: 0, monumentsBuilt: 0, placeActions: 0, craftsmenPlaced: 0, techsTaken: 0, raiseTurns: 0, raises: 0, raisedTo: {}, gifts: 0, giftCattle: 0, passes: 0, specialistUses: {}, godRound: 0 });
  let round = 0;
  let lastPlacer;
  for (const l of lines) {
    let m;
    if ((m = l.match(/^Round (\d+):/))) round = +m[1];
    m = l.match(/^:(p\d+):(.*)$/);
    if (!m) continue;
    const p = get(m[1]), rest = m[2];
    let k;
    if ((k = rest.match(/^ built (a monument|two monuments)$/))) { p.builds++; p.monumentsBuilt += k[1] === "a monument" ? 1 : 2; }
    else if ((k = rest.match(/^ placed an? (.+?)(, taking the technology)?$/))) {
      if (lastPlacer !== m[1] + round) p.placeActions++;
      lastPlacer = m[1] + round;
      p.craftsmenPlaced++;
      if (k[2]) p.techsTaken++;
    } else if ((k = rest.match(/^ raised a monument to level (\d)/))) { p.raises++; p.raisedTo[k[1]] = (p.raisedTo[k[1]] ?? 0) + 1; }
    else if ((k = rest.match(/^ gave (\d+) cattle/))) { p.gifts++; p.giftCattle += +k[1]; }
    else if (/^ passed /.test(rest) || /^ could not give/.test(rest)) p.passes++;
    else if (/^ now adores /.test(rest)) p.godRound = round;
    if ((k = rest.match(/^ (?:paid|put \d+ cattle on|had) the (\w[\w ]*?)(?::| place|,|$)/))) p.specialistUses[k[1]] = (p.specialistUses[k[1]] ?? 0) + 1;
    if (/ held a Rain Ceremony$/.test(rest)) p.specialistUses["Rain Ceremony"] = (p.specialistUses["Rain Ceremony"] ?? 0) + 1;
  }
  return per;
}

for (let i = 0; i < games; i++) {
  const n = counts[i % counts.length];
  const seed = seedBase + i;
  const res = await playMatch(E, { n, seed, timeoutSec, id: "tb" });
  const r = res.match.turn.value?.rootChit;
  const rec = { seed, players: n, ok: res.ok, why: res.why, ms: res.ms, rounds: r?.round ?? 0, ruleErrors: res.stats.reduce((s, x) => s + (x.ruleErrors ?? 0), 0) };
  if (res.ok && r) {
    const lg = fromLog(logLines(res.match.turn.value));
    const winners = res.match.result.value.winners.map((w) => w.playerId ?? w.id);
    const ps = r.players.copy();
    rec.p = ps.map((p) => {
      const mons = r.map.squares.copy().filter((s) => s.monument.length && s.monument.get(0).colour === p.colourKey).map((s) => s.monument.length);
      return {
        seat: p.playerId,
        order: p.orderSlot,
        vp: p.vp(),
        vr: p.vr(),
        won: winners.includes(p.playerId),
        god: p.god?.god ?? null,
        specialists: p.specialists.copy().map((s) => s.specialist),
        techs: p.techs.copy().map((t) => t.kind),
        craftsmen: r.map.craftsmen.copy().filter((c) => c.shield?.colour === p.colourKey).map((c) => c.kind),
        monuments: mons,
        cattle: p.cattleCount(),
        ...(lg[p.playerId] ?? {}),
      };
    });
  } else rec.errors = errors.splice(0).slice(-5);
  try { res.match.dispose(); } catch {}
  out("RESULT " + JSON.stringify(rec));
}
process.exit(0);

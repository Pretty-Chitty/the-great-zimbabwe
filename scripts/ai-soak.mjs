// Play whole games headlessly with every seat driven by the game's AI (src/ai.ts), using the
// production node bundle (run `yarn build` first). Reports the result, or the first error,
// or "stalled" if no prompt resolves for a while.
//   node scripts/simulate.mjs [games=1] [players=4] [timeoutSec=240]
import { readdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { register } from "node:module";

// The engine's dist uses extension-less relative imports; let Node resolve them as `.js`.
register(
  "data:text/javascript," +
    encodeURIComponent(`export async function resolve(spec, ctx, next) {
      try { return await next(spec, ctx); } catch (e) {
        if ((e.code === "ERR_MODULE_NOT_FOUND" || e.code === "ERR_UNSUPPORTED_DIR_IMPORT") && (spec.startsWith(".") || spec.startsWith("/")) && !spec.endsWith(".js")) {
          try { return await next(spec + ".js", ctx); } catch { return await next(spec + "/index.js", ctx); }
        }
        throw e;
      }
    }`),
);

// A few browser globals the engine touches outside rendering (avatar URLs, timers).
globalThis.window ??= globalThis;
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const bundle = readdirSync(path.join(root, "dist")).find((f) => /^node\..*\.js$/.test(f));
const { Game, Match, Connection } = await import(pathToFileURL(path.join(root, "dist", bundle)).href);
const core = path.join(root, "node_modules/@pretty-chitty/core/dist/game");
const { EphemeralMatchStorage } = await import(pathToFileURL(path.join(core, "MatchStorage.js")).href);
const { LocalConnectionTransport } = await import(pathToFileURL(path.join(core, "ConnectionTransport.js")).href);
const { connectAiPlayer } = await import(pathToFileURL(path.join(core, "ai/connectAiPlayer.js")).href);
// The bots decode the board with this package copy of the engine, whose registry of built-in chit
// types is separate from the copy bundled into the game: load those modules so they register here.
await import(pathToFileURL(path.join(core, "PlayerPromptStatusChit.js")).href);
await import(pathToFileURL(path.join(core, "SparkChit.js")).href);
const { PlayerInfo } = await import(pathToFileURL(path.join(core, "PlayerInfo.js")).href);

const [games = 1, players = 4, timeoutSec = 240] = process.argv.slice(2).map(Number);
const quiet = console.log;
// The engine and AI are chatty: keep the most recent lines and show them if a game fails.
const recent = [];
const lastPrompt = new Map(); // player id -> JSON of their latest prompt (or "" when cleared)
const remember = (kind) => (...args) => {
  if (kind === "log" && args[0] === "Setting prompt for player") lastPrompt.set(args[1], args[2] ? JSON.stringify(args[2]) : "");
  recent.push(`[${kind}] ` + args.map((a) => (typeof a === "string" ? a : (() => { try { return JSON.stringify(a)?.slice(0, 200000); } catch { return String(a); } })())).join(" "));
  if (recent.length > 200) recent.shift();
};
console.log = remember("log");
let warnings = [];
console.warn = (...a) => { remember("warn")(...a); warnings.push(a.map(String).join(" ").slice(0, 300)); };
const origError = console.error;
console.error = (...a) => { remember("error")(...a); origError(...a); };
process.on("unhandledRejection", (e) => remember("unhandledRejection")(String(e?.stack ?? e)));
// If the game's promise can never settle (an exception swallowed inside a turn, no timers
// left), Node exits with code 13 and no output. Show what happened last instead.
process.on("beforeExit", () => {
  if (process.exitCode) return;
  origError("The game stopped with nothing left to run: an error inside a turn was probably swallowed. Recent output:");
  origError(recent.slice(-40).join("\n"));
});
process.on("uncaughtException", (e) => remember("uncaughtException")(String(e?.stack ?? e)));

async function playOne(n) {
  const game = new Game();
  const infos = Array.from({ length: players }, (_, i) => new PlayerInfo(`p${i}`, `Robot ${i + 1}`));
  const match = new Match(game, infos, new EphemeralMatchStorage(`sim${n}`, true), {});
  match.immediateNotify = true; // headless: notify on setImmediate (engine default is a 0 ms debounce timer)
  await match.load();
  // Every seat is the game's rule-based AI (src/ai.ts), connected like a client.
  const bots = infos.map((p) => connectAiPlayer(match, p.id, { thinkMs: 0, seed: 1000 * n + infos.indexOf(p), log: !!process.env.AI_LOG }));
  const started = Date.now();
  let lastChange = Date.now();
  let changes = 0;
  match.onChange(() => { lastChange = Date.now(); changes++; });
  // GAME-SPECIFIC: a one-line summary of where the game is. Edit it per port. It is guarded,
  // so a summary that has gone stale after a refactor cannot crash the run.
  const summarise = (r) => {
    const ps = r.players.copy();
    return `round ${r.round}, ${changes} changes, VP/VR ${ps.map((p) => `${p.vp()}/${p.vr()}`).join(" ")}, cattle ${ps.map((p) => p.cattleCount()).join("/")}, craftsmen ${r.map.craftsmen.length}`;
  };
  // Every 10 turns: what each bot is holding, to see why a plan stalls.
  let lastDump = 0;
  match.onChange(() => {
    const r = match.turn.value?.rootChit;
    if (!r || !process.env.AI_DUMP || r.round === lastDump) return;
    lastDump = r.round;
    try {
      for (const p of r.players.copy()) {
        quiet(`  R${r.round} ${p.colourKey}: vp ${p.vp()}/${p.vr()} cattle ${p.cattleCount()} discs ${p.discSpark.value} god ${p.god?.god ?? "-"} techs ${p.techs.map((t) => t.kind).join(",")}`);
      }
    } catch (e) { quiet("dump failed " + e.message); }
  });
  const progress = () => {
    const r = match.turn.value?.rootChit;
    if (!r) return "starting";
    try { return summarise(r); } catch (e) { return `${changes} changes (progress summary failed: ${e.message})`; }
  };
  const report = setInterval(() => quiet(`  … ${((Date.now() - started) / 1000).toFixed(0)}s: ${progress()}`), 15000);
  match.start();
  return await new Promise((resolve) => {
    const tick = setInterval(() => {
      const res = match.result.value;
      const err = match.errorState.value;
      const done = (r) => { clearInterval(tick); clearInterval(report); r.at = progress(); match.dispose(); resolve(r); };
      if (res && process.env.AI_LOG_DUMP && !globalThis.__logDumped) {
        globalThis.__logDumped = 1;
        // Every game-log line, in order, walking flushes and sub-turns (Turn.clockSteps).
        const lines = [];
        const walk = (turn, depth) => {
          for (const st of turn?.clockSteps ?? []) {
            if (st.log) lines.push("  ".repeat(depth) + st.log);
            for (const t of st.turns ?? []) walk(t, depth + 1);
          }
        };
        walk(match.turn.value, 0);
        quiet(lines.slice(0, +process.env.AI_LOG_DUMP).join("\n"));
      }
      if (res) return done({ ok: true, stats: bots.map((b) => b.prompts.stats), winners: res.winners.map((w) => `${w.name}`), secs: (Date.now() - started) / 1000, scores: match.turn.value?.rootChit?.players?.copy?.().map((p) => p.vp()) });
      if (err) return done({ ok: false, error: err, stats: bots.map((b) => b.prompts.stats) });
      if (Date.now() - lastChange > 30000) return done({ ok: false, error: "stalled: no state change for 30s", stats: bots.map((b) => b.prompts.stats) });
      if (Date.now() - started > timeoutSec * 1000) return done({ ok: false, error: `timeout after ${timeoutSec}s` });
    }, 250);
  });
}

let failures = 0;
for (let i = 1; i <= games; i++) {
  const r = await playOne(i);
  if (!r.ok) {
    failures++;
    quiet("  last engine messages:\n    " + recent.slice(-60).map((l) => l.slice(0, 220)).join("\n    "));
    const counts = new Map();
    for (const w of warnings) { const k = w.replace(/"[^"]*"/g, '"…"'); counts.set(k, (counts.get(k) ?? 0) + 1); }
    for (const [k, n] of counts) quiet(`  warning ×${n}: ${k}`);
    quiet("  last warnings:\n    " + warnings.slice(-5).join("\n    "));
    // Each player's pending prompt at the moment of failure, pick by pick.
    for (const [pid, line] of lastPrompt) {
      if (!line) { quiet(`  ${pid}: no prompt pending`); continue; }
      try {
        const json = JSON.parse(line);
        quiet(`  ${pid}: ${json.type} ${json.id} "${json.details?.message ?? ""}"`);
        for (const pk of json.details?.picks ?? []) quiet(`      ${pk.type} "${pk.message ?? ""}" chits=${pk.details?.c?.length ?? "-"} targetGroups=${pk.details?.d?.map((g) => g.length).join("/") ?? "-"}`);
      } catch (e) { quiet(`  ${pid}: (unparsed) ${line.slice(0, 200)}`); }
    }
    lastPrompt.clear();
  }
  recent.length = 0;
  warnings = [];
  if (r.stats) {
    const sum = (f) => r.stats.reduce((n, st) => n + (f(st) ?? 0), 0);
    const untagged = {};
    r.stats.forEach((st) => Object.entries(st?.untagged ?? {}).forEach(([k, v]) => (untagged[k] = (untagged[k] ?? 0) + v)));
    quiet(`  ai: prompts ${sum((s) => s?.promptsAnswered)}, stepBacks ${sum((s) => s?.stepBacks)}, rejections ${sum((s) => s?.rejections)}, stalls ${sum((s) => s?.stalls)}, stuck ${sum((s) => s?.stuck)}, ruleErrors ${sum((s) => s?.ruleErrors)}, untagged ${JSON.stringify(untagged)}`);
  }
  quiet(`game ${i}: ${r.ok ? `finished in ${r.secs.toFixed(1)}s — winner ${r.winners.join(", ")}` : `FAILED — ${r.error}`} [${r.at}]`);
}
quiet(`${games - failures}/${games} games finished`);
process.exit(failures ? 1 : 0);


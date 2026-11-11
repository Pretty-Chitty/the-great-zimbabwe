// Aggregates testbed records (results/testbed-*.jsonl) into results/<name>-report.md and prints it.
//   node scripts/testbed/report.mjs results/testbed-<stamp>.jsonl [more.jsonl …]
import { readFileSync, writeFileSync } from "node:fs";

const files = process.argv.slice(2);
if (!files.length) {
  console.error("usage: node scripts/testbed/report.mjs <results.jsonl> [...]");
  process.exit(1);
}
const recs = files.flatMap((f) => readFileSync(f, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)));
const ok = recs.filter((r) => r.ok);

const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN);
const q = (a, p) => {
  if (!a.length) return NaN;
  const s = [...a].sort((x, y) => x - y);
  const i = (s.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i);
  return s[lo] + (s[hi] - s[lo]) * (i - lo);
};
const f1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : "–");
const pct = (x) => (Number.isFinite(x) ? `${(x * 100).toFixed(1)}%` : "–");
const lines = [];
const out = (s = "") => lines.push(s);
const table = (head, rows) => {
  out(`| ${head.join(" | ")} |`);
  out(`|${head.map(() => "---").join("|")}|`);
  for (const r of rows) out(`| ${r.join(" | ")} |`);
  out();
};
const counts = [...new Set(ok.map((r) => r.players))].sort((a, b) => a - b);
const groups = [...counts.map((n) => [`${n}p`, ok.filter((r) => r.players === n)]), ["all", ok]];
const seats = (rs) => rs.flatMap((r) => r.p.map((p) => ({ ...p, game: r })));
const sum = (o) => Object.values(o ?? {}).reduce((a, b) => a + b, 0);

out(`# The Great Zimbabwe AI testbed`);
out();
out(`${recs.length} games; ${ok.length} finished, ${recs.length - ok.length} failed; rule errors ${recs.reduce((s, r) => s + (r.ruleErrors ?? 0), 0)}.`);
const fails = recs.filter((r) => !r.ok);
if (fails.length) {
  const why = {};
  for (const r of fails) why[r.why ?? "?"] = (why[r.why ?? "?"] ?? 0) + 1;
  out(`Failures: ${Object.entries(why).map(([k, v]) => `${v} × ${k}`).join(", ")}`);
}
out();

out(`## Length and scores`);
out();
table(
  ["players", "games", "rounds", "winner VP / VR", "winner overshoot", "others' VP / VR", "ties on overshoot", "s/game"],
  groups.map(([g, rs]) => {
    const ps = seats(rs);
    const w = ps.filter((p) => p.won), o = ps.filter((p) => !p.won);
    const ties = rs.filter((r) => r.p.filter((p) => p.vp - p.vr === Math.max(...r.p.map((x) => x.vp - x.vr))).length > 1).length;
    return [
      g, rs.length,
      `${f1(mean(rs.map((r) => r.rounds)))} (${f1(q(rs.map((r) => r.rounds), 0.1))}–${f1(q(rs.map((r) => r.rounds), 0.9))})`,
      `${f1(mean(w.map((p) => p.vp)))} / ${f1(mean(w.map((p) => p.vr)))}`,
      f1(mean(w.map((p) => p.vp - p.vr))),
      `${f1(mean(o.map((p) => p.vp)))} / ${f1(mean(o.map((p) => p.vr)))}`,
      pct(ties / rs.length),
      f1(mean(rs.map((r) => r.ms / 1000))),
    ];
  }),
);

out(`## Win rate by place in the last round's order of play`);
out();
table(
  ["players", ...[1, 2, 3, 4, 5].map((k) => `#${k}`)],
  counts.map((n) => {
    const ps = seats(ok.filter((r) => r.players === n));
    return [`${n}p`, ...[1, 2, 3, 4, 5].map((k) => (k <= n ? pct(mean(ps.filter((p) => p.order === k).map((p) => (p.won ? 1 : 0)))) : ""))];
  }),
);

out(`## What winners do differently (all counts)`);
out();
const all = seats(ok);
const W = all.filter((p) => p.won), O = all.filter((p) => !p.won);
const row = (name, f) => [name, f1(mean(W.map(f))), f1(mean(O.map(f)))];
table(["per player", "winners", "others"], [
  row("VP", (p) => p.vp),
  row("VR", (p) => p.vr),
  row("monuments", (p) => p.monuments.length),
  row("highest monument", (p) => Math.max(0, ...p.monuments)),
  row("monument VP", (p) => p.monuments.reduce((s, l) => s + [0, 1, 3, 7, 13, 21][l], 0)),
  row("craftsmen", (p) => p.craftsmen.length),
  row("technologies", (p) => p.techs.length),
  row("specialists", (p) => p.specialists.length),
  row("builds (actions)", (p) => p.builds ?? 0),
  row("place-craftsmen actions", (p) => p.placeActions ?? 0),
  row("raises", (p) => p.raises ?? 0),
  row("gifts", (p) => p.gifts ?? 0),
  row("cattle given", (p) => p.giftCattle ?? 0),
  row("passes", (p) => p.passes ?? 0),
  row("cattle at the end", (p) => p.cattle),
  row("specialist uses", (p) => sum(p.specialistUses)),
]);

out(`## Gods`);
out();
const gods = [...new Set(all.map((p) => p.god).filter(Boolean))].sort();
table(["god", "adored by", "their win rate", "round chosen"], [
  ...gods.map((g) => {
    const ps = all.filter((p) => p.god === g);
    return [g, pct(ps.length / all.length), pct(mean(ps.map((p) => (p.won ? 1 : 0)))), f1(mean(ps.map((p) => p.godRound)))];
  }),
  ["(none)", pct(all.filter((p) => !p.god).length / all.length), pct(mean(all.filter((p) => !p.god).map((p) => (p.won ? 1 : 0)))), ""],
]);

out(`## Specialists and technologies`);
out();
const specs = ["shaman", "rainCeremony", "nomads", "herd", "builder"];
table(["specialist", "owned by", "owners' win rate"], specs.map((s) => {
  const ps = all.filter((p) => p.specialists.includes(s));
  return [s, pct(ps.length / all.length), pct(mean(ps.map((p) => (p.won ? 1 : 0))))];
}));
const kinds = ["potter", "woodCarver", "ivoryCarver", "diamondCutter", "vesselMaker", "sculptor", "throneMaker"];
table(["technology", "owned by", "craftsmen placed per game", "owners' win rate"], kinds.map((k) => {
  const ps = all.filter((p) => p.techs.includes(k));
  return [k, pct(ps.length / all.length), f1(mean(ok.map((r) => r.p.reduce((s, p) => s + p.craftsmen.filter((c) => c === k).length, 0)))), pct(mean(ps.map((p) => (p.won ? 1 : 0))))];
}));

out(`## Monument levels reached (per game)`);
out();
table(["level", ...counts.map((n) => `${n}p`)], [2, 3, 4, 5].map((lv) => [`raised to ${lv}`, ...counts.map((n) => f1(mean(ok.filter((r) => r.players === n).map((r) => r.p.reduce((s, p) => s + (p.raisedTo?.[lv] ?? 0), 0)))))]));

const text = lines.join("\n");
const name = files[0].replace(/\.jsonl$/, "");
writeFileSync(`${name}-report.md`, text);
console.log(text);

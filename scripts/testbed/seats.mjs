// Seat analysis: does position in turn order matter, and why?
//   node scripts/testbed/seats.mjs results/testbed-<stamp>.jsonl [more.jsonl…]
// Writes <first file>-seats.md beside the input. Reads the per-player fields from worker.mjs
// (order, activeTurns, bonusCopies, draftPos, draftUpgrade, draftDevBonus …). Older records
// without them still give the win-rate table.
import fs from "node:fs";

const files = process.argv.slice(2);
if (!files.length) {
  console.error("usage: node scripts/testbed/seats.mjs <results.jsonl…>");
  process.exit(1);
}
const games = files.flatMap((f) =>
  fs.readFileSync(f, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)).filter((g) => g.ok && g.p),
);

const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
const f1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : "–");
const f2 = (x) => (Number.isFinite(x) ? x.toFixed(2) : "–");
const pct = (x) => (Number.isFinite(x) ? (100 * x).toFixed(1) + "%" : "–");
/** Win rate with a 95% interval (Wilson). */
function rate(wins, n) {
  if (!n) return "–";
  const p = wins / n, z = 1.96, d = 1 + (z * z) / n;
  const c = (p + (z * z) / (2 * n)) / d, h = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d;
  return `${pct(p)} (${(100 * (c - h)).toFixed(1)}–${(100 * (c + h)).toFixed(1)})`;
}
const table = (head, rows) =>
  [`| ${head.join(" | ")} |`, `|${head.map(() => "---").join("|")}|`, ...rows.map((r) => `| ${r.join(" | ")} |`)].join("\n");

const out = [];
const byCount = new Map();
for (const g of games) {
  if (!byCount.has(g.players)) byCount.set(g.players, []);
  byCount.get(g.players).push(g);
}

for (const [n, gs] of [...byCount].sort((a, b) => a[0] - b[0])) {
  const ps = gs.flatMap((g) => g.p.map((p) => ({ ...p, game: g })));
  const has = (k) => ps.some((p) => p[k] !== undefined);
  out.push(`# Seats: ${n} players (${gs.length} games)`, "");
  out.push(
    "Position 0 is the first Active Player; play goes clockwise, so the last position is the player to the first Active Player's right. ",
    `Fair share is ${pct(1 / n)}. Win rates show a 95% interval; a tie counts as a win for each tied player.`,
    "",
  );

  // Chi-square on wins by position (ties make this approximate).
  const wins = Array.from({ length: n }, (_, k) => ps.filter((p) => p.order === k && p.won).length);
  const totalWins = wins.reduce((a, b) => a + b, 0);
  const chi = wins.reduce((s, w) => s + (w - totalWins / n) ** 2 / (totalWins / n), 0);
  // 95% critical values for df = n−1
  const crit = { 1: 3.84, 2: 5.99, 3: 7.81, 4: 9.49, 5: 11.07 }[n - 1];
  out.push(`Chi-square on wins by position: ${chi.toFixed(1)} (df ${n - 1}, 95% critical ${crit}) → ${chi > crit ? "**turn order matters**" : "consistent with a fair game"}.`, "");

  const cols = [
    ["win rate", (q) => rate(q.filter((p) => p.won).length, q.length)],
    ["VP", (q) => f1(mean(q.map((p) => p.vp)))],
    ["rank", (q) => f2(mean(q.map((p) => p.rank)))],
  ];
  if (has("activeTurns")) cols.push(["Active turns", (q) => f2(mean(q.map((p) => p.activeTurns)))]);
  if (has("bonusCopies")) {
    cols.push(["Bonus copies", (q) => f2(mean(q.map((p) => p.bonusCopies)))]);
    cols.push(["first copy (turn)", (q) => f1(mean(q.filter((p) => p.firstBonusCopyTurn).map((p) => p.firstBonusCopyTurn)))]);
  }
  if (has("draftPos")) cols.push(["draft pick", (q) => f2(mean(q.map((p) => p.draftPos + 1)))]);
  cols.push(
    ["launches", (q) => f2(mean(q.map((p) => p.launches)))],
    ["first launch (turn)", (q) => f1(mean(q.filter((p) => p.firstLaunchTurn).map((p) => p.firstLaunchTurn)))],
    ["Company Goals", (q) => f2(mean(q.map((p) => p.goals)))],
    ["Upgrades", (q) => f2(mean(q.map((p) => p.upgrades)))],
    ["Private Goals met", (q) => f2(mean(q.map((p) => p.fs?.privateMet ?? NaN)))],
  );
  out.push("## By position", "");
  out.push(
    table(
      ["position", "players", ...cols.map((c) => c[0])],
      Array.from({ length: n }, (_, k) => {
        const q = ps.filter((p) => p.order === k);
        return [String(k + 1), String(q.length), ...cols.map((c) => c[1](q))];
      }),
    ),
    "",
  );

  // Where each position's points come from.
  out.push("## VP sources by position", "");
  const src = [
    ["returns home", (p) => p.returnVp],
    ["Excursions", (p) => p.excursionVp],
    ["in play, other", (p) => (p.fs?.before ?? 0) - p.returnVp - p.excursionVp],
    ["leftovers", (p) => p.fs?.leftovers],
    ["upgrades", (p) => p.fs?.upgrades],
    ["Developments", (p) => p.fs?.developments],
    ["Company Goals", (p) => p.fs?.goals],
    ["Private Goals", (p) => p.fs?.private],
  ];
  out.push(
    table(
      ["position", "total", ...src.map((s) => s[0])],
      Array.from({ length: n }, (_, k) => {
        const q = ps.filter((p) => p.order === k);
        return [String(k + 1), f1(mean(q.map((p) => p.vp))), ...src.map((s) => f1(mean(q.map(s[1]))))];
      }),
    ),
    "",
  );

  if (has("activeTurns")) {
    out.push("## Active turns", "", "Games end on a VP trigger, so some positions get one Active turn fewer than others.", "");
    const vals = [...new Set(ps.map((p) => p.activeTurns))].sort((a, b) => a - b);
    out.push(
      table(
        ["Active turns", "players", "win rate", "VP", ...Array.from({ length: n }, (_, k) => `share at pos ${k + 1}`)],
        vals.map((v) => {
          const q = ps.filter((p) => p.activeTurns === v);
          return [
            String(v), String(q.length), rate(q.filter((p) => p.won).length, q.length), f1(mean(q.map((p) => p.vp))),
            ...Array.from({ length: n }, (_, k) => pct(ps.filter((p) => p.order === k && p.activeTurns === v).length / ps.filter((p) => p.order === k).length)),
          ];
        }),
      ),
      "",
    );
    // Within a game: did having fewer Active turns than the max cost you?
    const short = ps.filter((p) => p.activeTurns < Math.max(...p.game.p.map((x) => x.activeTurns)));
    const full = ps.filter((p) => p.activeTurns === Math.max(...p.game.p.map((x) => x.activeTurns)));
    out.push(`One Active turn short of the most in that game: win rate ${rate(short.filter((p) => p.won).length, short.length)} vs ${rate(full.filter((p) => p.won).length, full.length)} for those with the most.`, "");
  }

  if (has("draftUpgrade")) {
    out.push("## Starting draft (S-STD13)", "", "Draft pick 1 goes first (the last position in turn order). What each pick takes, and how it does:", "");
    const ups = [...new Set(ps.map((p) => p.draftUpgrade).filter(Boolean))].sort();
    out.push(
      table(
        ["draft pick", "position", "win rate", "builds first", ...ups],
        Array.from({ length: n }, (_, k) => {
          const q = ps.filter((p) => p.draftPos === k);
          const pos = mean(q.map((p) => p.order + 1));
          return [String(k + 1), f1(pos), rate(q.filter((p) => p.won).length, q.length), pct(mean(q.map((p) => (p.draftFirst === "develop" ? 1 : 0)))),
            ...ups.map((u) => pct(q.filter((p) => p.draftUpgrade === u).length / q.length))];
        }),
      ),
      "",
    );
    out.push("Win rate by the Upgrade taken in the draft:", "");
    out.push(
      table(
        ["Upgrade", "players", "win rate", "VP"],
        ups.map((u) => {
          const q = ps.filter((p) => p.draftUpgrade === u);
          return [u, String(q.length), rate(q.filter((p) => p.won).length, q.length), f1(mean(q.map((p) => p.vp)))];
        }).sort((a, b) => parseFloat(b[2]) - parseFloat(a[2])),
      ),
      "",
    );
    const bons = [...new Set(ps.map((p) => p.draftDevBonus).filter(Boolean))].sort();
    out.push("Win rate by the build bonus of the free starting Development:", "");
    out.push(
      table(
        ["pod bonus", "players", "win rate", "VP"],
        bons.map((b) => {
          const q = ps.filter((p) => p.draftDevBonus === b);
          return [b, String(q.length), rate(q.filter((p) => p.won).length, q.length), f1(mean(q.map((p) => p.vp)))];
        }),
      ),
      "",
    );
  }

  if (has("bonusCopies") && ps.some((p) => p.bonusCopies)) {
    out.push("## Bonus token copies (CHO5, 5+ players)", "");
    const vals = [...new Set(ps.map((p) => p.bonusCopies))].sort((a, b) => a - b);
    out.push(
      table(
        ["copies", "players", "win rate", "VP"],
        vals.map((v) => {
          const q = ps.filter((p) => p.bonusCopies === v);
          return [String(v), String(q.length), rate(q.filter((p) => p.won).length, q.length), f1(mean(q.map((p) => p.vp)))];
        }),
      ),
      "",
    );
  }
}

const dest = files[0].replace(/\.jsonl$/, "") + "-seats.md";
fs.writeFileSync(dest, out.join("\n"));
console.log(out.join("\n"));
console.log(`\nwrote ${dest}`);

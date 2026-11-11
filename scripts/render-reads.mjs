// Lists every read in a render() (and a dropdown's renderBody()/renderLabel()) of state that is not the chit's
// own: the parent's fields and methods, siblings, the root, helpers handed `this`, module-level `let`s. The client
// redraws a chit only when its own serialized state changes, so each of these is a picture that can go stale.
// Reads of the parent's type or role (`isGalaxy`, `role`, `kind`, `instanceof`) are listed as safe: they cannot
// change while the chit stays where it is. Everything else is for review: can it change while this chit's own
// fields do not? If so, store the value on the chit when things arrive or leave (references/chits-and-rendering.md,
// "A render reads only its own chit").
//   node ~/.claude/skills/board-game-port/scripts/render-reads.mjs [src=src] [--all]
// --all also prints the safe reads. Plain Node, no packages.
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const showAll = args.includes("--all");
const srcDir = args.find((a) => !a.startsWith("--")) ?? "src";

const files = [];
(function walk(d) {
  for (const f of readdirSync(d)) {
    const p = path.join(d, f);
    if (statSync(p).isDirectory()) { if (f !== "node_modules") walk(p); }
    else if (/\.(ts|tsx)$/.test(f) && !/Library\.ts$/.test(f) && !f.endsWith(".d.ts")) files.push(p);
  }
})(srcDir);

/** The text with comments and string contents blanked (same length, so offsets and lines still match). */
function blank(src) {
  let out = "", i = 0;
  const n = src.length;
  while (i < n) {
    const c = src[i], d = src[i + 1];
    if (c === "/" && d === "/") { while (i < n && src[i] !== "\n") { out += " "; i++; } continue; }
    if (c === "/" && d === "*") { while (i < n && !(src[i] === "*" && src[i + 1] === "/")) { out += src[i] === "\n" ? "\n" : " "; i++; } out += "  "; i += 2; continue; }
    if (c === '"' || c === "'") {
      out += c; i++;
      while (i < n && src[i] !== c && src[i] !== "\n") { if (src[i] === "\\") { out += " "; i++; } out += " "; i++; }
      out += src[i] ?? ""; i++; continue;
    }
    if (c === "`") {
      // keep ${…} expressions (they are code), blank the literal text
      out += c; i++;
      while (i < n && src[i] !== "`") {
        if (src[i] === "\\") { out += "  "; i += 2; continue; }
        if (src[i] === "$" && src[i + 1] === "{") {
          let depth = 0;
          while (i < n) { const ch = src[i]; out += ch; i++; if (ch === "{") depth++; else if (ch === "}" && --depth === 0) break; }
          continue;
        }
        out += src[i] === "\n" ? "\n" : " "; i++;
      }
      out += "`"; i++; continue;
    }
    out += c; i++;
  }
  return out;
}

const lineOf = (text, at) => text.slice(0, at).split("\n").length;
const SAFE_PROP = /^(is[A-Z]\w*|role|kind|type|side|category|constructor)$/;
let review = 0, safe = 0;

for (const file of files) {
  const raw = readFileSync(file, "utf8");
  const text = blank(raw);
  // module-level `let`s: mutable state shared by every chit
  const moduleLets = [...text.matchAll(/^let\s+(\w+)/gm)].map((m) => m[1]).filter((v) => !/^_/.test(v));
  for (const m of text.matchAll(/^\s*(?:override\s+)?(render|renderBody|renderLabel)\s*\([^)]*\)[^{]*\{/gm)) {
    const start = m.index + m[0].length;
    let depth = 1, i = start;
    while (i < text.length && depth > 0) { if (text[i] === "{") depth++; else if (text[i] === "}") depth--; i++; }
    const body = text.slice(start, i - 1);
    const at = (k) => lineOf(text, start + k);
    // the enclosing class
    const before = text.slice(0, m.index);
    const cls = [...before.matchAll(/class\s+(\w+)/g)].at(-1)?.[1] ?? "?";
    const found = [];
    // aliases of the parent: `const x = this.parent` (with or without a cast), and the bare expression itself
    const aliases = new Set(["this.parent"]);
    for (const a of body.matchAll(/(?:const|let)\s+(\w+)\s*=\s*\(?\s*this\.parent(?:\s+as\s+[\w<>|\s]+)?\)?\s*;/g)) aliases.add(a[1]);
    for (const alias of aliases) {
      const esc = alias.replace(".", "\\.");
      const re = alias === "this.parent"
        ? /\(?this\.parent(?:\s+as\s+[\w<>|\s]+?)?\)?(\?)?\.(\w+)(\s*\()?/g
        : new RegExp(`(?<![\\w.])${esc}(\\?)?\\.(\\w+)(\\s*\\()?`, "g");
      for (const r of body.matchAll(re)) {
        const prop = r[2], call = !!r[3];
        const kind = SAFE_PROP.test(prop) ? "safe" : call ? "method" : "field";
        found.push({ line: at(r.index), kind, what: `parent.${prop}${call ? "()" : ""}` });
      }
      // passed on whole: rowBelowMat(spec, this.parent), helper(parent)
      for (const r of body.matchAll(new RegExp(`(?<![\\w.])(\\w+)\\([^()]*(?<![\\w.])${esc}(?![\\w.?])[^()]*\\)`, "g"))) {
        const fn = r[1];
        found.push({ line: at(r.index), kind: /^is[A-Z]/.test(fn) ? "safe" : "helper", what: `${fn}(…parent…): check what it reads` });
      }
    }
    for (const r of body.matchAll(/this\.parent\s+instanceof\s+(\w+)/g)) found.push({ line: at(r.index), kind: "safe", what: `parent instanceof ${r[1]}` });
    // the root, found by walking up
    for (const r of body.matchAll(/while\s*\(\s*\w+\??\.parent\s*\)|\bgetRoot\s*\(|\.root\b/g)) found.push({ line: at(r.index), kind: "root", what: "reads the root: anything on the table" });
    // helpers handed the chit itself, which may read its siblings or parent
    for (const r of body.matchAll(/(?<![\w.])(\w+)\(\s*this\s*[,)]/g)) {
      if (/^(clickable|storedPiece|galleryFit|super)$/.test(r[1])) continue;
      found.push({ line: at(r.index), kind: "helper", what: `${r[1]}(this): check it reads only this chit` });
    }
    for (const v of moduleLets) for (const r of body.matchAll(new RegExp(`\\b${v}\\b`, "g"))) found.push({ line: at(r.index), kind: "module", what: `module-level let ${v}` });
    const shown = found.filter((f) => showAll || f.kind !== "safe");
    safe += found.length - found.filter((f) => f.kind !== "safe").length;
    review += found.filter((f) => f.kind !== "safe").length;
    if (!shown.length) continue;
    console.log(`\n${file} — ${cls}.${m[1]}()`);
    const seen = new Set();
    for (const f of shown.sort((a, b) => a.line - b.line)) {
      const key = `${f.line}:${f.what}`;
      if (seen.has(key)) continue;
      seen.add(key);
      console.log(`  ${String(f.line).padStart(5)}  ${f.kind.padEnd(6)}  ${f.what}`);
    }
  }
}
console.log(`\n${review} read(s) to review, ${safe} type/role check(s) listed as safe${showAll ? "" : " (--all shows them)"}.`);
console.log("For each: can it change while this chit's own fields do not? Then the picture goes stale.");

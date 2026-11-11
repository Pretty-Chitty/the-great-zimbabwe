/** Dev only: `/demo?autoplay&stopAt=word` answers the human seat's prompts with the AI rules until a prompt (or one
 *  of its picks) mentions `word`, so screenshots can reach any prompt. Inert without the parameter or a browser.
 *  `&boost=tag=name,…` steers it: options tagged `tag` (whose card is `name`, if given) win, e.g.
 *  `boost=turn.specialist=shaman` or `boost=turn.god=dziva`. */
import { ButtonPick, ChitPick, Turn } from "@pretty-chitty/core";
import { ai } from "./ai";
import type { Root } from "./chits/Root";

export function installAutoplay(root: Root) {
  if (typeof window === "undefined" || !window.location) return; // the node bundle has a window, but no location
  const params = new URLSearchParams(window.location.search);
  if (!params.has("autoplay")) return;
  const stopAt = params.get("stopAt") ?? "";
  const boosts = (params.get("boost") ?? "").split(",").filter(Boolean).map((b) => b.split("="));
  const boosted = (tag: string | undefined, chit: any) =>
    boosts.some(([k, name]) => k === tag && (!name || [chit?.specialist, chit?.god, chit?.action, chit?.kind].includes(name)));
  const proto = Turn.prototype as any;
  if (proto.__autoplayOriginal) return;
  const original = proto.pick;
  proto.__autoplayOriginal = original;
  let stopped = false;
  proto.pick = function (this: any, ...args: any[]) {
    // the engine's own normalisation: pick(picks), pick(message, picks) or pick(message, help, picks)
    let [message, help, picks] = args;
    if (typeof message !== "string") [picks, message, help] = [message, undefined, undefined];
    if (help !== undefined && typeof help !== "string") [picks, help] = [help, undefined];
    const call = (ps: any) => (message === undefined ? original.call(this, ps) : original.call(this, message, help ?? "", ps));
    const human = root.players.find((p) => !p.ai) ?? root.players.copy()[0];
    const list = ([picks].flat(3) as any[]).filter((p) => p && ((p.chits?.length ?? 0) > 0 || p instanceof ButtonPick));
    const text = [message ?? "", ...list.map((p) => p.messageContents ?? "")].join(" | ");
    if (stopped || this.player?.playerId !== human.playerId) return call(picks);
    if (stopAt && text.includes(stopAt)) {
      stopped = true;
      return call(picks);
    }
    // score every option with the seat's AI rules; offer only the best, which the engine answers by itself
    let best: { score: number; pick: any; chit?: any; drop?: { dt: any; target: any } } | undefined;
    for (const p of list) {
      const rule = p.aiTag ? (ai.rules as any)[p.aiTag.k] : undefined;
      const ctx = { view: root, me: human, options: [], prompt: {}, random: () => 0.5, memory: {}, find: () => undefined, params: {} };
      const score = (option: any) => {
        if (boosted(p.aiTag?.k, option.chit)) return 1000;
        try {
          const s = rule ? rule(option, ctx) : 0;
          return typeof s === "number" ? s : s.score;
        } catch {
          return 0;
        }
      };
      if (p.dropTargets) {
        // a drag: score every target the piece can go to
        const tag = (p as any).aiTag;
        for (const dt of p.dropTargets)
          for (const target of dt.chits) {
            const s = score({ kind: "drag", chit: p.chits[0], target, data: tag?.d });
            if (!best || s > best.score) best = { score: s, pick: p, chit: undefined, drop: { dt, target } };
          }
      } else if (p instanceof ChitPick) {
        const tag = (p as any).aiTag;
        for (const chit of (p as any).chits) {
          const s = score({ kind: "chit", chit, data: tag?.d });
          if (!best || s > best.score) best = { score: s, pick: p, chit };
        }
      } else {
        const s = score({ kind: "button", button: p.button, data: p.aiTag?.d });
        if (!best || s > best.score) best = { score: s, pick: p };
      }
    }
    if (!best) return call(picks);
    if (best.chit) best.pick.chits = [best.chit];
    if (best.drop) {
      best.drop.dt.chits = [best.drop.target];
      best.pick.dropTargets = [best.drop.dt];
    }
    return call([best.pick]);
  };
}

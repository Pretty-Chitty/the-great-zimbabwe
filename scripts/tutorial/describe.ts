// A text picture of the table for the tutorial harness: what a narrator needs to know (and what a replay
// comparison fingerprints). Plain words, so a trace reads like the board.
import type { Root } from "../../src/chits/Root";
import type { Player } from "../../src/chits/Player";
import { CRAFTSMAN, EMPIRE, GOD, SPECIALIST } from "../../src/consts";

export function describePlayer(root: Root, p: Player): string {
  const mons = root.map.squares
    .filter((s) => s.monument.length && s.monument.get(0).colour === p.colourKey)
    .map((s) => `L${s.monument.length}@${s.x},${s.y}${s.raisedOn === root.turnSerial ? "*" : ""}`);
  const crafts = root.map.craftsmen.filter((c) => c.shield?.colour === p.colourKey).map((c) => `${CRAFTSMAN[c.kind].name}@${c.x},${c.y}`);
  const techs = p.techs.map((t) => `${CRAFTSMAN[t.kind].name} ${t.price?.value ?? "?"}${t.cattle.length ? ` (+${t.cattle.length})` : ""}`);
  return [
    `${p.name} (${EMPIRE[p.colourKey]}): ${p.vp()} VP / ${p.vr()} VR, ${p.cattleCount()} cattle, ${p.discSpark.value} discs, order ${p.orderSlot || "-"}`,
    `  god ${p.god ? GOD[p.god.god].name : "-"}; specialists ${p.specialists.map((s) => SPECIALIST[s.specialist].name).join(", ") || "-"}`,
    `  monuments ${mons.join(" ") || "-"}; craftsmen ${crafts.join(" ") || "-"}; technologies ${techs.join(", ") || "-"}`,
  ].join("\n");
}

export function describeTable(root: Root, me: Player): string {
  const used = root.map.squares.filter((s) => s.used.length).map((s) => `${s.x},${s.y}`);
  return [
    `round ${root.round}, turn ${root.turnSerial}; queue ${root.court.queue.copy().sort((a, b) => a.slot - b.slot).map((q) => `${q.owner}(${q.cattle.length})`).join(" ")}`,
    `  gods ${root.display.gods.map((g) => GOD[g.god].name).join(", ")}; specialists ${root.display.available.map((s) => SPECIALIST[s.specialist].name).join(", ") || "-"}`,
    `  used markers ${used.join(" ") || "-"}`,
    ...root.inOrder().map((p) => describePlayer(root, p)),
    `  me: ${me.name}`,
  ].join("\n");
}

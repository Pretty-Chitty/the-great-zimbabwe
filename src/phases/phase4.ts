/** Phase IV: Let Us Compare Mythologies (RULES P4). */
import { Turn } from "@pretty-chitty/core";
import type { Root } from "../chits/Root";
import type { Player } from "../chits/Player";

/** P4.3–P4.6 (Q7): the biggest overshoot; Xango wins a tie on it; then the most VP; then the earlier player. */
export function rankWinners(players: Player[]): Player[] {
  const xango = (p: Player) => (p.god?.god === "xango" ? 1 : 0);
  return [...players].sort(
    (a, b) => b.vp() - b.vr() - (a.vp() - a.vr()) || xango(b) - xango(a) || b.vp() - a.vp() || a.orderSlot - b.orderSlot,
  );
}

export function phase4(root: Root, turn: Turn<any, Player, Root>): Player | undefined {
  const reached = root.players.filter((p) => p.vp() >= p.vr()); // P4.1
  if (reached.length) {
    const winner = rankWinners(reached)[0]; // P4.2–P4.6
    turn.log(`${winner.logKey} reached the victory requirement (${winner.vp()} VP of ${winner.vr()}) and won`);
    turn.flush();
    return winner;
  }
  // P4.7: clear the used markers and play another round
  for (const sq of root.map.squares.copy())
    for (const m of sq.used.copy()) {
      m.parentFallback = undefined;
      m.removeFromParent();
    }
  turn.flush();
  return undefined;
}

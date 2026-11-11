/** Phase III: Revenues (RULES P3). No decisions: everyone at once. */
import { Turn } from "@pretty-chitty/core";
import type { Root } from "../chits/Root";
import type { Player } from "../chits/Player";
import type { Cattle } from "../chits/Cattle";
import type { OrderedOutlet } from "@pretty-chitty/core";

/** P3.1: the cards whose cattle come back to the player. */
function paidCards(p: Player): { cattle: OrderedOutlet<Cattle> }[] {
  return [...p.techs.copy(), ...p.specialists.copy(), ...(p.god ? [p.god] : [])];
}

/** What the next revenue phase pays a player: the cattle waiting on their cards (P3.1), and income of 1 per level of
 *  their highest monument (P3.2) plus Engai's 2 (P3.3). The player aid reads this too. */
export function revenue(p: Player): { onCards: number; income: number } {
  return {
    onCards: paidCards(p).reduce((n, card) => n + card.cattle.length, 0),
    income: p.highestMonument() + (p.god?.god === "engai" ? 2 : 0),
  };
}

export function phase3(root: Root, turn: Turn<any, Player, Root>) {
  for (const p of root.players.copy()) {
    const { income } = revenue(p);
    let collected = 0;
    for (const card of paidCards(p)) collected += p.collect(card);
    p.gain(income);
    turn.log(`${p.logKey} collected ${collected} cattle from cards and ${income} income`);
  }
  turn.flush();
}

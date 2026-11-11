/** Phase I: The Generosity of Kings (RULES P1). */
import { Turn } from "@pretty-chitty/core";
import { GiveButton, PassButton, StepButton } from "../ButtonLibrary";
import { EMPIRE, PlayerColour } from "../consts";
import type { Root } from "../chits/Root";
import type { Player } from "../chits/Player";
import type { Plaque } from "../chits/Plaque";

/** G.ELEGUA: up to 3 of the Elegua player's own first gift this phase come from the common stock (Q6). */
function free(p: Player): number {
  return p.god?.god === "elegua" && !p.hasGiven ? 3 : 0;
}

export async function phase1(root: Root, turn: Turn<any, Player, Root>) {
  const players = root.players.copy();
  // P1.1, P1.2, P1.3: clear the order track, line the plaques up
  players.forEach((p) => {
    p.orderSlot = 0;
    p.hasGiven = false;
  });
  root.lastGift = 0;
  root.giftPointer = 0;
  root.arrangeQueue();
  root.syncAll();
  turn.log(`Round ${root.round}: the generosity of kings`);
  turn.flush();

  const plaques = root.court.queue.copy().sort((a, b) => a.slot - b.slot);
  const owner = (q: Plaque) => players.find((p) => p.colourKey === q.owner);
  // P1.4: bidding starts with the first player plaque's owner and goes round the queue
  const bidders = plaques.map(owner).filter((p): p is Player => !!p);
  let i = 0;
  while (bidders.filter((p) => !p.orderSlot).length > 1) {
    const p = bidders[i % bidders.length];
    i++;
    if (p.orderSlot) continue;
    await turn.createTurn([root], p, (t) => bid(root, t, p, plaques));
  }
  // P1.12: the last one in takes the first place
  const last = bidders.find((p) => !p.orderSlot)!;
  last.orderSlot = 1;
  root.syncAll();
  turn.log(`${last.logKey} gave the most and moves first`);
  turn.flush();

  // P1.13: every player takes the cattle on their plaque; Shadipinyi's goes to his adorer (Q5: else the stock)
  for (const q of plaques) {
    const p = q.owner === "shadipinyi" ? root.adorer("shadipinyi") : owner(q);
    if (p) {
      const n = p.collect(q);
      if (n) turn.log(`${p.logKey} took ${n} cattle from ${q.owner === "shadipinyi" ? "Shadipinyi's plaque" : `the ${EMPIRE[q.owner as PlayerColour]} plaque`}`);
    } else {
      for (const c of q.cattle.copy()) {
        c.parentFallback = undefined;
        c.removeFromParent();
      }
    }
  }
  turn.flush();
}

async function bid(root: Root, t: Turn<any, Player, Root>, p: Player, plaques: Plaque[]) {
  const min = root.lastGift + 1; // P1.5, P1.6
  const max = p.cattleCount() + free(p); // P1.7
  const passed = root.players.filter((q) => q.orderSlot > 0).length;
  const doPass = () => {
    // P1.11: the last open place on the order track
    p.orderSlot = root.players.length - passed;
    p.decisions++;
    root.syncAll();
  };
  if (max < min) {
    // a gift is paid in full: with too little cattle the only answer is to pass
    doPass();
    t.log(`${p.logKey} could not give ${min} and passed`);
    return;
  }
  p.bidDraft = min;
  let given = 0;
  t.markZipStartPoint();
  while (!given && !p.orderSlot) {
    const help =
      `Gifts are shared out one cattle at a time over every plaque in the queue. Passing takes the last open place in the order of play.` +
      (free(p) ? ` Elegua pays up to 3 of this first gift from the common stock.` : ``);
    // left to right: pass, the steps down and up, then give (the developer: pass furthest left, give furthest right)
    await t.pick(`give a gift of at least ${min} cattle, or pass`, help, [
      new PassButton(doPass).pick().ai("bid.pass"),
      p.bidDraft - 1 >= min && new StepButton(() => { p.bidDraft -= 1; }).config(-1).pick().ai("bid.step", { by: -1 }),
      p.bidDraft + 1 <= max && new StepButton(() => { p.bidDraft += 1; }).config(1).pick().ai("bid.step", { by: 1 }),
      p.bidDraft + 5 <= max && new StepButton(() => { p.bidDraft += 5; }).config(5).pick().ai("bid.step", { by: 5 }),
      new GiveButton(() => { given = p.bidDraft; })
        .config(p.bidDraft)
        .pick()
        .focus([root.court, p])
        .ai("bid.give", { amount: p.bidDraft, min, max }),
    ]);
    p.decisions++;
    t.flush();
    t.zip();
  }
  if (p.orderSlot) {
    t.log(`${p.logKey} passed and will play ${ordinal(p.orderSlot)}`);
    return;
  }
  // P1.9, P1.10: one cattle at a time round every plaque, from where the last gift stopped
  const fromStock = Math.min(free(p), given);
  for (let k = 0; k < given; k++) {
    const q = plaques[root.giftPointer % plaques.length];
    root.giftPointer++;
    if (k < fromStock) q.cattle.add(root.stock.draw().set((c) => { c.parentFallback = q; })); // Elegua's, out of the plaque
    else p.pay(1, q);
  }
  p.hasGiven = true;
  root.lastGift = given;
  t.log(`${p.logKey} gave ${given} cattle${fromStock ? ` (${fromStock} of them from Elegua)` : ""}`);
}

export function ordinal(n: number) {
  return ["", "first", "second", "third", "fourth", "fifth"][n] ?? `${n}th`;
}

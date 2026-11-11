import { Chit, ChitRenderSpec, Ordered, OrderedOutlet } from "@pretty-chitty/core";
import { CARD_GAP, CARD_LONG, CARD_SHORT } from "../sizes";
import { SPECIALIST, SpecialistId } from "../consts";
import { CardFace } from "../canvas/CardFace";
import { vrLabel } from "../canvas/cardStyle";
import { cardObject, cardRow } from "../cards";
import { clickable } from "../render";
import type { Cattle } from "./Cattle";

/** A specialist card (C22, T4). Payments to use it pile on it until Phase III. */
export class SpecialistCard extends Chit {
  specialist: SpecialistId = "shaman";
  slot = 0;
  /** P2.13: each specialist once per turn. */
  usedThisTurn = false;

  @Ordered public cattle = new OrderedOutlet<Cattle>();

  override render(spec: ChitRenderSpec): void {
    cardObject(spec, this, new CardFace().set((f) => (f.card = this.specialist)).material, false);
    if (this.parentOutlet === "available") {
      spec.offsetX = (this.slot - 2) * (CARD_SHORT + CARD_GAP);
      spec.offsetY = -(CARD_LONG + CARD_GAP);
    } else if (this.parentOutlet === "specialists") {
      cardRow(spec);
    }
    // on the art band, clear of the rules text
    spec.setOutletPosition("cattle", 0, CARD_LONG * 0.15, 0);
    spec.addCounterToOrderedOutlet(this.cattle, { fontSize: 0.32, fill: "#ffffff", stroke: "#000000" }, 2, 100, "bottom", 0.05);
    const s = SPECIALIST[this.specialist];
    spec.summary = `**${s.name}** (${vrLabel(s.vr)})\n\n${s.text}.`;
    clickable(spec);
  }
}

import { Chit, ChitRenderSpec, Ordered, OrderedOutlet } from "@pretty-chitty/core";
import { CARD_GAP, CARD_LONG, CARD_SHORT } from "../sizes";
import { GOD, GodId } from "../consts";
import { CardFace } from "../canvas/CardFace";
import { vrLabel } from "../canvas/cardStyle";
import { cardObject } from "../cards";
import { clickable } from "../render";
import type { Cattle } from "./Cattle";

/** A god card (C23, T3). In the display it keeps its own slot; the adorer has it on their panel. */
export class GodCard extends Chit {
  god: GodId = "gu";
  /** Its place in the display (two rows of four), fixed at setup. */
  slot = 0;

  @Ordered public cattle = new OrderedOutlet<Cattle>();

  override render(spec: ChitRenderSpec): void {
    cardObject(spec, this, new CardFace().set((f) => (f.card = this.god)).material, false);
    if (this.parentOutlet === "gods") {
      spec.offsetX = ((this.slot % 4) - 1.5) * (CARD_SHORT + CARD_GAP);
      spec.offsetY = (this.slot < 4 ? 1 : 0) * (CARD_LONG + CARD_GAP);
    }
    // on the art band, clear of the rules text
    spec.setOutletPosition("cattle", 0, CARD_LONG * 0.15, 0);
    spec.addCounterToOrderedOutlet(this.cattle, { fontSize: 0.32, fill: "#ffffff", stroke: "#000000" }, 2, 100, "bottom", 0.05);
    const g = GOD[this.god];
    spec.summary = `**${g.name}, ${g.epithet}** (${vrLabel(g.vr)})\n\n${g.text}.`;
    clickable(spec);
  }
}

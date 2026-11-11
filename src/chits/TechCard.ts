import { Chit, ChildOutlet, ChitRenderSpec, Ordered, OrderedOutlet } from "@pretty-chitty/core";
import { CRAFTSMAN, CraftsmanKind, RESOURCE_NAME } from "../consts";
import { TechFace } from "../canvas/TechFace";
import { vrLabel } from "../canvas/cardStyle";
import { cardObject, cardRow } from "../cards";
import { clickable } from "../render";
import { aOrAn } from "../util";
import type { PriceMarker } from "./PriceMarker";
import type { Cattle } from "./Cattle";

/** A technology card (C20, C21). `copy` 0 is the cheaper card of its type, 1 the dearer (S3). On a player's panel
 *  it carries its price marker and the cattle paid to it. */
export class TechCard extends Chit {
  kind: CraftsmanKind = "potter";
  copy: 0 | 1 = 0;

  @ChildOutlet public price?: PriceMarker;
  @Ordered public cattle = new OrderedOutlet<Cattle>();

  override render(spec: ChitRenderSpec): void {
    const face = new TechFace().set((f) => {
      f.kind = this.kind;
      f.copy = this.copy;
    }).material;
    cardObject(spec, this, face, true);
    if (this.parentOutlet === "techs") cardRow(spec);
    else if (this.parentOutlet === "cards") {
      spec.splay.enabled = true;
      spec.splay.rows = 1;
      spec.splay.columns = 1;
    }
    // the price marker in the middle of the print's empty band right of the good's picture (x 0.71–0.87 of the card),
    // clear of the VR above and the printed cattle below; at x 1.52 it ran into the frame and under the VR. Cattle paid
    // to the card go on the good's picture
    spec.setOutletPosition("price", 1.25, -0.2, 0);
    spec.setOutletPosition("cattle", -0.4, -0.3, 0);
    spec.addCounterToOrderedOutlet(this.cattle, { fontSize: 0.32, fill: "#ffffff", stroke: "#000000" }, 2, 100, "bottom", 0.05);
    const d = CRAFTSMAN[this.kind];
    const input = d.input ? ` and ${aOrAn(CRAFTSMAN[d.input].good)}` : "";
    spec.summary =
      `**${d.name}** (${vrLabel(d.vr[this.copy])})\n\n` +
      `Build for ${d.cost} cattle; scores ${d.vp} VP. Needs ${RESOURCE_NAME[d.resource]}${input} in range. Makes ${d.good}.`;
    clickable(spec);
  }
}

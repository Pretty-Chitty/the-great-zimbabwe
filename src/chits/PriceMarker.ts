import { Chit, ChitRenderSpec } from "@pretty-chitty/core";
import { PRICE, TOKEN_THICK } from "../sizes";
import { priceArt } from "../art";
import { LIFT, cardboardImage, clickable, galleryFit } from "../render";

/** A price marker (K6): 1, 2 or 3 cattle, on a technology card it prices (P2.34). */
export class PriceMarker extends Chit {
  value: 1 | 2 | 3 = 1;

  override render(spec: ChitRenderSpec): void {
    spec.object = cardboardImage(PRICE, PRICE, TOKEN_THICK, priceArt[this.value]);
    spec.zLiftRatio = LIFT.piece;
    spec.showDetailsOnLongPress = true;
    spec.summary = `**Price ${this.value}**\n\nEach good from this player's craftsmen of this kind costs ${this.value} cattle.`;
    galleryFit(spec, 1, 1, 200);
    clickable(spec);
  }
}

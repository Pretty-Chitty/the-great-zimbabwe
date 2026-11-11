import { ChitRenderSpec, GameBagChit } from "@pretty-chitty/core";
import { PRICE, TOKEN_THICK } from "../sizes";
import { priceArt } from "../art";
import { cardboardImage, clickable, galleryFit } from "../render";
import { PriceMarker } from "./PriceMarker";

/** The price markers of one value (unlimited): an option in the prices gallery, never on the table. */
export class PricePile extends GameBagChit<PriceMarker> {
  value: 1 | 2 | 3 = 1;

  chitGenerator(): PriceMarker {
    return new PriceMarker().set((m) => (m.value = this.value));
  }

  override render(spec: ChitRenderSpec): void {
    spec.object = cardboardImage(PRICE, PRICE, TOKEN_THICK * 3, priceArt[this.value]);
    spec.showDetailsOnLongPress = true;
    spec.summary = `**Price markers: ${this.value}**\n\nSet a new technology's price to ${this.value} cattle.`;
    galleryFit(spec, 1, 1, 200);
    clickable(spec);
  }
}

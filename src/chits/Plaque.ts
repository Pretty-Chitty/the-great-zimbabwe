import { Chit, ChitRenderSpec, Ordered, OrderedOutlet } from "@pretty-chitty/core";
import { EMPIRE, PlayerColour } from "../consts";
import { PLAQUE_H, PLAQUE_W, QUEUE_SCALE, TILE_THICK } from "../sizes";
import { plaqueArt } from "../art";
import { cardboardImage, clickable, galleryFit } from "../render";
import type { Cattle } from "./Cattle";

/** An empire plaque (C31), or Shadipinyi's. Plaques stand in the queue all game; gifts in Phase I pile on them. */
export class Plaque extends Chit {
  owner: PlayerColour | "shadipinyi" = "red";
  /** Place in this round's queue (P1.2, P1.3), set by the court. */
  slot = 0;
  ox = 0;
  oy = 0;

  @Ordered public cattle = new OrderedOutlet<Cattle>();

  override render(spec: ChitRenderSpec): void {
    // smaller in the Kings queue (one row), full size as a player's own copy
    const s = this.parentOutlet === "queue" ? QUEUE_SCALE : 1;
    spec.object = cardboardImage(PLAQUE_W * s, PLAQUE_H * s, TILE_THICK, plaqueArt[this.owner]);
    spec.offsetX = this.ox;
    spec.offsetY = this.oy;
    spec.childrenOffsetZ = 0;
    spec.setOutletPosition("cattle", 0, -0.35 * s, 0);
    spec.addCounterToOrderedOutlet(this.cattle, { fontSize: 0.34, fill: "#ffffff", stroke: "#000000" }, 2, 100, "bottom", 0.05);
    spec.showDetailsOnLongPress = true;
    spec.summary =
      this.owner === "shadipinyi"
        ? "**Shadipinyi, God of Drunks**\n\nHis plaque leads the queue and takes gifts like the others. Whoever adores him takes its cattle."
        : `**${EMPIRE[this.owner]} Empire**\n\nGifts in the generosity of kings are shared out over every plaque in the queue.`;
    galleryFit(spec, PLAQUE_W, PLAQUE_H, 360);
    clickable(spec);
  }
}

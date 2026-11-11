import { BOARD_CLICK, CLICK_COLOR } from "../consts";
import { Chit, ChitRenderSpec } from "@pretty-chitty/core";
import { RESOURCE_NAME, ResourceKind } from "../consts";
import { SQUARE_INNER, TOKEN_THICK } from "../sizes";
import { resourceArt } from "../art";
import { LIFT, cardboardImage, clickable, galleryFit } from "../render";

/** A shaman's resource tile (C7): in its pile in the supply, or on a map square. */
export class ResourceTile extends Chit {
  kind: ResourceKind = "clay";

  override render(spec: ChitRenderSpec): void {
    spec.object = cardboardImage(SQUARE_INNER, SQUARE_INNER, TOKEN_THICK, resourceArt[this.kind]);
    spec.zLiftRatio = LIFT.piece;
    if (this.parentOutlet === "tiles") {
      spec.splay.enabled = true;
      spec.splay.rows = 1;
      spec.splay.columns = 1;
    }
    spec.showDetailsOnLongPress = true;
    spec.summary = `**${RESOURCE_NAME[this.kind]}**\n\nA resource tile, placed by the shaman.`;
    galleryFit(spec, 1, 1, 220);
    clickable(spec, this.parentOutlet === "tiles" ? CLICK_COLOR : BOARD_CLICK);
  }
}

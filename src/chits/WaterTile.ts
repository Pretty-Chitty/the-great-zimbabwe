import { BOARD_CLICK } from "../consts";
import { Chit, ChitRenderSpec } from "@pretty-chitty/core";
import { TILE_THICK, TOKEN_THICK } from "../sizes";
import { rainWaterArt } from "../art";
import { LIFT, cardboardImage, clickable, galleryFit } from "../render";

/** A rain ceremony water tile (K5): two squares of water. */
export class WaterTile extends Chit {
  x = 0;
  y = 0;
  rotation = 0;
  ox = 0;
  oy = 0;

  override render(spec: ChitRenderSpec): void {
    spec.object = cardboardImage(0.98, 1.98, TOKEN_THICK, rainWaterArt);
    spec.zLiftRatio = LIFT.piece;
    spec.rotateZ = (this.rotation * Math.PI) / 2;
    if (this.parentOutlet === "tiles") {
      spec.splay.enabled = true;
      spec.splay.rows = 1;
      spec.splay.columns = 1;
    } else if (this.parentOutlet === "waterTiles") {
      spec.offsetX = this.ox;
      spec.offsetY = this.oy;
      spec.offsetZ = TILE_THICK + 0.004;
    }
    // on the staging mat or a drop target, the holder is the position
    spec.showDetailsOnLongPress = true;
    spec.summary = "**Water tile**\n\nPlaced by the rain ceremony. It joins any water it touches.";
    galleryFit(spec, 1, 2, 300);
    clickable(spec, BOARD_CLICK);
  }
}

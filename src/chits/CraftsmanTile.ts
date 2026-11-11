import { Chit, ChildOutlet, ChitRenderSpec } from "@pretty-chitty/core";
import { BOARD_CLICK, CRAFTSMAN, CraftsmanKind, RESOURCE_NAME } from "../consts";
import { SHIELD, TILE_THICK, TOKEN_THICK } from "../sizes";
import { craftsmanArt } from "../art";
import { LIFT, cardboardImage, clickable, galleryFit } from "../render";
import { aOrAn } from "../util";
import type { Shield } from "./Shield";

/** A craftsman tile (C17–C19): stacked beside its technology card in the supply, or on the map. On the map it
 *  covers `w x h` squares from (x, y), turned a quarter when `rotation` is 1. */
export class CraftsmanTile extends Chit {
  kind: CraftsmanKind = "potter";
  x = 0;
  y = 0;
  rotation = 0;
  /** The turn it was placed (Root.turnSerial). */
  placedOn = -1;
  ox = 0;
  oy = 0;

  @ChildOutlet public shield?: Shield;

  /** Squares covered once turned. */
  footprint(): { w: number; h: number } {
    const d = CRAFTSMAN[this.kind];
    return this.rotation % 2 ? { w: d.h, h: d.w } : { w: d.w, h: d.h };
  }

  override render(spec: ChitRenderSpec): void {
    const d = CRAFTSMAN[this.kind];
    spec.object = cardboardImage(d.w - 0.06, d.h - 0.06, TOKEN_THICK, craftsmanArt[this.kind]);
    spec.zLiftRatio = LIFT.piece;
    spec.childrenOffsetZ = 0;
    // turned as it will be placed, in the supply too, so the player sees the orientation they are placing
    spec.rotateZ = (this.rotation * Math.PI) / 2;
    if (this.parentOutlet === "tiles") {
      spec.splay.enabled = true;
      spec.splay.rows = 1;
      spec.splay.columns = 1;
    } else if (this.parentOutlet === "craftsmen") {
      spec.offsetX = this.ox;
      spec.offsetY = this.oy;
      spec.offsetZ = TILE_THICK + 0.004; // on top of the map tile, not inside it
    }
    // on the staging mat or a drop target, the holder is the position
    // in the tile's near corner, its edge a little in from the tile's
    spec.setOutletPosition("shield", d.w / 2 - SHIELD * 0.62, -d.h / 2 + SHIELD * 0.7, 0);
    const input = d.input ? ` and ${aOrAn(CRAFTSMAN[d.input].good)} from ${aOrAn(CRAFTSMAN[d.input].name.toLowerCase())}` : "";
    spec.showDetailsOnLongPress = true;
    spec.summary = `**${d.name}**\n\nMakes ${d.good} from ${RESOURCE_NAME[d.resource]}${input}.`;
    galleryFit(spec, d.w, d.h, 300);
    clickable(spec, this.parentOutlet === "tiles" ? undefined : BOARD_CLICK);
  }
}

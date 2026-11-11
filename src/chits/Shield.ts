import { Chit, ChitRenderSpec } from "@pretty-chitty/core";
import { PlayerColour, WOOD } from "../consts";
import { SHIELD, SHIELD_DEPTH } from "../sizes";
import { shieldOutline } from "../geometry/shapes";
import { LIFT, extruded, outlineFor } from "../render";

/** An ownership marker on a craftsman (C14), in its owner's colour. */
export class Shield extends Chit {
  colour: PlayerColour = "red";

  override render(spec: ChitRenderSpec): void {
    spec.object = extruded(shieldOutline.points, SHIELD, SHIELD_DEPTH, WOOD[this.colour]);
    spec.zLiftRatio = LIFT.piece;
    if (this.colour === "white" || this.colour === "black") spec.highlight.color = outlineFor(WOOD[this.colour]);
  }
}

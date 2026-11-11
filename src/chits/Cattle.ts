import { Chit, ChitRenderSpec } from "@pretty-chitty/core";
import { CATTLE_SILVER } from "../consts";
import { CATTLE, CATTLE_DEPTH } from "../sizes";
import { cattleOutline } from "../geometry/shapes";
import { LIFT, extruded, outlineFor } from "../render";

/** One head of cattle (C15). Denominations are only change, so every chit is worth one; a player's stock is in their
 *  player bar, and payments pile on the plaque or card they were paid to. */
export class Cattle extends Chit {
  override render(spec: ChitRenderSpec): void {
    spec.object = extruded(cattleOutline.points, CATTLE, CATTLE_DEPTH, CATTLE_SILVER);
    spec.zLiftRatio = LIFT.piece;
    // a small herd, three abreast and a little overlapped, so a full pile stays on a portrait card or a queue plaque
    spec.splay.enabled = true;
    spec.splay.rows = 4;
    spec.splay.columns = 3;
    spec.splay.spacingMultiplier = 0.8;
    spec.worthSlidingToPanelToShowChange = false;
    // silver cattle on the white paint of a plaque (Kilwa's mask, Zulu's shield, Mapungubwe's ground) would vanish
    spec.highlight.color = outlineFor(CATTLE_SILVER);
  }
}

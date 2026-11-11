import { Chit, ChildOutlet, ChitRenderSpec } from "@pretty-chitty/core";
import { TILE_THICK } from "../sizes";
import { clickPlane } from "../render";
import { UsedSupply } from "./UsedSupply";

export const STAGE_SIZE = 2.6;

/** Where a new piece waits beside the map before it is dragged into place: an invisible mat, always the same size, so
 *  the map's framing doesn't jump when a piece arrives (and the tutorial can ring it). The piece sits on the table. */
export class MapStage extends Chit {
  ox = 0;
  oy = 0;

  @ChildOutlet public piece?: Chit;
  /** The used markers' supply sits under the mat, so a marker comes off it onto its resource. */
  @ChildOutlet public used = new UsedSupply();

  override render(spec: ChitRenderSpec): void {
    spec.object = clickPlane(STAGE_SIZE, STAGE_SIZE);
    spec.offsetX = this.ox;
    spec.offsetY = this.oy;
    spec.offsetZ = TILE_THICK * 0.5;
    spec.childrenOffsetZ = 0;
    spec.worthSlidingToPanelToShowChange = false;
  }
}

import { Chit, ChitRenderSpec } from "@pretty-chitty/core";
import { USED_WOOD } from "../consts";
import { USED, USED_DEPTH } from "../sizes";
import { usedOutline } from "../geometry/shapes";
import { LIFT, extruded } from "../render";

/** A wooden cross on a used resource (C13). A second one (Atete) sits in the opposite corner. */
export class UsedMarker extends Chit {
  override render(spec: ChitRenderSpec): void {
    spec.object = extruded(usedOutline.points, USED, USED_DEPTH, USED_WOOD);
    // centred on the resource; Atete's second marker rests on the first, turned an eighth
    const second = this.parentOutletIndex === 1;
    spec.offsetZ = second ? USED_DEPTH : 0;
    spec.rotateZ = second ? Math.PI / 4 : 0;
    spec.zLiftRatio = LIFT.piece;
  }
}

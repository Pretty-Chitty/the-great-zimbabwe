import { Chit, ChitRenderSpec } from "@pretty-chitty/core";
import { Mesh, MeshPhongMaterial } from "three";
import { TILE_THICK } from "../sizes";
import { clickable, roundedPlane } from "../render";
import { BOARD_CLICK } from "../consts";

/** A place a tile can be dropped: invisible, exactly the tile's footprint (`w x h` squares from x, y), so the outline
 *  the engine draws on live targets shows the piece's own size. Pooled on the board, never recreated. */
export class MapDropTarget extends Chit {
  x = 0;
  y = 0;
  w = 1;
  h = 2;
  ox = 0;
  oy = 0;

  override functionallyIdentical(): boolean {
    return false;
  }

  override render(spec: ChitRenderSpec): void {
    spec.object = new Mesh(roundedPlane(this.w - 0.14, this.h - 0.14, 0.12), new MeshPhongMaterial({ transparent: true, opacity: 0 }));
    spec.offsetSpeed = 0;
    spec.offsetX = this.ox;
    spec.offsetY = this.oy;
    spec.offsetZ = TILE_THICK + 0.01;
    spec.childrenOffsetZ = 0;
    spec.worthSlidingToPanelToShowChange = false;
    clickable(spec, BOARD_CLICK);
  }
}

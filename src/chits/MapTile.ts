import { Chit, ChitRenderSpec } from "@pretty-chitty/core";
import { TILE_SIZE } from "../consts";
import { TILE_THICK } from "../sizes";
import { gridArt } from "../art";
import { cardboardImage } from "../render";

/** A map tile's blank 6x6 grid, as cardboard (C1). What is printed on its squares (water, resources, starting
 *  areas) comes from the tile's data and is drawn by Terrain chits on top. */
export class MapTile extends Chit {
  tileId = 0;
  /** Position in the map pattern (T1), in tiles. */
  gx = 0;
  gy = 0;
  /** Quarter turns (S2). The tile's data is turned with it at setup. */
  rotation = 0;
  background = 0;
  /** World centre, set by the board. */
  ox = 0;
  oy = 0;

  override render(spec: ChitRenderSpec): void {
    spec.object = cardboardImage(TILE_SIZE, TILE_SIZE, TILE_THICK, gridArt[this.background]);
    spec.offsetX = this.ox;
    spec.offsetY = this.oy;
    spec.rotateZ = (this.rotation * Math.PI) / 2;
    spec.childrenOffsetZ = 0;
    spec.worthSlidingToPanelToShowChange = false;
  }
}

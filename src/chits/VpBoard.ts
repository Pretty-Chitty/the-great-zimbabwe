import { Chit, ChitRenderSpec, Ordered, OrderedOutlet } from "@pretty-chitty/core";
import { TILE_THICK, VPBOARD_H, VPBOARD_W } from "../sizes";
import { vpBoardArt } from "../art";
import { cardboardImage, galleryFit } from "../render";
import type { Cube } from "./Cube";
import type { VrMarker } from "./VrMarker";

/** The VP / order-of-play board (C29, C30): VP cubes, VR markers and order cubes stand on it. */
export class VpBoard extends Chit {
  oy = 0;

  @Ordered public vpCubes = new OrderedOutlet<Cube>();
  @Ordered public vrMarkers = new OrderedOutlet<VrMarker>();
  @Ordered public orderCubes = new OrderedOutlet<Cube>();

  override render(spec: ChitRenderSpec): void {
    spec.object = cardboardImage(VPBOARD_W, VPBOARD_H, TILE_THICK, vpBoardArt);
    spec.offsetY = this.oy;
    spec.childrenOffsetZ = 0;
    spec.showDetailsOnLongPress = true;
    spec.summary =
      "**Victory points and order of play**\n\nCubes show each player's VP; discs show the VP each needs to win (their VR). A monument of level 1–5 is worth 1, 3, 7, 13 or 21 VP.";
    galleryFit(spec, VPBOARD_W, VPBOARD_H, 600);
    spec.worthSlidingToPanelToShowChange = false;
  }
}

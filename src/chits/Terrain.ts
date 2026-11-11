import { Chit, ChitRenderSpec } from "@pretty-chitty/core";
import { RESOURCE_NAME, ResourceKind } from "../consts";
import { SQUARE_INNER, SQUARE_RADIUS, TILE_THICK } from "../sizes";
import { resourceArt, startArt, waterArt } from "../art";
import { flatPlane, galleryFit, printPlane, roundedPlane } from "../render";

export type TerrainKind = "water" | "start" | ResourceKind;

/** Something printed on a map square: water (one of several textures, chosen at setup), a starting area, or a
 *  resource. Water fills the whole cell, so orthogonally joined water reads as one area (C4); starting areas and
 *  resources are printed squares. */
export class Terrain extends Chit {
  kind: TerrainKind = "water";
  variant = 0;
  ox = 0;
  oy = 0;

  override render(spec: ChitRenderSpec): void {
    if (this.kind === "water") {
      spec.object = printPlane(flatPlane(1.002, 1.002), waterArt[this.variant]);
    } else {
      const geo = roundedPlane(SQUARE_INNER, SQUARE_INNER, SQUARE_RADIUS);
      spec.object = printPlane(geo, this.kind === "start" ? startArt : resourceArt[this.kind]);
      spec.showDetailsOnLongPress = true;
      spec.summary =
        this.kind === "start"
          ? "**Starting area**\n\nEach player's first monument is built on one. Nothing else can be built here."
          : `**${RESOURCE_NAME[this.kind][0].toUpperCase()}${RESOURCE_NAME[this.kind].slice(1)}**\n\nA resource printed on the map. Craftsmen in range use it to make ritual goods.`;
      galleryFit(spec, 1, 1, 220);
    }
    spec.offsetX = this.ox;
    spec.offsetY = this.oy;
    spec.offsetZ = TILE_THICK + 0.002;
    spec.worthSlidingToPanelToShowChange = false;
  }
}

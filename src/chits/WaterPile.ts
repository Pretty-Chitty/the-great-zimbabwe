import { Chit, ChitRenderSpec, Ordered, OrderedOutlet } from "@pretty-chitty/core";
import type { WaterTile } from "./WaterTile";

/** The rain ceremony's 8 water tiles (K5), in the supply. */
export class WaterPile extends Chit {
  ox = 0;
  oy = 0;

  @Ordered public tiles = new OrderedOutlet<WaterTile>();

  override render(spec: ChitRenderSpec): void {
    spec.offsetX = this.ox;
    spec.offsetY = this.oy;
    spec.childrenOffsetZ = 0;
    spec.addCounterToOrderedOutlet(this.tiles, { fontSize: 0.3, fill: "#ffffff", stroke: "#000000" }, 1, 100, "bottom", 0.05);
    spec.worthSlidingToPanelToShowChange = false;
  }
}

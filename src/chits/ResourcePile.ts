import { Chit, ChitRenderSpec, Ordered, OrderedOutlet } from "@pretty-chitty/core";
import { RESOURCE_NAME, ResourceKind } from "../consts";
import type { ResourceTile } from "./ResourceTile";

/** The shaman's tiles of one resource, in the supply (C7: limited). */
export class ResourcePile extends Chit {
  kind: ResourceKind = "clay";
  ox = 0;
  oy = 0;

  @Ordered public tiles = new OrderedOutlet<ResourceTile>();

  override render(spec: ChitRenderSpec): void {
    spec.offsetX = this.ox;
    spec.offsetY = this.oy;
    spec.childrenOffsetZ = 0;
    spec.addCounterToOrderedOutlet(this.tiles, { fontSize: 0.3, fill: "#ffffff", stroke: "#000000" }, 1, 100, "bottom", 0.05);
    spec.summary = `${RESOURCE_NAME[this.kind]} tiles left`;
    spec.worthSlidingToPanelToShowChange = false;
  }
}

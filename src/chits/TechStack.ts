import { Chit, ChitRenderSpec, Ordered, OrderedOutlet } from "@pretty-chitty/core";
import { CRAFTSMAN, CraftsmanKind } from "../consts";
import { CARD_GAP, CARD_LONG } from "../sizes";
import type { TechCard } from "./TechCard";
import type { CraftsmanTile } from "./CraftsmanTile";

/** One technology in the supply: its two cards, cheaper on top (S3), and its craftsman tiles beside them. */
export class TechStack extends Chit {
  kind: CraftsmanKind = "potter";
  ox = 0;
  oy = 0;

  @Ordered public cards = new OrderedOutlet<TechCard>();
  @Ordered public tiles = new OrderedOutlet<CraftsmanTile>();

  override render(spec: ChitRenderSpec): void {
    spec.offsetX = this.ox;
    spec.offsetY = this.oy;
    spec.childrenOffsetZ = 0;
    spec.setOutletPosition("tiles", CARD_LONG / 2 + CARD_GAP + CRAFTSMAN[this.kind].w / 2, 0, 0);
    spec.addCounterToOrderedOutlet(this.tiles, { fontSize: 0.34, fill: "#ffffff", stroke: "#000000" }, 1, 100, "bottom", 0.05);
    spec.worthSlidingToPanelToShowChange = false;
  }
}

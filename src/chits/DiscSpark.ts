import { COVER } from "../consts";
import { BagSparkChit } from "@pretty-chitty/core";
import type { Disc } from "./Disc";
import { SparkIcon } from "../canvas/SparkIcon";

/** A player's monument discs not yet built (Q2: 21), shown in the player bar: the discs themselves live here. */
export class DiscSpark extends BagSparkChit<Disc> {
  /** The wood colour of the discs, for the icon. */
  wood = "#888888";

  override get color() {
    return COVER.rose;
  }
  override get icon() {
    return new SparkIcon().set((i) => ((i.kind = "disc"), (i.colour = this.wood))).get();
  }
  override get headerIcon() {
    return this.icon;
  }
  override get endGameLabel() {
    return "Discs";
  }
}

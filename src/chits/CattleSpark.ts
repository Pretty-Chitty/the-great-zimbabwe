import { COVER } from "../consts";
import { BagSparkChit } from "@pretty-chitty/core";
import type { Cattle } from "./Cattle";
import { SparkIcon } from "../canvas/SparkIcon";

/** A player's stock of cattle, shown in the player bar: the cattle chits themselves live here. */
export class CattleSpark extends BagSparkChit<Cattle> {
  override get color() {
    return COVER.rose;
  }
  override get icon() {
    return new SparkIcon().set((i) => (i.kind = "cattle")).get();
  }
  override get headerIcon() {
    return this.icon;
  }
}

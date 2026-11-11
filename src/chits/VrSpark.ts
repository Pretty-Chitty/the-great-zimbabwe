import { COVER } from "../consts";
import { SparkChit } from "@pretty-chitty/core";
import { SparkIcon } from "../canvas/SparkIcon";

/** The player's victory requirement. */
export class VrSpark extends SparkChit {
  override get color() {
    return COVER.rose;
  }
  override get icon() {
    return new SparkIcon().set((i) => (i.kind = "vr")).get();
  }
  override get headerIcon() {
    return this.icon;
  }
  override get endGameLabel() {
    return "VR";
  }
}

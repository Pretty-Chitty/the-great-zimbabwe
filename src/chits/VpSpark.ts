import { SparkChit } from "@pretty-chitty/core";

/** The player's victory points (the match score). */
export class VpSpark extends SparkChit {
  override get endGameLabel() {
    return "VP";
  }
}

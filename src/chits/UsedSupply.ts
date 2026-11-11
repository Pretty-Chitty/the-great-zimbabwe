import { GameBagChit } from "@pretty-chitty/core";
import { UsedMarker } from "./UsedMarker";

/** The used markers (Q3: unlimited), under the staging mat: a marker comes off the mat onto its resource. */
export class UsedSupply extends GameBagChit<UsedMarker> {
  chitGenerator(): UsedMarker {
    return new UsedMarker();
  }
}

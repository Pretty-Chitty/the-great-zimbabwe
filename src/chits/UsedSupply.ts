import { GameBagChit } from "@pretty-chitty/core";
import { UsedMarker } from "./UsedMarker";

/** The used markers (Q3: unlimited). Never on the table, like the cattle stock: a marker comes in from off the table
 *  onto its resource, and goes back off it when the round ends (discarded with its fallback kept). */
export class UsedSupply extends GameBagChit<UsedMarker> {
  chitGenerator(): UsedMarker {
    return new UsedMarker();
  }
}

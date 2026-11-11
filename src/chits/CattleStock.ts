import { GameBagChit } from "@pretty-chitty/core";
import { Cattle } from "./Cattle";

/** The common stock (S6, Q3: unlimited). Never on the table; cattle appear from it where they are paid out. */
export class CattleStock extends GameBagChit<Cattle> {
  chitGenerator(): Cattle {
    return new Cattle();
  }
}

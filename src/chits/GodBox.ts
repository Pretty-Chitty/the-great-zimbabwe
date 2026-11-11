import { Chit } from "@pretty-chitty/core";

/** The box: the four gods removed at setup (S5). Never on the table. */
export class GodBox extends Chit {
  override shouldRenderChild(): boolean {
    return false;
  }
}

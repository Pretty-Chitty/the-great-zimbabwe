import { Chit, ChitRenderSpec } from "@pretty-chitty/core";
import { Mesh } from "three";
import { ACTION_TEXT, ActionFace, MainAction } from "../canvas/ActionFace";
import { clickable, flatPlane } from "../render";

/** A main action (P2.2c): an icon tile, captioned with its name in the inline gallery and explained in full in the
 *  full gallery (as Eclipse's actions). Gallery-only: it lives under the root, outside every panel. */
export class ActionCard extends Chit {
  action: MainAction = "build";

  override render(spec: ChitRenderSpec): void {
    spec.object = new Mesh(flatPlane(1, 1), new ActionFace().set((f) => (f.action = this.action)).material);
    const { name, text } = ACTION_TEXT[this.action];
    spec.shortSummary = name;
    spec.summary = `**${name}**\n\n${text}`;
    spec.showDetailsOnLongPress = true;
    spec.galleryPreferredWidth = 130;
    spec.galleryPreferredHeight = 130;
    clickable(spec);
  }
}

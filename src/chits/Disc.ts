import { BOARD_CLICK } from "../consts";
import { Chit, ChitRenderSpec } from "@pretty-chitty/core";
import { CylinderGeometry, Mesh } from "three";
import { PlayerColour, WOOD } from "../consts";
import { DISC_D, DISC_H } from "../sizes";
import { LIFT, clickable, colourMaterial, outlineFor } from "../render";

// built on first render: the node bundle has no three.js geometry at load
let geometry: CylinderGeometry | undefined;
const discGeometry = () => (geometry ??= new CylinderGeometry(DISC_D / 2, DISC_D / 2, DISC_H, 40).rotateX(Math.PI / 2));

/** A wooden disc: one level of a monument (C10), or one in its owner's supply (Q2: 21 of them). */
export class Disc extends Chit {
  colour: PlayerColour = "red";

  override render(spec: ChitRenderSpec): void {
    const mesh = new Mesh(discGeometry(), colourMaterial(WOOD[this.colour], 30));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    spec.object = mesh;
    spec.zLiftRatio = LIFT.piece;
    // a monument: the discs stack (the supply is a spark and draws nothing; the staging mat holds one)
    if (this.parentOutlet === "monument") {
      spec.splay.enabled = true;
      spec.splay.rows = 1;
      spec.splay.columns = 1;
    }
    // a white disc on a cream square, and a black one on a dark starting area, would vanish without an edge
    if (this.colour === "white" || this.colour === "black") spec.highlight.color = outlineFor(WOOD[this.colour]);
    clickable(spec, BOARD_CLICK);
  }
}

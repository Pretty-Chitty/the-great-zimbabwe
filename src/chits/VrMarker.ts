import { Chit, ChitRenderSpec } from "@pretty-chitty/core";
import { CylinderGeometry, Mesh } from "three";
import { PlayerColour, WOOD } from "../consts";
import { DISC_D, DISC_H } from "../sizes";
import { LIFT, colourMaterial, outlineFor } from "../render";

// built on first render: the node bundle has no three.js geometry at load
let geometry: CylinderGeometry | undefined;
const discGeometry = () => (geometry ??= new CylinderGeometry(DISC_D / 2, DISC_D / 2, DISC_H, 40).rotateX(Math.PI / 2));

/** A player's VR marker: a disc on the VP track at their victory requirement, stacked with any others there in the
 *  order they arrived (C28). */
export class VrMarker extends Chit {
  colour: PlayerColour = "red";
  ox = 0;
  oy = 0;
  oz = 0;

  override render(spec: ChitRenderSpec): void {
    const mesh = new Mesh(discGeometry(), colourMaterial(WOOD[this.colour], 30));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    spec.object = mesh;
    spec.offsetX = this.ox;
    spec.offsetY = this.oy;
    spec.offsetZ = this.oz;
    spec.zLiftRatio = LIFT.marker;
    // like the cubes, the discs cross white, grey, yellow and black print: every one keeps its edge
    spec.highlight.color = outlineFor(WOOD[this.colour]);
  }
}

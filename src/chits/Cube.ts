import { Chit, ChitRenderSpec } from "@pretty-chitty/core";
import { BoxGeometry, Mesh } from "three";
import { PlayerColour, WOOD } from "../consts";
import { CUBE } from "../sizes";
import { LIFT, colourMaterial, outlineFor } from "../render";

// built on first render: the node bundle has no three.js geometry at load
let geometry: BoxGeometry | undefined;
const cubeGeometry = () => (geometry ??= new BoxGeometry(CUBE, CUBE, CUBE));

/** A wooden cube: a player's VP marker or order-of-play marker (C29, C30). Its place on the board is set by the
 *  court whenever VP or the order changes. */
export class Cube extends Chit {
  colour: PlayerColour = "red";
  ox = 0;
  oy = 0;
  oz = 0;

  override render(spec: ChitRenderSpec): void {
    const mesh = new Mesh(cubeGeometry(), colourMaterial(WOOD[this.colour], 30));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    spec.object = mesh;
    spec.offsetX = this.ox;
    spec.offsetY = this.oy;
    spec.offsetZ = this.oz;
    spec.zLiftRatio = LIFT.marker;
    // the board is printed white, grey, yellow and near-black, and the cubes cross all of it: every cube keeps its
    // edge (a yellow cube vanished on the yellow scoring row and the grey order spaces)
    spec.highlight.color = outlineFor(WOOD[this.colour]);
  }
}

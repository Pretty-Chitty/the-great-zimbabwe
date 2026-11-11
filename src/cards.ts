import { CardMesh, ChitRenderSpec } from "@pretty-chitty/core";
import { Material, MeshPhongMaterial } from "three";
import { CARD_LONG, CARD_SHORT } from "./sizes";
import { colourMaterial, galleryFit, LIFT } from "./render";

const BACK = "#2a1a10";

/** Each card's own copy of its face material, by chit id: the canvas caches one material per face design, and a
 *  material shared between meshes receives no shadows (see `imageMaterial`). Made again when the face's material or
 *  texture is rebuilt, so the copy never holds a disposed texture. */
const faces = new Map<string, { source: Material; own: Material }>();
function ownFace(id: string, source: Material): Material {
  const had = faces.get(id);
  if (had && had.source === source && (had.own as MeshPhongMaterial).map === (source as MeshPhongMaterial).map) return had.own;
  const own = source.clone();
  faces.set(id, { source, own });
  return own;
}

/** A card: zero depth, the drawn face on top, a dark back. */
export function cardObject(spec: ChitRenderSpec, card: { id?: string }, face: Material, landscape: boolean) {
  const [w, h] = landscape ? [CARD_LONG, CARD_SHORT] : [CARD_SHORT, CARD_LONG];
  const own = card.id ? ownFace(card.id, face) : face;
  spec.object = new CardMesh(w, h, own, colourMaterial(BACK, 4), { castShadow: true, receiveShadow: true, zDifference: 0.02 });
  spec.zLiftRatio = LIFT.card;
  spec.rotationSpeed = 600;
  spec.showDetailsOnLongPress = true;
  galleryFit(spec, w, h, 460);
}

/** A row of cards on a player's panel, growing to the right from its outlet. */
export function cardRow(spec: ChitRenderSpec) {
  spec.splay.enabled = true;
  spec.splay.rows = 1;
  spec.splay.columns = 7;
  spec.splay.spacingMultiplier = 1.07;
  spec.splay.columnOrientation = "increasing";
}

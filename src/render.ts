import { ChitRenderSpec, ImageSpec, StaticImage } from "@pretty-chitty/core";
import {
  BoxGeometry,
  BufferGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Material,
  Mesh,
  MeshBasicMaterial,
  MeshPhongMaterial,
  PlaneGeometry,
  RepeatWrapping,
  Shape,
  ShapeGeometry,
} from "three";
import { CLICK_COLOR, TABLE_TINT } from "./consts";
import { TABLE_WASH_ALPHA, TableFace } from "./canvas/TableFace";

/** How high each kind of piece rises when it moves. */
export const LIFT = { card: 0.25, piece: 0.3, marker: 1.2 } as const;

const materials = new Map<string, Material>();
const cached = <T extends Material>(key: string, make: () => T): T => {
  let m = materials.get(key);
  if (!m) materials.set(key, (m = make()));
  return m as T;
};

export const hex = (n: number) => `#${n.toString(16).padStart(6, "0")}`;

/** Every mesh gets its own material (the texture is still shared): a material shared between meshes receives no
 *  shadows here, so cattle on a plaque or a disc on the map cast nothing until each surface had its own. */
export function imageMaterial(image: ImageSpec): Material {
  return new MeshPhongMaterial({ map: StaticImage.texture(image), shininess: 6 });
}

export function colourMaterial(colour: string | number, shininess = 18): Material {
  return new MeshPhongMaterial({ color: colour, shininess });
}

const geometries = new Map<string, BufferGeometry>();
const cachedGeometry = <T extends BufferGeometry>(key: string, make: () => T): T => {
  let g = geometries.get(key);
  if (!g) geometries.set(key, (g = make()));
  return g as T;
};

/** Cardboard: a thin slab with its art on top and its own border colour on the edges. */
export function cardboard(w: number, h: number, depth: number, top: Material, edge: string | number): Mesh {
  const side = colourMaterial(edge, 4);
  const mesh = new Mesh(cachedGeometry(`box:${w}:${h}:${depth}`, () => new BoxGeometry(w, h, depth)), [
    side,
    side,
    side,
    side,
    top,
    side,
  ]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function cardboardImage(w: number, h: number, depth: number, image: ImageSpec): Mesh {
  return cardboard(w, h, depth, imageMaterial(image), image.borderColor);
}

/** A rounded rectangle lying flat, its UVs spanning its bounds (for printed squares). */
export function roundedPlane(w: number, h: number, r: number): BufferGeometry {
  return cachedGeometry(`rplane:${w}:${h}:${r}`, () => {
    const s = new Shape();
    const x = -w / 2;
    const y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h);
    s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r);
    s.quadraticCurveTo(x, y, x + r, y);
    const g = new ShapeGeometry(s, 6);
    const pos = g.attributes.position;
    const uv = g.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) - x) / w, (pos.getY(i) - y) / h);
    return g;
  });
}

/** Print lying on a surface: a flat plane with an image, receiving shadows. */
export function printPlane(geometry: BufferGeometry, image: ImageSpec): Mesh {
  const mesh = new Mesh(geometry, imageMaterial(image));
  mesh.receiveShadow = true;
  return mesh;
}

export function flatPlane(w: number, h: number): BufferGeometry {
  return cachedGeometry(`plane:${w}:${h}`, () => new PlaneGeometry(w, h));
}

/** Solid wood: a traced outline (normalised, longer side 1) extruded to a depth, in one flat colour. */
export function extruded(points: [number, number][], size: number, depth: number, colour: string): Mesh {
  const g = cachedGeometry(`ext:${points.length}:${points[0]}:${size}:${depth}`, () => {
    const s = new Shape(points.map(([x, y]) => ({ x: x * size, y: y * size }) as any));
    const geo = new ExtrudeGeometry(s, { depth, bevelEnabled: false });
    geo.translate(0, 0, -depth / 2);
    return geo;
  });
  const mesh = new Mesh(g, colourMaterial(colour, 30));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** An invisible click target: draws nothing, writes no depth, still raycasts and outlines. */
export function clickPlane(w: number, h: number): Mesh {
  const m = cached(
    "click",
    () => new MeshBasicMaterial({ transparent: true, opacity: 0, colorWrite: false, depthWrite: false, side: DoubleSide }),
  );
  return new Mesh(flatPlane(w, h), m);
}

/** Every chit outlines in the one click colour when it can be clicked (BOARD_CLICK on the map). */
export function clickable(spec: ChitRenderSpec, colour: string = CLICK_COLOR) {
  spec.highlight.clickColor = colour;
}

/** Long-press and gallery size at the piece's own proportions. */
export function galleryFit(spec: ChitRenderSpec, w: number, h: number, long = 420) {
  const k = long / Math.max(w, h);
  spec.galleryPreferredWidth = Math.round(w * k);
  spec.galleryPreferredHeight = Math.round(h * k);
}

/** sRGB <-> linear for the table's tint: the wash is mixed in sRGB, as the canvas composited it when it was baked. */
const SRGB_GLSL = /* glsl */ `
uniform vec3 tableWash;
uniform float tableWashAlpha;
vec3 tableToSRGB(vec3 c) { return mix(pow(c, vec3(0.41666)) * 1.055 - vec3(0.055), c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308)))); }
vec3 tableToLinear(vec3 c) { return mix(pow(c * 0.9478672986 + vec3(0.0521327014), vec3(2.4)), c * 0.0773993808, vec3(lessThanEqual(c, vec3(0.04045)))); }
`;

/** The table's material: the one shared grain texture with `wash` laid over it at TABLE_WASH_ALPHA in the shader,
 *  exactly as TableFace used to bake it into a texture per tint. */
function tableMaterial(wash: string): Material {
  const texture = new TableFace().get().texture;
  // the wood tiles seamlessly; a mirrored repeat would print symmetric knots
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(5, 5);
  const n = parseInt(wash.slice(1), 16);
  const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => c / 255);
  const material = new MeshPhongMaterial({ map: texture, shininess: 0 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.tableWash = { value: rgb };
    shader.uniforms.tableWashAlpha = { value: TABLE_WASH_ALPHA };
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <map_pars_fragment>", "#include <map_pars_fragment>\n" + SRGB_GLSL)
      .replace(
        "#include <map_fragment>",
        /* glsl */ `
        vec4 tableTexel = texture2D(map, vMapUv);
        diffuseColor.rgb *= tableToLinear(mix(tableToSRGB(tableTexel.rgb), tableWash, tableWashAlpha));
        `,
      );
  };
  return material;
}

/** Every panel draws its own table: the felt (tinted on a player's panel), far larger than the panel, behind
 *  everything. */
export function setupTable(spec: ChitRenderSpec, wash: string = TABLE_TINT.shared) {
  const mesh = new Mesh(flatPlane(100, 100), cached(`table:${wash}`, () => tableMaterial(wash)));
  mesh.position.z = -0.02;
  mesh.receiveShadow = true;
  spec.ornaments.push(mesh);
}

/** The outline a piece gets against a near-same-coloured surface: its colour halfway to black, or a little lighter
 *  for a near-black one. "Near-black" is every channel low: by luminance a saturated red (#cd0105 scores 62) counted
 *  as dark and got a light outline that read as a selection. */
export function outlineFor(colour: string): string {
  const n = parseInt(colour.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const dark = Math.max(r, g, b) < 90;
  const f = (c: number) => Math.round(dark ? c + (255 - c) * 0.2 : c * 0.5);
  return hex((f(r) << 16) | (f(g) << 8) | f(b));
}

import { BOARD_CLICK } from "../consts";
import { Chit, ChildOutlet, ChitRenderSpec, Ordered, OrderedOutlet } from "@pretty-chitty/core";
import type { ResourceKind } from "../consts";
import { SQUARE_INNER, SQUARE_RADIUS, TILE_THICK } from "../sizes";
import { clickable } from "../render";
import { Mesh, MeshBasicMaterial, DoubleSide } from "three";
import { roundedPlane } from "../render";
import type { Disc } from "./Disc";
import type { ResourceTile } from "./ResourceTile";
import type { UsedMarker } from "./UsedMarker";

export type SquareTerrain = "land" | "water" | "start";

let invisibleMaterial: MeshBasicMaterial | undefined;
const invisible = () =>
  (invisibleMaterial ??= new MeshBasicMaterial({ transparent: true, opacity: 0, colorWrite: false, depthWrite: false, side: DoubleSide }));

/** One map square: the click target over its printed square, and what stands on it. Its terrain is copied from the
 *  tile data at setup and changes only when the rain ceremony floods it. */
export class Square extends Chit {
  x = 0;
  y = 0;
  terrain: SquareTerrain = "land";
  /** A resource printed on the map (shaman tiles are `resource` below). */
  printed: ResourceKind | "" = "";
  /** P2.39: the turn this monument was last raised (Root.turnSerial). */
  raisedOn = -1;
  ox = 0;
  oy = 0;

  /** C10: a monument is the stack of discs on its square. */
  @Ordered public monument = new OrderedOutlet<Disc>();
  @ChildOutlet public resource?: ResourceTile;
  @Ordered public used = new OrderedOutlet<UsedMarker>();

  /** The resource here, printed or placed. */
  resourceKind(): ResourceKind | undefined {
    return this.printed || this.resource?.kind || undefined;
  }

  override render(spec: ChitRenderSpec): void {
    spec.object = new Mesh(roundedPlane(SQUARE_INNER, SQUARE_INNER, SQUARE_RADIUS), invisible());
    spec.offsetX = this.ox;
    spec.offsetY = this.oy;
    spec.offsetZ = TILE_THICK + 0.006;
    spec.childrenOffsetZ = 0;
    spec.worthSlidingToPanelToShowChange = false;
    clickable(spec, BOARD_CLICK);
  }
}

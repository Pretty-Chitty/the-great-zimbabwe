import { COVER } from "../consts";
import { Chit, ChildOutlet, ChitRenderSpec, CameraSpec, Ordered, OrderedOutlet, PanelTab } from "@pretty-chitty/core";
import { CUBE, DISC_H, PLAQUE_H, PLAQUE_W, QUEUE_SCALE, VPBOARD_H, vpBoardPoint } from "../sizes";
import { orderSpaceCentres, vpSpaceCentres } from "../geometry/vpBoard";
import { tabArt } from "../art";
import { setupTable } from "../render";
import type { VpBoard } from "./VpBoard";
import type { Plaque } from "./Plaque";
import type { Player } from "./Player";

const BOARD_Y = VPBOARD_H / 2 + 0.25;
const QUEUE_PITCH_X = PLAQUE_W * QUEUE_SCALE + 0.2;

/** The Kings panel: the VP / order board, and the plaque queue under it in one row, first on the left. */
export class Court extends Chit {
  @ChildOutlet public board?: VpBoard;
  @Ordered public queue = new OrderedOutlet<Plaque>();

  public get panelTab(): PanelTab {
    return { icon: tabArt.kings, color: COVER.rose };
  }

  /** P1.2, P1.3: plaques take their places in queue order. */
  arrangeQueue(order: Plaque[]) {
    order.forEach((p, i) => {
      p.slot = i;
      p.ox = (i - (order.length - 1) / 2) * QUEUE_PITCH_X;
      p.oy = -(PLAQUE_H * QUEUE_SCALE) / 2 - 0.25;
    });
  }

  /** Put every marker on its space: VR discs stacked in arrival order (C28), VP cubes on top of any discs sharing
   *  their space, side by side, order cubes on 1–5 or waiting above the row. */
  sync(players: Player[]) {
    const board = this.board!;
    const discsAt = new Map<number, number>();
    const byVr = [...players].sort((a, b) => a.vr() - b.vr() || a.vrArrival - b.vrArrival);
    for (const p of byVr) {
      const marker = board.vrMarkers.find((m) => m.colour === p.colourKey)!;
      const vr = p.vr();
      const n = discsAt.get(vr) ?? 0;
      discsAt.set(vr, n + 1);
      const { x, y } = vpBoardPoint(vpSpaceCentres[vr - 1]);
      Object.assign(marker, { ox: x, oy: y, oz: n * DISC_H });
    }
    const cubesAt = new Map<number, number>();
    for (const p of players) {
      const cube = board.vpCubes.find((c) => c.colour === p.colourKey)!;
      const space = Math.min(40, Math.max(1, p.vp()));
      const k = cubesAt.get(space) ?? 0;
      cubesAt.set(space, k + 1);
      const { x, y } = vpBoardPoint(vpSpaceCentres[space - 1]);
      const d = CUBE * 0.62;
      Object.assign(cube, {
        ox: x + (k % 2 ? d : -d),
        oy: y + (k % 4 < 2 ? d : -d),
        oz: (discsAt.get(space) ?? 0) * DISC_H + Math.floor(k / 4) * CUBE,
      });
    }
    let waiting = 0;
    for (const p of players) {
      const cube = board.orderCubes.find((c) => c.colour === p.colourKey)!;
      const slot = p.orderSlot;
      const centre = vpBoardPoint(orderSpaceCentres[slot > 0 ? slot - 1 : 0]);
      if (slot > 0) Object.assign(cube, { ox: centre.x, oy: centre.y, oz: 0 });
      else Object.assign(cube, { ox: centre.x + waiting++ * (CUBE + 0.12), oy: centre.y + 0.62, oz: 0 });
    }
  }

  override render(spec: ChitRenderSpec): void {
    setupTable(spec);
    spec.camera = new CameraSpec();
    spec.camera.paddingTop = 6;
    spec.camera.paddingBottom = 6;
    spec.camera.paddingLeft = 6;
    spec.camera.paddingRight = 6;
    spec.camera.maxZoom = 3;
    spec.childrenOffsetZ = 0;
    spec.setOutletPosition("board", 0, BOARD_Y, 0);
    spec.worthSlidingToPanelToShowChange = false;
  }
}

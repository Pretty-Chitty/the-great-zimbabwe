import { COVER } from "../consts";
import { Chit, ChitRenderSpec, CameraSpec, Ordered, OrderedOutlet, PanelTab } from "@pretty-chitty/core";
import { tabArt } from "../art";
import { setupTable } from "../render";
import type { GodCard } from "./GodCard";
import type { SpecialistCard } from "./SpecialistCard";

/** The gods in play and the specialists still available (S4, S5). Each card keeps its own slot, so a taken card
 *  leaves a gap rather than shifting the rest. */
export class Display extends Chit {
  @Ordered public gods = new OrderedOutlet<GodCard>();
  @Ordered public available = new OrderedOutlet<SpecialistCard>();

  public get panelTab(): PanelTab {
    return { icon: tabArt.gods, color: COVER.rose };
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
    spec.worthSlidingToPanelToShowChange = false;
  }
}

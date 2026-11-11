import { DynamicGameButton, GameButton, ToggleGalleryButton } from "@pretty-chitty/core";
import {
  AddCircleOutline,
  AutoAwesome,
  Construction,
  Landscape,
  Groups,
  Check,
  DoneAll,
  Gavel,
  NotInterested,
  Payments,
  RemoveCircleOutline,
  RotateRight,
  Sell,
  SkipNext,
  ViewModule,
} from "@mui/icons-material";

export { ToggleGalleryButton } from "@pretty-chitty/core";

/** P1.8: drop out of the generosity of kings. */
export class PassButton extends GameButton {
  override label = "Pass";
  override icon = NotInterested;
}

/** Change the gift being set up by +n or -n. */
export class StepButton extends DynamicGameButton<number> {
  override icon = AddCircleOutline;
  process(n: number) {
    this.label = n > 0 ? `+${n}` : `${n}`;
    this.icon = n > 0 ? AddCircleOutline : RemoveCircleOutline;
  }
}

/** P1.4: give the gift set up (the commit). */
export class GiveButton extends DynamicGameButton<number> {
  override icon = Gavel;
  process(n: number) {
    this.label = `Give ${n}`;
  }
}

/** SP.HERD: place 2, 4 or 6 on the herd. */
export class HerdButton extends DynamicGameButton<number> {
  override icon = Payments;
  process(n: number) {
    this.label = `Pay ${n}`;
  }
}

/** Finish a step (a placement, the prices, the raises). */
export class DoneButton extends GameButton {
  override label = "Done";
  override icon = Check;
}

/** P2.3: end the turn. */
export class EndTurnButton extends GameButton {
  override label = "End turn";
  override icon = DoneAll;
}

/** Leave Obatala's second monument unbuilt. */
export class SkipButton extends GameButton {
  override label = "Skip";
  override icon = SkipNext;
}

/** Turn a craftsman or water tile a quarter. */
export class RotateButton extends GameButton {
  override label = "Rotate";
  override icon = RotateRight;
}

/** The gods in play, as a gallery (opened on request). */
export class GodsButton extends ToggleGalleryButton {
  override label = "Gods";
  override icon = AutoAwesome;
  override autoShow = false;
  override toggleSmallSize = 170;
}

/** The specialists still available, as a gallery (opened on request). */
export class SpecialistsButton extends ToggleGalleryButton {
  override label = "Specialists";
  override icon = Groups;
  override autoShow = false;
  override toggleSmallSize = 170;
}

/** The price markers 1, 2 and 3, as a gallery. */
export class PricesButton extends ToggleGalleryButton {
  override label = "Prices";
  override icon = Sell;
  override toggleSmallSize = 120;
}

/** The three main actions, as a gallery. */
export class ActionsButton extends ToggleGalleryButton {
  override label = "Actions";
  override icon = ViewModule;
  override toggleSmallSize = 150;
}

/** The craftsmen that can be placed now, as a gallery. */
export class CraftsmenButton extends ToggleGalleryButton {
  override label = "Craftsmen";
  override icon = Construction;
  override toggleSmallSize = 150;
}

/** The shaman's resource tiles, one of each kind left, as a gallery. */
export class ResourcesButton extends ToggleGalleryButton {
  override label = "Resources";
  override icon = Landscape;
  override toggleSmallSize = 120;
}

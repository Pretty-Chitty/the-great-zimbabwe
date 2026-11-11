import { COVER } from "../consts";
import { Chit, ChildOutlet, ChitRenderSpec, CameraSpec, Ordered, OrderedOutlet, PanelTab } from "@pretty-chitty/core";
import { CRAFTSMAN_DEFS, CRAFTSMEN_PER_KIND, CraftsmanKind, RESOURCES, RESOURCE_SUPPLY, ResourceKind, WATER_TILES } from "../consts";
import { CARD_GAP, CARD_LONG, CARD_SHORT } from "../sizes";
import { craftsmanArt } from "../art";
import { setupTable } from "../render";
import { TechStack } from "./TechStack";
import { TechCard } from "./TechCard";
import { CraftsmanTile } from "./CraftsmanTile";
import { ResourcePile } from "./ResourcePile";
import { ResourceTile } from "./ResourceTile";
import { WaterPile } from "./WaterPile";
import { WaterTile } from "./WaterTile";

/** The supply, laid out like the player aid's craftsman diagram: a row per resource, its pile of shaman tiles, then
 *  the primary craftsman's technology and the secondary's, each with its tiles beside it. */
const ROWS: { resource: ResourceKind; primary: CraftsmanKind; secondary?: CraftsmanKind }[] = [
  { resource: "clay", primary: "potter", secondary: "vesselMaker" },
  { resource: "wood", primary: "woodCarver", secondary: "sculptor" },
  { resource: "ivory", primary: "ivoryCarver", secondary: "throneMaker" },
  { resource: "diamond", primary: "diamondCutter" },
];
const ROW = CARD_SHORT + CARD_GAP;
const PILE_X = 0.5;
const PRIMARY_X = 1 + CARD_GAP + CARD_LONG / 2;
const SECONDARY_X = PRIMARY_X + CARD_LONG / 2 + CARD_GAP + 2 + 0.6 + CARD_LONG / 2;
const WIDTH = SECONDARY_X + CARD_LONG / 2 + CARD_GAP + 2;
const at = (x: number, r: number) => ({ ox: x - WIDTH / 2, oy: (1.5 - r) * ROW });

export class Supply extends Chit {
  @Ordered public techStacks = new OrderedOutlet<TechStack>();
  @Ordered public resourcePiles = new OrderedOutlet<ResourcePile>();
  @ChildOutlet public waterPile?: WaterPile;

  public get panelTab(): PanelTab {
    return { icon: craftsmanArt.diamondCutter, color: COVER.rose };
  }

  stack(kind: CraftsmanKind): TechStack {
    return this.techStacks.find((s) => s.kind === kind)!;
  }

  /** S3, S6: technology stacks with their tiles (C18), the shaman's tiles (C7), water tiles (K5), price markers. */
  build() {
    ROWS.forEach((row, r) => {
      this.resourcePiles.add(
        new ResourcePile().set((p) => {
          p.kind = row.resource;
          Object.assign(p, at(PILE_X, r));
          for (let i = 0; i < RESOURCE_SUPPLY[row.resource]; i++) p.tiles.add(new ResourceTile().set((t) => (t.kind = row.resource)));
        }),
      );
      for (const [kind, x] of [
        [row.primary, PRIMARY_X],
        [row.secondary, SECONDARY_X],
      ] as const) {
        if (!kind) continue;
        this.techStacks.add(
          new TechStack().set((s) => {
            s.kind = kind;
            Object.assign(s, at(x, r));
            // the dearer card underneath, the cheaper on top
            s.cards.add(new TechCard().set((c) => ((c.kind = kind), (c.copy = 1))));
            s.cards.add(new TechCard().set((c) => ((c.kind = kind), (c.copy = 0))));
            for (let i = 0; i < CRAFTSMEN_PER_KIND; i++) s.tiles.add(new CraftsmanTile().set((t) => (t.kind = kind)));
          }),
        );
      }
    });
    // the diamond row has no secondary: the water tiles go there
    this.waterPile = new WaterPile().set((p) => {
      Object.assign(p, at(SECONDARY_X - CARD_LONG / 2 + 0.5, 3));
      for (let i = 0; i < WATER_TILES; i++) p.tiles.add(new WaterTile());
    });
    if (this.techStacks.length !== CRAFTSMAN_DEFS.length) throw new Error("every technology has a stack");
    void RESOURCES;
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

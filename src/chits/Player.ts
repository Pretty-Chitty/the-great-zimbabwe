import { CameraSpec, ChildOutlet, ChitRenderSpec, Ordered, OrderedOutlet, PlayerChit, SparkChit } from "@pretty-chitty/core";
import { Vector3 } from "three";
import { CRAFTSMAN, GOD, MONUMENT_VP, PlayerColour, SPECIALIST, START_VR, TABLE_TINT } from "../consts";
import { CARD_GAP, CARD_LONG, CARD_SHORT, PLAQUE_W } from "../sizes";
import { setupTable } from "../render";
import { CattleSpark } from "./CattleSpark";
import { DiscSpark } from "./DiscSpark";
import { VpSpark } from "./VpSpark";
import { VrSpark } from "./VrSpark";
import type { Cattle } from "./Cattle";
import type { GodCard } from "./GodCard";
import type { Plaque } from "./Plaque";
import type { SpecialistCard } from "./SpecialistCard";
import type { TechCard } from "./TechCard";
import type { Root } from "./Root";

const TOP_ROW_Y = CARD_LONG / 2 + 0.15;
const TECH_ROW_Y = -CARD_SHORT / 2 - 0.15;
export const PLAQUE_X = -CARD_SHORT / 2 - CARD_GAP - PLAQUE_W / 2;
const TECH_X = PLAQUE_X - PLAQUE_W / 2 + CARD_LONG / 2;

/** A player: their panel holds their empire plaque, god, specialists and technologies; their cattle, discs, VP and VR
 *  are in the player bar. */
export class Player extends PlayerChit {
  colourKey: PlayerColour = "red";
  /** C28: when this player's VR marker last moved; a later arrival stacks on top. */
  vrArrival = 0;
  /** C30, P1.11: place on the order-of-play track, 0 while off it. */
  orderSlot = 0;

  // Phase I
  /** The gift being set up before it is given. */
  bidDraft = 0;
  /** G.ELEGUA: whether this player has given their first gift this phase. */
  hasGiven = false;

  // Phase II, reset each turn
  chosenThisTurn = false; // P2.2(a): a god or a specialist, once a turn
  mainActionDone = false; // P2.2(c)
  nomadsActive = false; // SP.NOMADS
  builderActive = false; // SP.BUILDER

  /** Every answer bumps this, so an answer that changes nothing else still changes the game. */
  decisions = 0;

  @ChildOutlet(new Vector3(PLAQUE_X, TOP_ROW_Y, 0)) public plaque?: Plaque;
  @ChildOutlet(new Vector3(0, TOP_ROW_Y, 0)) public god?: GodCard;
  @Ordered(new Vector3(CARD_SHORT + CARD_GAP, TOP_ROW_Y, 0)) public specialists = new OrderedOutlet<SpecialistCard>();
  @Ordered(new Vector3(TECH_X, TECH_ROW_Y, 0)) public techs = new OrderedOutlet<TechCard>();

  @ChildOutlet public cattle = new CattleSpark();
  @ChildOutlet public discSpark = new DiscSpark();
  @ChildOutlet public vpSpark = new VpSpark().set((s) => s.bindToPlayer(this));
  @ChildOutlet public vrSpark = new VrSpark();

  override getSparks(): SparkChit[] {
    return [this.vpSpark, this.vrSpark, this.cattle, this.discSpark];
  }

  root(): Root {
    return this.parent as Root;
  }

  /** C25, C26, G.GU: 20, plus every card's modifier; with Gu each technology counts 1. */
  vr(): number {
    const gu = this.god?.god === "gu";
    return (
      START_VR +
      (this.god ? GOD[this.god.god].vr : 0) +
      this.specialists.map((s) => SPECIALIST[s.specialist].vr).reduce((a, b) => a + b, 0) +
      this.techs.map((t) => (gu ? 1 : CRAFTSMAN[t.kind].vr[t.copy])).reduce((a, b) => a + b, 0)
    );
  }

  /** C29: monuments by level (C12) plus each craftsman's wreaths. */
  vp(): number {
    const map = this.root().map;
    let vp = 0;
    for (const sq of map.squares.copy()) {
      if (sq.monument.length && sq.monument.get(0).colour === this.colourKey) vp += MONUMENT_VP[sq.monument.length];
    }
    for (const c of map.craftsmen.copy()) if (c.shield?.colour === this.colourKey) vp += CRAFTSMAN[c.kind].vp;
    return vp;
  }

  highestMonument(): number {
    let best = 0;
    for (const sq of this.root().map.squares.copy())
      if (sq.monument.length && sq.monument.get(0).colour === this.colourKey) best = Math.max(best, sq.monument.length);
    return best;
  }

  cattleCount(): number {
    return this.cattle.value;
  }

  /** C16: pay cattle to a card or plaque (they pile on it), or to the common stock (they leave the table). */
  pay(n: number, to?: { cattle: OrderedOutlet<Cattle> }) {
    for (let i = 0; i < n; i++) {
      const c = this.cattle.pop();
      if (!c) throw new Error(`${this.name} cannot pay ${n}`);
      if (to) to.cattle.add(c);
      else {
        c.parentFallback = undefined;
        c.removeFromParent();
      }
    }
  }

  /** Cattle from the common stock (S9, P3.2) or from a card or plaque (P1.13, P3.1). */
  gain(n: number) {
    const stock = this.root().stock;
    for (let i = 0; i < n; i++) this.cattle.add(stock.draw());
  }
  collect(from: { cattle: OrderedOutlet<Cattle> }): number {
    const all = from.cattle.copy();
    for (const c of all) this.cattle.add(c);
    return all.length;
  }

  /** The player bar's numbers, set wherever VP or VR change. */
  syncSparks() {
    this.vpSpark.value = this.vp();
    this.vrSpark.value = this.vr();
  }

  override render(spec: ChitRenderSpec): void {
    setupTable(spec, TABLE_TINT[this.colourKey]);
    spec.camera = new CameraSpec();
    spec.camera.paddingTop = 20;
    spec.camera.paddingBottom = 6;
    spec.camera.paddingLeft = 6;
    spec.camera.paddingRight = 6;
    spec.camera.maxZoom = 1.4;
    spec.childrenOffsetZ = 0;
    spec.worthSlidingToPanelToShowChange = false;
  }
}

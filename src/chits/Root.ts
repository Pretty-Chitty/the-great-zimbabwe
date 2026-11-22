import { Chit, ChildOutlet, DropdownChit, LayoutNode, Ordered, OrderedOutlet, RootChit, Selectable, Turn } from "@pretty-chitty/core";
import { FIRST_PLAY_GODS, GODS, GODS_IN_PLAY, MONUMENT_DISCS, PLAYER_COLOURS, SPECIALISTS, START_CATTLE, WOOD } from "../consts";
import { shuffle } from "../util";
import { MainBoard } from "./MainBoard";
import { Supply } from "./Supply";
import { Court } from "./Court";
import { Display } from "./Display";
import { CattleStock } from "./CattleStock";
import { UsedSupply } from "./UsedSupply";
import { GodBox } from "./GodBox";
import { PlayerAid } from "./PlayerAid";
import { Player } from "./Player";
import { GodCard } from "./GodCard";
import { SpecialistCard } from "./SpecialistCard";
import { VpBoard } from "./VpBoard";
import { Cube } from "./Cube";
import { VrMarker } from "./VrMarker";
import { Plaque } from "./Plaque";
import { Disc } from "./Disc";
import { ActionCard } from "./ActionCard";
import { PricePile } from "./PricePile";
import { dragToSquare } from "../phases/place";

export class Root extends RootChit<Player> {
  minPlayers = 2;
  maxPlayers = 5;

  @Selectable({
    label: "Gods and specialists",
    choices: [
      { label: "Standard: 8 random gods, all specialists", id: "standard" },
      { label: "First play: 6 set gods, no specialists", id: "firstPlay" },
    ],
  })
  public variant: "standard" | "firstPlay" = "standard";

  @Selectable({
    label: "Dziva",
    choices: [
      { label: "Changes prices from her next turn", id: "nextTurn" },
      { label: "Changes prices as soon as she is chosen", id: "atOnce" },
    ],
  })
  public dziva: "nextTurn" | "atOnce" = "nextTurn";

  @ChildOutlet public map = new MainBoard();
  @ChildOutlet public supply = new Supply();
  @ChildOutlet public court = new Court();
  @ChildOutlet public display = new Display();
  @ChildOutlet public stock = new CattleStock();
  @ChildOutlet public usedSupply = new UsedSupply();
  @ChildOutlet public godBox = new GodBox();
  @ChildOutlet public playerAid = new PlayerAid();
  /** The three main actions (P2.2c), reached only through the actions gallery. */
  @Ordered public actions = new OrderedOutlet<ActionCard>();
  /** The price markers 1, 2 and 3 (unlimited), reached only through the prices gallery. */
  @Ordered public prices = new OrderedOutlet<PricePile>();

  /** C28: counts VR marker moves, so a marker that arrives later stacks higher. */
  vrClock = 0;
  round = 0;
  /** Counts Phase II turns: a monument raised on this turn can't be raised again (P2.39). */
  turnSerial = 0;
  /** P1.6, P1.10: the last gift this phase, and the plaque the next cattle goes to. */
  lastGift = 0;
  giftPointer = 0;

  override getDropdowns(): DropdownChit[] {
    return [this.playerAid];
  }

  override setupDemoGame(): number {
    // dev: /demo?players=N
    const n = typeof window !== "undefined" && window.location ? Number(new URLSearchParams(window.location.search).get("players")) : 0;
    return n >= 2 && n <= 5 ? n : 3;
  }

  override getLayout(_width: number, _height: number, playerId: string): LayoutNode {
    const me = this.players.filter((p) => p.playerId === playerId);
    const others = this.players.filter((p) => p.playerId !== playerId);
    return {
      direction: "optimizePreferHorizontal",
      collapseOrder: 6,
      splits: [
        {
          direction: "optimizePreferVertical",
          collapseOrder: 5,
          splits: [
            { order: 1, chit: this.map, minWidth: 460, minHeight: 470 },
            {
              direction: "horizontal",
              collapseOrder: 3,
              splits: [
                ...me.map((p) => ({ order: 100, chit: p, minWidth: 250, minHeight: 150 })),
                {
                  direction: "optimizePreferHorizontal",
                  collapseOrder: 2,
                  splits: others.map((p, i) => ({ order: 10 + i, chit: p, minWidth: 210, minHeight: 150 })),
                },
              ],
            },
          ],
        },
        {
          direction: "optimizePreferVertical",
          collapseOrder: 4,
          splits: [
            { order: 20, chit: this.court, minWidth: 300, minHeight: 210 },
            { order: 25, chit: this.supply, minWidth: 300, minHeight: 200 },
            { order: 30, chit: this.display, minWidth: 300, minHeight: 210 },
          ],
        },
      ],
    };
  }

  // ---------------------------------------------------------------- setup (S1–S11)

  /** Everything up to the first monuments, on the setup turn itself, so the first frame is the finished table. */
  buildTable(rng: () => number) {
    const players = this.players.copy();
    players.forEach((p, i) => {
      p.colourKey = PLAYER_COLOURS[i];
      p.color = WOOD[p.colourKey];
    });
    this.map.build(players.length, rng); // S1, S2
    this.supply.build(); // S3, S6

    // S4, S5 (V1: the first-play gods, no specialists)
    const firstPlay = this.variant === "firstPlay";
    const gods = firstPlay ? [...FIRST_PLAY_GODS] : shuffle(GODS, rng).slice(0, GODS_IN_PLAY);
    for (const g of GODS) {
      const card = new GodCard().set((c) => {
        c.god = g;
        c.slot = gods.indexOf(g);
      });
      if (gods.includes(g)) this.display.gods.add(card);
      else this.godBox.add(card);
    }
    if (!firstPlay) {
      SPECIALISTS.forEach((s, i) =>
        this.display.available.add(
          new SpecialistCard().set((c) => {
            c.specialist = s;
            c.slot = i;
          }),
        ),
      );
    }

    // the VP board and its markers (S8), the plaques (C31; Shadipinyi's only when he is in play, P1.3)
    const board = new VpBoard();
    this.court.board = board;
    for (const p of players) {
      board.vpCubes.add(new Cube().set((c) => (c.colour = p.colourKey)));
      board.vrMarkers.add(new VrMarker().set((c) => (c.colour = p.colourKey)));
      board.orderCubes.add(new Cube().set((c) => (c.colour = p.colourKey)));
      this.court.queue.add(new Plaque().set((q) => (q.owner = p.colourKey)));
    }
    if (gods.includes("shadipinyi")) this.court.queue.add(new Plaque().set((q) => (q.owner = "shadipinyi")));

    // S7, S9: each player's plaque (a copy stays on their panel), discs (Q2) and 3 cattle
    for (const p of players) {
      p.plaque = new Plaque().set((q) => (q.owner = p.colourKey));
      p.discSpark.wood = WOOD[p.colourKey];
      for (let i = 0; i < MONUMENT_DISCS; i++) p.discSpark.add(new Disc().set((d) => (d.colour = p.colourKey)));
      for (let i = 0; i < START_CATTLE; i++) p.cattle.add(this.stock.draw());
    }
    for (const a of ["build", "craftsmen", "raise"] as const) this.actions.add(new ActionCard().set((c) => (c.action = a)));
    for (const v of [1, 2, 3] as const) this.prices.add(new PricePile().set((pp) => (pp.value = v)));

    // S10: VR markers shuffled and stacked on 20, the first drawn at the bottom
    for (const p of shuffle(players, rng)) p.vrArrival = ++this.vrClock;

    this.arrangeQueue();
    this.syncAll();
  }

  /** S11: from the top of the VR stack down, each player builds a monument on a free starting area. */
  async placeFirstMonuments(turn: Turn<any, Player, Root>) {
    const order = this.players.copy().sort((a, b) => b.vrArrival - a.vrArrival);
    for (const p of order) {
      await turn.createTurn([this], p, async (t) => {
        const free = this.map.squares.filter((s) => s.terrain === "start" && s.monument.length === 0);
        const disc = p.discSpark.pop()!;
        await dragToSquare(this, t, p, disc, free, (sq) => sq.monument.add(disc), "drag a first monument onto a starting area", "firstMonument");
        this.syncAll();
        t.log(`${p.logKey} built a first monument`);
      });
    }
  }

  // ---------------------------------------------------------------- bookkeeping

  /** P1.2, P1.3: highest VR first; among equals, the lower marker in the stack first. Shadipinyi's plaque leads. */
  arrangeQueue() {
    const players = this.players.copy().sort((a, b) => b.vr() - a.vr() || a.vrArrival - b.vrArrival);
    const plaques = players.map((p) => this.court.queue.find((q) => q.owner === p.colourKey)!);
    const shadipinyi = this.court.queue.find((q) => q.owner === "shadipinyi");
    this.court.arrangeQueue(shadipinyi ? [shadipinyi, ...plaques] : plaques);
  }

  /** C28: a VR marker that moves lands on top of any markers already on its new value. */
  vrChanged(p: Player) {
    p.vrArrival = ++this.vrClock;
    this.syncAll();
  }

  /** The player who adores a god, if anyone. */
  adorer(god: string): Player | undefined {
    return this.players.find((p) => p.god?.god === god);
  }

  /** Order of play (C30): by order-of-play slot. */
  inOrder(): Player[] {
    return this.players.copy().sort((a, b) => a.orderSlot - b.orderSlot);
  }

  /** The court's markers and the player bar, from the board and the cards. */
  syncAll() {
    this.court.sync(this.players.copy());
    this.players.forEach((p) => p.syncSparks());
  }
}

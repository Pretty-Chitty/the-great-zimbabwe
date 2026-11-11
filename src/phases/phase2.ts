/** Phase II: Religion and Culture (RULES P2). Each player's turn is a menu: choose a god or a specialist, use
 *  specialists, and one main action — in any order (Q9: specialists before or after the main action, not inside it). */
import { Chit, Turn } from "@pretty-chitty/core";
import {
  CRAFTSMAN,
  CRAFTSMEN,
  CraftsmanKind,
  GOD,
  GodId,
  MAX_VR,
  RESOURCE_NAME,
  SPECIALIST,
  SpecialistId,
} from "../consts";
import {
  ActionsButton,
  CraftsmenButton,
  DoneButton,
  EndTurnButton,
  GodsButton,
  HerdButton,
  PricesButton,
  ResourcesButton,
  SkipButton,
  SpecialistsButton,
} from "../ButtonLibrary";
import {
  MapView,
  Placement,
  canPlaceCraftsman,
  craftsmanPlacements,
  craftsmanSize,
  emptyFootprints,
  monumentSquares,
  rangeFor,
  techFor,
} from "../rules";
import { GoodOption, RitualSolver, priceOf, raisableMonuments } from "../rituals";
import type { Root } from "../chits/Root";
import type { Player } from "../chits/Player";
import type { Square } from "../chits/Square";
import type { GodCard } from "../chits/GodCard";
import type { SpecialistCard } from "../chits/SpecialistCard";
import type { ActionCard } from "../chits/ActionCard";
import type { CraftsmanTile } from "../chits/CraftsmanTile";
import type { TechCard } from "../chits/TechCard";
import { Shield } from "../chits/Shield";
import type { WaterTile } from "../chits/WaterTile";
import { dragTile, dragToSquare } from "./place";
import { aOrAn } from "../util";
import type { MainAction } from "../canvas/ActionFace";

type T = Turn<any, Player, Root>;

export async function phase2(root: Root, turn: T) {
  turn.log(`Round ${root.round}: religion and culture`);
  for (const p of root.inOrder()) {
    root.turnSerial++;
    await turn.createTurn([root], p, (t) => playTurn(root, t, p));
  }
}

// ---------------------------------------------------------------- the turn

async function playTurn(root: Root, t: T, p: Player) {
  p.chosenThisTurn = false;
  p.mainActionDone = false;
  p.nomadsActive = false;
  p.builderActive = false;
  p.specialists.forEach((s) => { s.usedThisTurn = false; });
  // P2.32: the primaries on the board before this turn
  const primaries = [...new Set(root.map.craftsmen.copy().filter((c) => CRAFTSMAN[c.kind].primary).map((c) => c.kind))];
  if (p.god?.god === "dziva" && p.techs.length) await adjustPrices(root, t, p); // G.DZIVA

  let done = false;
  while (!done) {
    const view = new MapView(root.map);
    const range = rangeFor(p); // G.ESHU, from the moment Eshu is chosen (P2.6)
    const gods = !p.god && !p.chosenThisTurn ? root.display.gods.filter((g) => vrWithGod(p, g.god) <= MAX_VR) : [];
    const specs = !p.chosenThisTurn
      ? root.display.available.filter((s) => p.vr() + SPECIALIST[s.specialist].vr <= MAX_VR && canUse(root, p, s.specialist, view))
      : [];
    const mine = p.specialists.filter((s) => !s.usedThisTurn && canUse(root, p, s.specialist, view));
    const actions = p.mainActionDone ? [] : root.actions.filter((a) => actionLegal(root, p, a.action, view, range, primaries));
    let next: (() => Promise<void>) | undefined;
    await t.pick(
      "play the turn",
      "In any order: choose a god or a specialist (not both); use your specialists; and take one action — build a monument, place craftsmen, or raise monuments.",
      [
        Chit.pick<GodCard>(gods, (g) => { next = () => chooseGod(root, t, p, g); })
          .message("choose a god")
          .toggleButton(new GodsButton())
          .focus([root.display, p])
          .ai("turn.god"),
        Chit.pick<SpecialistCard>(specs, (s) => { next = () => chooseSpecialist(root, t, p, s); })
          .message("choose a specialist")
          .toggleButton(new SpecialistsButton())
          .focus([root.display, p])
          .ai("turn.specialist"),
        Chit.pick<SpecialistCard>(mine, (s) => { next = () => useSpecialist(root, t, p, s); })
          .message("use a specialist")
          .focus(p)
          .ai("turn.use"),
        Chit.pick<ActionCard>(actions, (a) => { next = () => mainAction(root, t, p, a.action, range, primaries); })
          .message("take an action")
          .toggleButton(new ActionsButton())
          .focus([root.map, p])
          .ai("turn.action"),
        new EndTurnButton(() => { done = true; }).pick().ai("turn.end"),
      ],
    );
    p.decisions++;
    if (next) await next();
  }
  t.log(`${p.logKey} ended the turn`);
}

function vrWithGod(p: Player, god: GodId): number {
  // G.GU: technology already owned is rebated to 1 VR each before Gu's own VR is added
  const rebate = god === "gu" ? p.techs.map((t) => CRAFTSMAN[t.kind].vr[t.copy] - 1).reduce((a, b) => a + b, 0) : 0;
  return p.vr() - rebate + GOD[god].vr;
}

function actionLegal(root: Root, p: Player, a: MainAction, view: MapView, range: number, primaries: CraftsmanKind[]): boolean {
  switch (a) {
    case "build":
      return p.discSpark.value > 0 && monumentSquares(view, p.nomadsActive).length > 0;
    case "craftsmen": // P2.36: also just to raise prices
      return (
        CRAFTSMEN.some((k) => canPlaceCraftsman(root, p, k, view, range, primaries)) ||
        p.techs.some((t) => (t.price?.value ?? 3) < 3)
      );
    case "raise":
      return raisableMonuments(root, p, range).length > 0;
  }
}

async function mainAction(root: Root, t: T, p: Player, a: MainAction, range: number, primaries: CraftsmanKind[]) {
  p.mainActionDone = true;
  if (a === "build") await buildMonuments(root, t, p);
  else if (a === "craftsmen") await placeCraftsmen(root, t, p, range, primaries);
  else await raiseMonuments(root, t, p, range);
  root.syncAll();
}

// ---------------------------------------------------------------- gods and specialists

async function chooseGod(root: Root, t: T, p: Player, g: GodCard) {
  p.god = g; // P2.4, P2.7
  p.chosenThisTurn = true;
  root.vrChanged(p); // P2.5
  t.log(`${p.logKey} now adores ${GOD[g.god].name}, ${GOD[g.god].epithet}`);
  t.flush();
  if (g.god === "dziva" && root.dziva === "atOnce" && p.techs.length) await adjustPrices(root, t, p); // Q8 option
}

async function chooseSpecialist(root: Root, t: T, p: Player, s: SpecialistCard) {
  p.specialists.add(s); // P2.8
  p.chosenThisTurn = true;
  root.vrChanged(p);
  t.log(`${p.logKey} took the ${SPECIALIST[s.specialist].name}`);
  t.flush();
  await useSpecialist(root, t, p, s); // P2.9: paid and used the turn it is taken
}

/** P2.11–P2.13: whether a specialist can be paid and do something now. */
function canUse(root: Root, p: Player, s: SpecialistId, view: MapView): boolean {
  if (p.cattleCount() < SPECIALIST[s].cost) return false;
  if (s === "shaman") return root.supply.resourcePiles.some((r) => r.tiles.length > 0) && view.squares.some((q) => view.isEmpty(q));
  if (s === "rainCeremony")
    return !!root.supply.waterPile?.tiles.length && (emptyFootprints(view, 1, 2).length > 0 || emptyFootprints(view, 2, 1).length > 0);
  return true;
}

async function useSpecialist(root: Root, t: T, p: Player, card: SpecialistCard) {
  card.usedThisTurn = true;
  const name = SPECIALIST[card.specialist].name;
  switch (card.specialist) {
    case "nomads":
      p.pay(2, card);
      p.nomadsActive = true;
      t.log(`${p.logKey} paid the ${name}: new monuments may go next to others this turn`);
      break;
    case "builder":
      p.pay(2, card);
      p.builderActive = true;
      t.log(`${p.logKey} paid the ${name}`);
      break;
    case "herd": {
      let n = 0;
      await t.pick("place cattle on the herd", "The herd adds 1 cattle from the common stock for every 2 placed on it; all of it comes back in the revenue phase.", [
        ...[2, 4, 6].map((k) => k <= p.cattleCount() && new HerdButton(() => { n = k; }).config(k).pick().ai("herd.pay", { amount: k })),
      ]);
      p.decisions++;
      p.pay(n, card);
      // the herd's young rise out of the card (the stock has no place on the table)
      for (let i = 0; i < n / 2; i++) card.cattle.add(root.stock.draw().set((c) => { c.parentFallback = card; }));
      t.log(`${p.logKey} put ${n} cattle on the ${name}, which gained ${n / 2}`);
      break;
    }
    case "shaman":
      await shaman(root, t, p, card);
      break;
    case "rainCeremony":
      await rainCeremony(root, t, p, card);
      break;
  }
  root.syncAll();
  t.flush();
}

/** SP.SHAMAN: a resource tile on an empty area. */
async function shaman(root: Root, t: T, p: Player, card: SpecialistCard) {
  p.pay(2, card);
  t.flush();
  const piles = root.supply.resourcePiles.filter((r) => r.tiles.length > 0);
  let pile = piles[0];
  if (piles.length > 1) {
    await t.pick([
      Chit.pick(
        piles.map((r) => r.tiles.last()),
        (tile) => { pile = piles.find((r) => r.kind === tile.kind)!; },
      )
        .message("choose a resource to place")
        .toggleButton(new ResourcesButton())
        .focus(root.supply)
        .ai("shaman.kind"),
    ]);
    p.decisions++;
  }
  const view = new MapView(root.map);
  const squares = view.squares.filter((q) => view.isEmpty(q));
  const tile = pile.tiles.last()!;
  await dragToSquare(root, t, p, tile, squares, (sq) => { sq.resource = tile; }, `drag the ${RESOURCE_NAME[pile.kind]} onto an empty square`, "shaman");
  t.log(`${p.logKey} had the Shaman place ${RESOURCE_NAME[pile.kind]}`);
}

/** SP.RAIN: a water tile on two empty areas. */
async function rainCeremony(root: Root, t: T, p: Player, card: SpecialistCard) {
  p.pay(3, card);
  t.flush();
  const tile = root.supply.waterPile!.tiles.last()!;
  const view = new MapView(root.map);
  const anchors = [0, 1].map((r) => emptyFootprints(view, r ? 2 : 1, r ? 1 : 2).map((a) => ({ ...a, rotation: r })));
  const at = await dragTile(
    root,
    t,
    p,
    tile,
    anchors,
    (r) => (r ? { w: 2, h: 1 } : { w: 1, h: 2 }),
    (tl) => root.map.waterTiles.add(tl as WaterTile),
    "drag the water tile onto the map",
    "rain",
  );
  const { w, h } = at.rotation ? { w: 2, h: 1 } : { w: 1, h: 2 };
  for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) view.at(at.x + dx, at.y + dy)!.terrain = "water";
  t.log(`${p.logKey} held a Rain Ceremony`);
}

// ---------------------------------------------------------------- build a monument (P2.14–P2.17)

async function buildMonuments(root: Root, t: T, p: Player) {
  const count = p.god?.god === "obatala" ? 2 : 1; // G.OBATALA
  let built = 0;
  for (let k = 0; k < count; k++) {
    const view = new MapView(root.map);
    // the zoning is fixed before this disc goes down, so it never blocks its own moves (P2.17: the first counts)
    const legal = monumentSquares(view, p.nomadsActive);
    if (!legal.length || !p.discSpark.value) break;
    const disc = p.discSpark.pop()!;
    const sq = await dragToSquare(
      root,
      t,
      p,
      disc,
      legal,
      (s) => s.monument.add(disc),
      k ? "drag a second monument onto the map" : "drag the monument onto an empty square",
      "build",
      (placed, end) => [
        k > 0 &&
          !placed &&
          new SkipButton(() => {
            p.discSpark.add(disc);
            end();
          })
            .pick()
            .message("build only one")
            .ai("build.skip"),
      ],
    );
    root.syncAll();
    if (!sq) break;
    built++;
  }
  if (built) t.log(`${p.logKey} built ${built === 2 ? "two monuments" : "a monument"}`);
}

// ---------------------------------------------------------------- place craftsmen (P2.18–P2.37)

async function placeCraftsmen(root: Root, t: T, p: Player, range: number, primaries: CraftsmanKind[]) {
  const newTechs: TechCard[] = [];
  let finished = false;
  while (!finished) {
    const view = new MapView(root.map);
    const kinds = CRAFTSMEN.filter((k) => canPlaceCraftsman(root, p, k, view, range, primaries));
    if (!kinds.length) break;
    let tile: CraftsmanTile | undefined;
    await t.pick(
      newTechs.length || root.map.craftsmen.some((c) => c.shield?.colour === p.colourKey && c.placedOn === root.turnSerial)
        ? "place another craftsman, or finish"
        : "choose a craftsman to place",
      "Choose a technology: yours, or the top card of its stack (its VR is added). The craftsman needs a resource of its kind in range that no other craftsman of that kind reaches, and its cost in cattle.",
      [
        Chit.pick<TechCard>(
          kinds.map((k) => p.techs.find((c) => c.kind === k) ?? root.supply.stack(k).cards.last()),
          (c) => { tile = root.supply.stack(c.kind).tiles.last(); },
        )
          .toggleButton(new CraftsmenButton())
          .focus([root.supply, root.map])
          .ai("place.tile"),
        new DoneButton(() => { finished = true; }).pick().message("finish placing").ai("place.done"),
      ],
    );
    p.decisions++;
    if (tile) await placeCraftsman(root, t, p, tile, range, newTechs);
  }

  // P2.34: a new technology's price is set at 1, 2 or 3
  for (const card of newTechs) {
    await t.pick([
      Chit.pick(root.prices.copy(), (pile) => { card.price = pile.draw(); })
        .message(`set the price of ${CRAFTSMAN[card.kind].good}`)
        .help("Each good bought from your craftsmen of this kind costs this many cattle, paid to this card.")
        .toggleButton(new PricesButton())
        .focus(p)
        .ai("price.set", { kind: card.kind }),
    ]);
    p.decisions++;
    t.log(`${p.logKey} priced ${CRAFTSMAN[card.kind].good} at ${card.price!.value}`);
    t.flush();
  }
  // P2.35: older prices may only go up
  let raising = true;
  while (raising) {
    const cards = p.techs.filter((c) => !newTechs.includes(c) && (c.price?.value ?? 3) < 3);
    if (!cards.length) break;
    await t.pick([
      Chit.pick<TechCard>(cards, (c) => setPrice(root, c, ((c.price!.value + 1) as 2 | 3)))
        .message("raise a price")
        .focus(p)
        .ai("price.raise"),
      new DoneButton(() => { raising = false; }).pick().message("keep the prices").ai("price.done"),
    ]);
    p.decisions++;
    t.flush();
  }
}

function setPrice(root: Root, card: TechCard, value: 1 | 2 | 3) {
  if (card.price) card.price.parentFallback = undefined;
  card.price = root.prices.find((pp) => pp.value === value)!.draw();
}

async function placeCraftsman(root: Root, t: T, p: Player, tile: CraftsmanTile, range: number, newTechs: TechCard[]) {
  const view = new MapView(root.map);
  const def = CRAFTSMAN[tile.kind];
  const rotations = def.w === def.h ? [0] : [0, 1];
  const anchors = [0, 1].map((r) => (rotations.includes(r) ? craftsmanPlacements(view, tile.kind, r, range) : []));
  // P2.19: the technology (and its VR) comes over as soon as the craftsman is chosen
  const tech = techFor(root, p, tile.kind);
  let took = false;
  if (!tech.owned) {
    const card = root.supply.stack(tile.kind).cards.last()!;
    p.techs.add(card);
    newTechs.push(card);
    root.vrChanged(p);
    took = true;
    t.flush();
  }
  await dragTile(
    root,
    t,
    p,
    tile,
    anchors,
    (r) => craftsmanSize(tile.kind, r),
    (tl) => root.map.craftsmen.add(tl as CraftsmanTile),
    `drag the ${def.name} onto the map`,
    "place",
  );
  tile.shield = new Shield().set((s) => { s.colour = p.colourKey; }); // P2.25
  tile.placedOn = root.turnSerial;
  // P2.29, SP.BUILDER: the cost to the common stock, its first two cattle to an active builder
  const builder = p.builderActive ? p.specialists.find((s) => s.specialist === "builder") : undefined;
  if (builder) {
    const toBuilder = Math.min(2, def.cost);
    p.pay(toBuilder, builder);
    p.pay(def.cost - toBuilder);
  } else p.pay(def.cost);
  root.syncAll(); // P2.30
  t.log(`${p.logKey} placed ${aOrAn(def.name)}${took ? ", taking the technology" : ""}`);
  t.flush();
}

/** G.DZIVA: raise or lower any of their prices. A click turns a price 1 → 2 → 3 → 1. */
async function adjustPrices(root: Root, t: T, p: Player) {
  let done = false;
  t.markZipStartPoint();
  while (!done) {
    await t.pick([
      Chit.pick<TechCard>(
        p.techs.filter((c) => !!c.price),
        (c) => setPrice(root, c, ((c.price!.value % 3) + 1) as 1 | 2 | 3),
      )
        .message("change a price (Dziva)")
        .focus(p)
        .ai("dziva.price"),
      new DoneButton(() => { done = true; }).pick().message("keep these prices").ai("dziva.done"),
    ]);
    p.decisions++;
    t.flush();
    t.zip();
  }
}

// ---------------------------------------------------------------- raise monuments (P2.38–P2.49)

async function raiseMonuments(root: Root, t: T, p: Player, range: number) {
  let raised = 0;
  for (;;) {
    const candidates = raisableMonuments(root, p, range);
    if (!candidates.length) break;
    let chosen: Square | undefined;
    await t.pick([
      Chit.pick<Square>(candidates, (s) => { chosen = s; })
        .message(raised ? "raise another monument, or stop" : "choose a monument to raise")
        .help("A monument of level N needs N different ritual goods, bought from craftsmen in range of it (hubs cost 1 each).")
        .focus(root.map)
        .ai("raise.monument"),
      raised > 0 && new DoneButton(() => {}).pick().message("stop raising").ai("raise.done"),
    ]);
    p.decisions++;
    if (!chosen) break;
    await raiseOne(root, t, p, chosen, range);
    raised++;
  }
}

async function raiseOne(root: Root, t: T, p: Player, sq: Square, range: number) {
  const level = sq.monument.length; // P2.40
  const used: CraftsmanKind[] = [];
  const bought: string[] = [];
  for (let i = 0; i < level; i++) {
    const solver = new RitualSolver(root, p, sq, range);
    const goods = solver.nextGoods(level - i, used);
    const craftsmen = [...new Set(goods.map((g) => g.craftsman))];
    let c = craftsmen[0];
    await t.pick([
      Chit.pick<CraftsmanTile>(craftsmen, (x) => { c = x; })
        .message(`buy ${level === 1 ? "the ritual good" : `ritual good ${i + 1} of ${level}`}`)
        .help("Click the craftsman to buy from. A secondary good also needs its primary good, from a craftsman in range of it.")
        .focus(root.map)
        .context(sq)
        .ai("raise.good", { monument: sq.id }),
    ]);
    p.decisions++;
    const options = goods.filter((g) => g.craftsman === c);
    let o: GoodOption = options[0];
    if (options.length > 1) {
      await t.pick([
        Chit.pick<CraftsmanTile>(
          options.map((x) => x.primary!),
          (pp) => { o = options.find((x) => x.primary === pp)!; },
        )
          .message(`choose who supplies the ${CRAFTSMAN[CRAFTSMAN[c.kind].input!].good}`)
          .focus(root.map)
          .context(c)
          .ai("raise.primary"),
      ]);
      p.decisions++;
    }
    const rest = level - i - 1;
    const usedAfter = [...used, o.kind];
    const budget = p.cattleCount() - o.cost;
    await useResource(root, t, p, solver.resourcesFor(c, rest, usedAfter, o.primary ? [o.primary] : [], budget), c);
    if (o.primary) {
      const after = new RitualSolver(root, p, sq, range);
      await useResource(root, t, p, after.resourcesFor(o.primary, rest, usedAfter, [], budget), o.primary);
    }
    // P2.45, P2.47, C41, G.QAMATA: pay the craftsmen's cards, and the hubs
    payCraftsman(root, p, c);
    if (o.primary) payCraftsman(root, p, o.primary);
    if (o.hubs) p.pay(o.hubs, root.adorer("qamata")?.god);
    used.push(o.kind);
    bought.push(CRAFTSMAN[o.kind].good + (o.hubs ? ` (${o.hubs} hub${o.hubs > 1 ? "s" : ""})` : ""));
    t.flush();
  }
  sq.monument.add(p.discSpark.pop()!); // P2.39, P2.49
  sq.raisedOn = root.turnSerial;
  root.syncAll();
  t.log(`${p.logKey} raised a monument to level ${level + 1} with ${bought.join(", ")}`);
  t.flush();
}

function payCraftsman(root: Root, p: Player, c: CraftsmanTile) {
  const owner = root.players.find((q) => q.colourKey === c.shield?.colour)!;
  p.pay(priceOf(root, p, c), owner.techs.find((x) => x.kind === c.kind)!);
}

/** P2.46: a used marker on a resource in range of the craftsman (the player picks when there is a choice). */
async function useResource(root: Root, t: T, p: Player, squares: Square[], c: CraftsmanTile) {
  let sq = squares[0];
  if (squares.length > 1) {
    await t.pick([
      Chit.pick<Square>(squares, (s) => { sq = s; })
        .message(`mark the ${RESOURCE_NAME[CRAFTSMAN[c.kind].resource]} the ${CRAFTSMAN[c.kind].name} uses`)
        .focus(root.map)
        .context(c)
        .ai("raise.resource"),
    ]);
    p.decisions++;
  }
  sq.used.add(root.map.stage.used.draw());
}

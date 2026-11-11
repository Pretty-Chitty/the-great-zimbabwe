# Rules conformance audit

Every id in `RULES.md`, checked against the code. ✅ implemented · ⚠️ deviates · ❌ missing · 🎨 UX simplification.
Run on 2026-11-02, after the stage-and-drag rework. `npx tsc --noEmit -p .` clean; `scripts/render-reads.mjs src`
lists nothing to review; `scripts/ai-soak.mjs` green at 2–5 players.

**Fixed by this audit**

- **G.ESHU / P2.6.** Range was computed once at the start of a turn, so a player who chose Eshu and then acted in
  the same turn still had range 3. It is now recomputed every time the turn menu comes round
  (`phase2.ts` `playTurn`).

## O. Outline

| Rule | Status | Location | Note |
|---|---|---|---|
| O1 | ✅ | `Root.ts` `minPlayers`/`maxPlayers` | 2–5; empires and colours by seat (K12) |
| O2 | ✅ | `GreatZimbabwe.ts` `run` | phase1 → phase2 → phase3 → phase4 per round |
| O3 | ✅ | `phase3.ts`, `phase4.ts` | no prompts |
| O4 | ✅ | `GreatZimbabwe.ts` `run` | loop until `phase4` returns a winner (60-round safety stop, never reached in soak) |

## C. Game concepts

| Rule | Status | Location | Note |
|---|---|---|---|
| C1 | ✅ | `MainBoard.build`, `MAP_PATTERNS` | squares only where the pattern has a tile |
| C2 | ✅ | `Square.terrain` | `land`, `start`, `water` |
| C3 | ✅ | `map.ts` neighbours | 8-adjacency |
| C4 | ✅ | `map.ts` constructor | orthogonal water squares merged into one node, across tile edges |
| C5 | ✅ | `MapView.isEmpty` | water is never empty |
| C6 | ✅ | `Square.printed`, `Square.resource` | |
| C7 | ✅ | `RESOURCE_SUPPLY`, `Supply.build` | 4/6/3/3 |
| C8 | ✅ | `map-tiles.json` start tile, load-time assert | |
| C9 | ✅ | `MapView.isEmpty` | start squares are terrain `start`, so never empty |
| C10 | ✅ | `Square.monument` | stack of discs; level = length |
| C11 | ✅ | `raisableMonuments` | `< 5` |
| C12 | ✅ | `MONUMENT_VP` | [0, 1, 3, 7, 13, 21] |
| C13 | ✅ | `useResource`, `RitualSolver` capacity | |
| C14 | ✅ | `placeCraftsman` → `Shield` | |
| C15 | 🎨 | `Player.cattle` spark | one integer stock, no silver/gold change-making |
| C16 | ✅ | `Player.pay(n, card)` | cattle sit on the card until P3.1 |
| C17 | ✅ | `CRAFTSMAN_DEFS` | |
| C18 | ✅ | `CRAFTSMEN_PER_KIND` = 3 | |
| C19 | ✅ | `CRAFTSMAN_DEFS` `w`/`h` | |
| C20 | ✅ | `techFor` | |
| C21 | ✅ | `TechCard.price`, `payCraftsman` | |
| C22 | ✅ | `useSpecialist` | each pays onto its card |
| C23 | ✅ | `GODS_IN_PLAY` = 8 | |
| C24 | ✅ | `playTurn` | gods offered only while `!p.god`; optional |
| C25 | ✅ | `START_VR` | |
| C26 | ✅ | `Player.vr()` | derived from the cards held |
| C27 | ✅ | `vrWithGod`, specialist filter, `techFor` | every VR rise checked against `MAX_VR` |
| C28 | ✅ | `Root.vrChanged`, `vrArrival` | a moved marker lands on top |
| C29 | ✅ | `Player.vp()` | derived from the board; nothing is ever removed, so it never falls |
| C30 | ✅ | `Player.orderSlot`, `Root.inOrder` | |
| C31 | ✅ | `Root.buildTable` | five empire plaques plus Shadipinyi's when he is in play |
| C32 | ✅ | `rangeFor` | 3, or 6 with Eshu |
| C33 | ✅ | `MapGraph.distances` | nothing blocks |
| C34 | ✅ | `map.ts` | each land square, craftsman squares included, is a node |
| C35 | ✅ | `map.ts` | a water area is one node: one step in, one step out |
| C36 | ✅ | `MapView.craftsmanNodes` | from any covered square |
| C37 | ✅ | `MapGraph.hubDistances` | only for range to craftsmen |
| C38 | ✅ | `hubDistances` | layers chain without limit |
| C39 | ✅ | `hubDistances` | a monument is never passed through |
| C40 | ✅ | `resourcesInRange` uses `distances` | |
| C41 | ✅ | `raiseOne` | hub count per good, paid to the stock or Qamata |
| C42 | ✅ | `craftsmanPlacements` | hubs used for P2.31, never charged |

## K. Components

| Rule | Status | Location | Note |
|---|---|---|---|
| K1 | ✅ | `map-tiles.json` | 11 tiles, asserted at load |
| K2 | ✅ | `MAP_PATTERNS` | literal patterns, tile counts asserted |
| K3 | ✅ | `CRAFTSMAN_DEFS` ×2 cards, `GOD_DEFS`, `SPECIALIST_DEFS` | |
| K4 | ✅ | `RESOURCE_SUPPLY` | |
| K5 | ✅ | `WATER_TILES` = 8 | |
| K6 | ✅ | `Root.prices` | unlimited markers 1/2/3 |
| K7 | ✅ | `Root.buildTable` | |
| K8 | ✅ | = C18 | |
| K9 | ✅ | `CattleStock` | unlimited (Q3) |
| K10 | ✅ | `UsedSupply` | unlimited (Q3) |
| K11 | ✅ | `MONUMENT_DISCS` = 21 | discs limited (Q2); a shield is made per craftsman, so the 18 per colour never limit anything |
| K12 | ✅ | `PLAYER_COLOURS`, `EMPIRE` | |

## S. Preparing for play

| Rule | Status | Location | Note |
|---|---|---|---|
| S1 | ✅ | `MainBoard.build` | rotated at random (Q1) |
| S2 | ✅ | `MainBoard.build` | shuffled tiles, random rotation each |
| S3 | ✅ | `Supply.build` | cheaper card on top |
| S4 | ✅ | `Root.buildTable` | all 5 (none under V1) |
| S5 | ✅ | `Root.buildTable` | 8 of 12 at random; the rest to the god box |
| S6 | ✅ | `Supply.build`, `CattleStock` | |
| S7 | ✅ | `Root.buildTable` | |
| S8 | ✅ | `Player.vp()` | the first monument is that point |
| S9 | ✅ | `START_CATTLE` = 3 | |
| S10 | ✅ | `Root.buildTable` | shuffled `vrArrival` |
| S11 | ✅ | `Root.placeFirstMonuments` | top of the stack first; dragged from the staging mat onto a free starting area |
| S12 | ✅ | `run` | |

## P1. The Generosity of Kings

| Rule | Status | Location | Note |
|---|---|---|---|
| P1.1 | ✅ | `phase1` | `orderSlot = 0` |
| P1.2 | ✅ | `Root.arrangeQueue` | VR descending, then lower marker first |
| P1.3 | ✅ | `Root.arrangeQueue`, `phase1` bidders | Shadipinyi's plaque leads and never bids |
| P1.4 | ✅ | `phase1` | round the queue, skipping passed players |
| P1.5 | ✅ | `bid` | `lastGift` starts at 0 |
| P1.6 | ✅ | `bid` | `min = lastGift + 1` |
| P1.7 | ✅ | `bid` | `max = cattle (+3 Elegua)`; a player who can't reach the minimum passes automatically |
| P1.8 | ✅ | `bid` | Pass always offered |
| P1.9 | ✅ | `bid` | one cattle per plaque, every plaque counts |
| P1.10 | ✅ | `Root.giftPointer` | carries across gifts; the RB p.4 example traced by hand: plaques 4/3/3 |
| P1.11 | ✅ | `bid` `doPass` | `players − passed` |
| P1.12 | ✅ | `phase1` | |
| P1.13 | ✅ | `phase1` | Shadipinyi's to his adorer, else back to the stock (Q5) |
| P1.14 | ✅ | `Root.inOrder` | |

## P2. Religion and Culture

| Rule | Status | Location | Note |
|---|---|---|---|
| P2.1 | ✅ | `phase2` | |
| P2.2 | ✅ | `playTurn` | a menu until End turn; specialists before or after the action, not inside it (Q9) |
| P2.3 | ✅ | `playTurn` | End turn always offered |
| P2.4 | ✅ | `playTurn` | |
| P2.5 | ✅ | `chooseGod`, `vrWithGod` | |
| P2.6 | ✅ | `playTurn` | fixed by this audit for Eshu (see top); the others read the god when they act |
| P2.7 | ✅ | `playTurn` | |
| P2.8 | ✅ | `chooseSpecialist` | VR checked in the filter |
| P2.9 | ✅ | `chooseSpecialist` | used at once; only offered when it can be paid and used (`canUse`) |
| P2.10 | ✅ | `chosenThisTurn` | |
| P2.11 | ✅ | `useSpecialist` | |
| P2.12 | ✅ | `playTurn` `mine` | |
| P2.13 | ✅ | `usedThisTurn` | |
| SP.SHAMAN | ✅ | `shaman` | pays 2, picks a kind with tiles left, drags it onto an empty square |
| SP.RAIN | ✅ | `rainCeremony` | pays 3, drags a 2×1 water tile onto two empty squares; the range graph rebuilds |
| SP.NOMADS | ✅ | `useSpecialist`, `monumentSquares` | |
| SP.HERD | ✅ | `useSpecialist` | 2/4/6 for +1/+2/+3 |
| SP.BUILDER | ✅ | `placeCraftsman` | first two cattle of each later craftsman to the card |
| SP.RETURN | ✅ | `phase3` | |
| P2.14 | ✅ | `buildMonuments`, `monumentSquares` | |
| P2.15 | ✅ | `MapView.hasMonumentAround` | |
| P2.16 | ✅ | `Player.vp()` | |
| P2.17 | ✅ | `buildMonuments` | second disc optional; zoning re-read after the first |
| P2.18 | ✅ | `placeCraftsmen` loop | |
| P2.19 | ✅ | `placeCraftsman`, `techFor` | the card and its VR come over when the craftsman is chosen |
| P2.20 | ✅ | `newTechs` | |
| P2.21 | ✅ | `placeCraftsman` | a taken card is always followed by its placement (no cancel short of undo) |
| P2.22 | ✅ | `techFor` | |
| P2.23 | ✅ | `techFor` | an owned type uses the owned card |
| P2.24 | ✅ | `craftsmanPlacements`, `dragTile` | 1×2 tiles rotate in place |
| P2.25 | ✅ | `placeCraftsman` | |
| P2.26 | ✅ | `craftsmanPlacements` | resources claimed by same-kind craftsmen excluded; Eshu's 6 applies to the claims too |
| P2.27 | ✅ | `distances` | |
| P2.28 | ✅ | `canPlaceCraftsman` | |
| P2.29 | ✅ | `placeCraftsman` | |
| P2.30 | ✅ | `Player.vp()` | |
| P2.31 | ✅ | `craftsmanPlacements` `toPrimary` | |
| P2.32 | ✅ | `playTurn` `primaries`, `canPlaceCraftsman` | only the *first* primary of a type blocks its secondary [RB p.6] |
| P2.33 | ✅ | `craftsmanPlacements` | claims are per kind |
| P2.34 | ✅ | `placeCraftsmen` | price gallery for each new card |
| P2.35 | ✅ | `placeCraftsmen` | older cards only, up only |
| P2.36 | ✅ | `actionLegal` | the action is offered when any price is below 3 |
| P2.37 | ✅ | — | prices change nowhere else (G.DZIVA) |
| P2.38 | ✅ | `raisableMonuments` | own monuments |
| P2.39 | ✅ | `Square.raisedOn` | |
| P2.40 | ✅ | `raiseOne` | |
| P2.41 | ✅ | `RitualSolver.nextGoods` | |
| P2.42 | ✅ | `CRAFTSMAN_DEFS` `good` | |
| P2.43 | ✅ | `RitualSolver` `superseded` | |
| P2.44 | ✅ | `RitualSolver` | fewest hubs taken; more hubs would only cost more |
| P2.45 | ✅ | `payCraftsman` | |
| P2.46 | ✅ | `RitualSolver.matchable`, `useResource` | |
| P2.47 | ✅ | `RitualSolver` | primary in range of the secondary, hubs paid |
| P2.48 | ✅ | `RitualSolver` capacity | |
| P2.49 | ✅ | `raiseOne` | |

The raise never leads into a dead end: every good, primary and resource offered leaves the rest of the raise
payable and resourced (`RitualSolver.feasible`, a capacity-aware matching).

## P3. Revenues

| Rule | Status | Location | Note |
|---|---|---|---|
| P3.1 | ✅ | `phase3` | technology, specialist and god cards |
| P3.2 | ✅ | `Player.highestMonument` | |
| P3.3 | ✅ | `phase3` | |

## P4. Let Us Compare Mythologies

| Rule | Status | Location | Note |
|---|---|---|---|
| P4.1 | ✅ | `phase4` | |
| P4.2 | ✅ | `rankWinners` | |
| P4.3 | ✅ | `rankWinners` | |
| P4.4 | ✅ | `rankWinners` | after Xango (Q7a) |
| P4.5 | ✅ | `rankWinners` | this round's `orderSlot` |
| P4.6 | ✅ | `rankWinners` | Xango wins a tie on overshoot |
| P4.7 | ✅ | `phase4` | |

## G. Gods

| Rule | Status | Location | Note |
|---|---|---|---|
| G.SHADIPINYI | ✅ | `Root.buildTable`, `phase1` | |
| G.ELEGUA | ✅ | `phase1` `free` | the Elegua player's own first gift each phase (Q6) |
| G.DZIVA | ✅ | `adjustPrices` | start of each turn; option to act at once (Q8). A click steps a price 1 → 2 → 3 → 1 |
| G.ESHU | ✅ | `rangeFor` | fixed by this audit (see top) |
| G.GU | ✅ | `Player.vr()`, `vrWithGod`, `techFor` | |
| G.OBATALA | ✅ | `buildMonuments` | |
| G.ATETE | ✅ | `RitualSolver` capacity 2 | second marker stacked, turned |
| G.TSUIGOAB | ✅ | `RitualSolver` | repeats allowed, superseded goods still barred |
| G.ANANSI | ✅ | `priceOf` | |
| G.QAMATA | ✅ | `raiseOne` | every player's hub fees to the Qamata card once taken |
| G.ENGAI | ✅ | `phase3` | |
| G.XANGO | ✅ | `GOD_DEFS` −2, `rankWinners` | |

## V. Variants

| Rule | Status | Location | Note |
|---|---|---|---|
| V1 | ✅ | `Root.variant` | match option "First play" |

## T. Tables

| Table | Status | Note |
|---|---|---|
| T1 | ✅ | `MAP_PATTERNS`, literal |
| T2 | ✅ | `CRAFTSMAN_DEFS`; wreath and cow counts on the card art cross-footed against it |
| T3 | ✅ | `GOD_DEFS` |
| T4 | ✅ | `SPECIALIST_DEFS` |
| T5 | ✅ | `map-tiles.json`; printed totals asserted at load |
| T6 | ✅ | `MONUMENT_VP` |

## Options not in the rulebook

- **Dziva acts at once** (Q8), off by default.

## Mechanical checks

- `npx tsc --noEmit -p .`: clean.
- No `Math.random`, `Date.now` or module-level game state; the module-level `let`s are render caches.
- Every pick has at least one option on every path: the legal sets are checked before each prompt.
- `render-reads.mjs`: nothing to review.

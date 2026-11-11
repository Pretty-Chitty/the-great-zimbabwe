# The Great Zimbabwe — table plan

Unit: `BASE_SIZE = 1` = one map square. Every size below is in squares.

## 0. State tree

```
Root
├ map: MainBoard                         PANEL "Map"
│  ├ tiles: MapTile[≤9]                  art only: {tileId, gx, gy, rotation}; terrain is copied onto squares at setup
│  ├ squares: Square[W×H]                one per cell of a placed tile: {x, y, printed: land|water|start, printedResource}
│  │   ├ monument: Disc[0..5]            a monument is the stack of discs on its square (level = length)
│  │   ├ resource?: ResourceTile         a shaman's tile (printed resources are part of the square)
│  │   └ used: UsedMarker[0..2]          crosses (2 only with Atete)
│  ├ craftsmen: CraftsmanTile[≤21]      placed craftsmen {kind, x, y, rotation}
│  │   └ shield: Shield                  ownership marker in the owner's colour
│  ├ waterTiles: WaterTile[≤8]           placed water tiles {x, y, rotation}
│  ├ stage: MapStage                     the staging spot beside the map (draws nothing): a new piece waits here to be dragged
│  │   └ used: UsedSupply (GameBagChit)  used markers, unlimited (Q3): each comes off the mat onto its resource
│  └ dropTargets: MapDropTarget[]        invisible, piece-sized outlines for a tile being dragged
├ supply: Supply                         PANEL "Supply"  (laid out like the player aid's craftsman diagram)
│  ├ techStacks: TechStack[7]            the 14 technology cards, cheaper on top (S3)
│  │   └ tiles: CraftsmanTile[3]         unplaced craftsman tiles, stacked on their card (counter)
│  ├ resourcePiles: ResourcePile[4]      unplaced shaman tiles by kind: clay 4, wood 6, ivory 3, diamonds 3
│  └ waterPile: WaterPile                8 water tiles
├ court: Court                           PANEL "Kings"  (the VP / order-of-play board + the plaque queue)
│  ├ vpCubes: Cube[n]                    {playerId, vp}
│  ├ vrDiscs: Disc[n]                    {playerId, vr, stackPos} — stack order breaks ties (C28)
│  ├ orderCubes: Cube[n]                 {playerId, slot}
│  └ queue: Plaque[n(+1)]                every plaque, all game, in this round's queue order; Shadipinyi's first
│      └ cattle: Cattle[]                gifts received this Phase I
├ display: Display                       PANEL "Gods"  (available gods and specialists)
│  ├ gods: GodCard[8]
│  └ specialists: SpecialistCard[5]
├ stock: CattleStock (GameBagChit)       common stock, unlimited (Q3) — hidden holder, no panel
├ box: Box                               the 4 gods removed at setup — hidden holder
├ playerAid: PlayerAid                   DROPDOWN
├ actions: ActionCard[3]                 gallery-only: build / place craftsmen / raise
├ prices: PricePile[3]                   gallery-only: price markers 1 / 2 / 3 (unlimited)
└ players: Player[2..5]                  PANEL per player
   ├ cattle: Cattle[]                    the player's stock (one chit per head; piles with the engine counter)
   ├ discSpark: DiscSpark                monument supply (Q2: 21 levels), a spark, not on the panel
   ├ plaque: Plaque                      a copy of their empire plaque, so the panel is never empty
   ├ god?: GodCard        └ cattle: Cattle[]   (Qamata's hub fees)
   ├ specialists: SpecialistCard[]       └ cattle: Cattle[]   {usedThisTurn}
   └ techs: TechCard[]                   ├ price: PriceMarker (1/2/3)  └ cattle: Cattle[]
```

Derived, never stored: VP (from monuments and craftsmen), VR (from the cards owned, Gu), water areas, range, hub
routes, legal spots. The board keeps rebuildable `_` caches (occupancy grid, water-area ids). The court's markers
store their own `vp` / `vr` / `slot` because a render reads only its own chit, and are synced from one
`court.sync()` called wherever VP, VR or order change.

## 1. Panels

Developer decisions (2026-11-01): technology stacks get their own panel; plaques stay in the Kings queue all game.
Every new piece (first monuments included) waits on a staging mat beside the map and is dragged onto outlined spots
the piece's own size; it can be dragged again or rotated in place until confirmed. Map tiles are data: a blank grid
background with separate chits for water squares (one of seven textures, chosen at setup), printed resources and
starting areas. God and specialist cards are drawn faces over the card art (printed text removed): name and VR in
the top 20%, art in the next 30%, the rules text large in the bottom half, dark, in Finger Paint, no word breaks.
Technology cards keep the printed look, framed, with traced wreaths and cattle. Wooden pieces are solid colour.
Palette from the rulebook cover (`COVER` in `consts.ts`): gold highlights, a rose-plum action bar; violet
(`BOARD_CLICK`) outlines on the cream map squares. The table is a grey felt grain under a tint; each player's panel
under a muted tint of their colour (`TABLE_TINT`).

| Panel | Chit | Holds | Tab icon (cut from its own art) | minW × minH (px) | Camera padding |
|---|---|---|---|---|---|
| Map | `MainBoard` | map tiles and every piece on them | a starting-area square from the start tile | 360 × 360 | 6 |
| Supply | `Supply` | 7 technology stacks with their craftsman tiles; resource and water piles | a craftsman tile (the diamond) | 260 × 300 | 6 |
| Kings | `Court` | VP / VR / order-of-play board; the plaque queue below it | the board's "Scoring" ziggurat | 280 × 300 | 6 |
| Gods | `Display` | the 8 gods in play, the 5 specialists | a god card's figure | 280 × 260 | 6 |
| each player | `Player` | their plaque, god, specialists, technologies | engine default (colour + avatar) | 300 × 180 | top 20 (sparks bar), 6 |

**Sparks** (player bar): VP, VR, cattle in stock, discs left. **Dropdown**: the player aid, live ("Outline of
play"). **Galleries**: the three main actions and the price markers (chits under `Root`, not on the table); the gods,
the specialists, the technologies whose craftsmen can be placed (the card, which names it) and the shaman's resources (their chits stay on the table, the
gallery shows them large for the choice).

## 2. Split tree

Desktop (1440 × 900):

```
+--------------------------------------+------------------------+
|                                      |  Kings                 |
|                                      +------------------------+
|   Map                                |  Supply                |
|                                      |                        |
|                                      +------------------------+
|                                      |  Gods                  |
+-------------------+------------------+------------------------+
|  You              |  Opponents (stacked; tabs when narrow)    |
+-------------------+-------------------------------------------+
```

```
{ direction: optimizePreferHorizontal, collapseOrder: 6, splits: [
    { direction: optimizePreferVertical, collapseOrder: 5, splits: [
        Map            (order 1)
        { direction: optimizePreferHorizontal, collapseOrder: 3, splits: [
            You        (order 100)
            Opponents  { direction: optimizePreferVertical, collapseOrder: 2, order 10.. } ] } ] },
    { direction: optimizePreferVertical, collapseOrder: 4, splits: [
        Kings          (order 20)
        Supply         (order 25)
        Gods           (order 30) ] } ] }
```

Phone (400 × 800): the map on top, everything else folded into one tab group under it, the viewer's own panel
first.

```
+-----------------------+
| Map  (square)         |
|                       |
|                       |
+-----------------------+
| [You][Supply][Kings][Gods][P2]...
|                       |
+-----------------------+
```

Fold order as the window narrows: opponents fold first (2), then You + opponents into tabs (3), then the right
column (4), and finally everything below the map joins one tab group (5).

## 3. Inside each panel

### Map

- **Map tiles** at `(gx·6, gy·6)` in the pattern for the player count (T1), each rotated by `rotation·90°` about
  its centre. 2p: 12×12; 3p/4p/5p: an 18×18 box (3p and 4p have holes).
- **Squares**: an invisible 1×1 click target per cell, exactly over the printed square. Offsets from `(x, y)`.
- **Monuments**: discs stacked on their square (splay 1×1, Ø ~0.7).
- **Craftsman tiles**: 1×2 or 2×2 by kind (T2), centred on the cells they cover, rotated a quarter turn when
  vertical. The owner's shield sits on top.
- **Water tiles**: 1×2, like craftsmen. **Resource tiles**: 1×1 on their square. **Used markers**: a cross on
  the resource's square, offset to a corner (a second one, with Atete, to the opposite corner).
- **Staging mat** (2.6 square, faint): in an empty tile slot touching the map (3 and 4 players), otherwise beside
  the map's right edge. A new piece appears on it.
- **Placing** (monument, craftsman, resource, water): drag the piece from the mat onto an outlined spot the size of
  the piece; drag it again, or Rotate (turns it where it lies), until Done. Every adjustment is zipped. A
  technology card and its VR come over when the craftsman is chosen, before the drag.

### Supply

Laid out like the player aid's craftsman diagram, one row per resource:

```
[clay  ] [Potter       +tiles] [Vessel maker +tiles]
[wood  ] [Wood carver  +tiles] [Sculptor     +tiles]
[ivory ] [Ivory carver +tiles] [Throne maker +tiles]
[diam. ] [Diamond cutter+tiles] [water]
```

Technology cards are landscape 4.3 × 2.8 with their craftsman tiles stacked beside them (engine counter) — a 2×2
tile on the card would cover its title or icons; resource piles 1×1 with counters; gap 0.3. About 15.1 × 12.2.
Choosing a craftsman is a pick from the Craftsmen gallery (or its tile here); it then waits on the staging mat.

### Kings

- **VP board** (art 6.9 × 4.5): VP cubes on 1–40 (two cubes on one space side by side), VR discs stacked on
  their value in stack order, order cubes on 1–5.
- **Plaque queue**: one row under the board, left to right in queue order, Shadipinyi's first (the developer: two
  rows didn't read as an order). Queue plaques are 0.7 of a player's own copy (2.2 × 2.0) so six fit. Gifted cattle
  pile on each plaque, three abreast.

### Gods

- Gods in two rows of four, specialists in a row of five under them; portrait cards 2.8 × 4.3, gap 0.3.
  Taken cards leave; their slots stay where they are (fixed slots, no reflow).

### Player

- Left: a copy of their empire plaque.
- Right: god + specialists in one row (portrait), technologies in a row below (landscape), each with its
  price marker and any cattle paid to it (on the art band, clear of the text).

## 4. Focus per prompt

| Prompt | Focus |
|---|---|
| place the first monument (S11) | Map |
| give a gift or pass (P1) | Kings + own panel |
| play their turn (P2 menu) | own panel + Map |
| choose a god / a specialist | Gods + own panel |
| choose a craftsman to place | Craftsmen gallery of technology cards (own or top of stack); Supply + Map |
| drag it onto the map | Map (piece on the staging mat) |
| set a price | Prices gallery; own panel |
| raise a price | own panel |
| raise a monument: choose goods | Map |
| shaman: choose a resource | Resources gallery; Supply |
| shaman / rain ceremony: drag it | Map |

The cattle spark keeps the purse visible while the Map fills a phone screen.

## Smallest thing that must be read

The digits on the VP board (≈0.5 square) and the cattle count on a price marker (≈0.6 square). At phone width the
Map shows a square at ~22 px.

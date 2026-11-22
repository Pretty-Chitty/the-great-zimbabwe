# The Great Zimbabwe — rules specification

Every line of game logic cites an id from this file. One assertion per id.

**Sources**

- **[RB]** Splotter rulebook, `rules.pdf` (9 pp., English). Page numbers are the printed page numbers.
- **[CARD]** Card faces, read off the component scans in the Tabletop Simulator mods (Steam workshop
  2004889355 and 3648849351), copied to `art-src/tts/`. Card text is quoted in the tables below.
- **[AID]** The player aid "Outline of play" (`art-src/tts/player_aid_outline_of_play.png`).
- **[TRACK]** The VP track board (`art-src/tts/vp_track_board_en.png`).
- **[EP]** Eric Postpischil's condensed rules v1.8 (16 Apr 2023, edp.org). Used only to settle ambiguities in
  [RB]; every use is marked. Where they differ, [RB] wins unless an open question says otherwise.

The rulebook is organised as: Game concepts → Preparing for play → Phases I–IV → The Gods. This file follows it.

---

## O. Outline [RB p.1]

- **O1** 2–5 players. Each player is an African kingdom (empire).
- **O2** The game is played in rounds. A round is four phases: I The Generosity of Kings, II Religion and
  Culture, III Revenues, IV Let Us Compare Mythologies.
- **O3** In Phases I and II players take turns. Phases III and IV need no decisions.
- **O4** Rounds repeat until someone has won (P4).

## C. Game concepts [RB p.2–3]

### The map

- **C1** The map is made of map tiles, each a 6×6 grid of squares [component]. The tiles together form one
  continuous grid. Squares outside the pattern of placed tiles are not part of the map.
- **C2** Each square that isn't water is a *land area*.
- **C3** Land areas are adjacent to up to 8 areas: horizontally, vertically and diagonally.
- **C4** Water squares that are horizontally or vertically adjacent form one *water area*. Squares that touch only
  diagonally are separate water areas. This holds across tile edges.
- **C5** Nothing can be built on water.
- **C6** Some land areas contain a resource: clay, wood, ivory or diamond.
- **C7** The shaman can add resources from a limited supply of resource tiles: clay 4, wood 6, ivory 3, diamonds 3.
- **C8** The start tile shows 6 starting areas.
- **C9** An **empty area** is a land area containing no water, resource, craftsman, starting area or monument.
  A starting area is never empty, even when nobody has built on it ([EP]: "start spaces are not empty").

### Monuments

- **C10** A monument is a stack of one player's discs on one land area. Its *level* is the number of discs.
- **C11** A monument has at most 5 levels.
- **C12** A monument is worth VP by level: **1 / 3 / 7 / 13 / 21** for levels 1–5 [TRACK "Scoring", AID].
  Raising to level 2/3/4/5 therefore gains +2/+4/+6/+8.

### Markers and cattle

- **C13** A *used marker* is placed on a resource to show it has been used and is unavailable to other players
  for the rest of the round.
- **C14** *Ownership markers* (shields) on craftsmen show who owns them.
- **C15** All prices are paid in cattle. Silver cattle are worth 1, gold are worth 3. (Digitally a player's stock
  is an integer.)
- **C16** A payment is made either to the common stock or *to a card*. Cattle paid to a card are placed on it.
  The card's owner can't use them until collecting them in Phase III (P3.1).

### Craftsmen and technology

- **C17** There are 7 craftsman types. Primary: potter, ivory carver, wood carver, diamond cutter. Secondary:
  vessel maker, throne maker, sculptor.
- **C18** There are exactly 3 craftsman tiles of each type, shared by all players.
- **C19** A craftsman tile covers 2 squares (1×2) or 4 squares (2×2), by type (table T2) [RB p.5 "2 or 4 empty
  spaces, depending on the form of the craftsman tile"; component shapes].
- **C20** Each craftsman type has two technology cards. Only a player who owns that type's technology card may
  build that craftsman.
- **C21** The technology card shows the price of the owner's craftsmen of that type. Payments to a craftsman are
  placed on its owner's technology card for that type.

### Specialists and gods

- **C22** There are 5 specialists: shaman, rain ceremony, herd, builder, nomads. A specialist works only when paid,
  and the payment goes on the specialist card.
- **C23** There are 12 gods, of which 8 are in play.
- **C24** Each player may adore at most one god. The choice is final for the rest of the game. Choosing a god
  is optional.

### Victory requirement (VR) and victory points (VP)

- **C25** Each player starts with a VR of 20.
- **C26** Taking a specialist, technology or god card changes the player's VR by the modifier printed on it.
- **C27** A player's VR can never be higher than 40. An action that would raise a player's VR above 40 is not
  allowed.
- **C28** VR markers on the same value are stacked. A marker that moves onto a value goes on top of any markers
  already there, whichever direction it moved ([EP]). Stack order breaks ties in P1.2 and S10.
- **C29** A player scores VP for monuments (C12) and craftsmen (1–3 each, T2). VP can always be recomputed from
  the board, and never goes down.
- **C30** The order-of-play track shows the turn order for Phase II.
- **C31** Each player, and the god Shadipinyi, has an empire plaque. Plaques receive payments in Phase I.

### Transportation range

- **C32** A building, resource or monument is *in range* of another if it is at most **3 steps** away. Steps may
  be horizontal, vertical or diagonal.
- **C33** Steps may cross empty or built-over land areas. Craftsmen and resources do not block or alter range.
- **C34** Each land square is one step, whether empty or not. Each square of a craftsman tile is a separate step
  ([EP]).
- **C35** Each continuous water area counts as only one step, however large: one step in and one step out ([EP]).
- **C36** Range to or from a craftsman counts from any of the squares its tile covers [RB p.6 "within range 3 of
  craftsman tile"].
- **C37** **Hubs.** When determining range *to a craftsman* (not to a resource), you may use hubs. Any monument,
  of any player, can be a hub.
- **C38** If you can reach a hub, you may continue from it as if starting there, to another hub or to the
  craftsman. Any number of hubs may be chained ([EP]).
- **C39** If a path to a craftsman passes through a monument, it must use that monument as a hub.
- **C40** A path to a resource may pass through a monument without using it, since hubs are never used for
  resources ([EP]: "a path to a resource can go through it").
- **C41** When raising monuments, each use of a hub costs 1 cattle, paid to the common stock (or to Qamata,
  G.QAMATA). Using the same hub twice costs 2.
- **C42** When placing craftsmen, hubs are free ([RB p.5] "You do not have to pay for using hubs when building a
  craftsman").

## K. Components and player counts [RB p.1, p.3]

- **K1** 11 map tiles: 1 start tile and 10 others. Their layouts are in T5.
- **K2** Map pattern by player count (T1): 2 players use the start tile and 3 others, 3 players 5 others,
  4 players 6 others, 5 players 8 others.
- **K3** 14 technology cards (T2), 12 god cards (T3), 5 specialist cards (T4).
- **K4** 16 resource tiles: clay 4, wood 6, ivory 3, diamonds 3 (= C7).
- **K5** 8 water tiles, each covering 2 squares (2×1).
- **K6** Price markers in denominations of 1, 2 and 3 cattle.
- **K7** 6 plaques: 5 empire plaques in player colours, and Shadipinyi's.
- **K8** 3 tiles of each craftsman type (= C18).
- **K9** 60 cattle: 30 silver, 30 gold. See Q3.
- **K10** 25 used markers. See Q3.
- **K11** Per player colour: 22 discs (1 VR marker, the rest monument levels), 2 cubes (VP, order of play),
  18 shields. See Q2.
- **K12** Empires and colours: Kilwa red, Zulu green, Mutapa yellow, Lozi black, Mapungubwe white [plaques].

## S. Preparing for play [RB p.3]

- **S1** Place the start tile in the middle of the table. See Q1 for its orientation.
- **S2** Shuffle the other map tiles. Randomly select the number of tiles needed (K2) and place them, each in a
  random orientation (0/90/180/270°), in the pattern for the player count (T1).
- **S3** Sort the technology cards into stacks by type, each with the cheaper card (least VR) on top.
- **S4** All 5 specialist cards are available.
- **S5** Shuffle the 12 god cards and randomly remove 4 from the game. The other 8 are available.
- **S6** All cattle go in the common stock. Water tiles, resource tiles and price markers are in reach.
- **S7** Each player receives their empire plaque and markers.
- **S8** Each player puts their VP cube on "1" of the VP track. (The first monument, S10, is that point.)
- **S9** Each player receives 3 cattle.
- **S10** **Order.** Shuffle the players' VR markers and draw them one at a time, stacking them on VR 20, so that
  the first one drawn is at the bottom.
- **S11** **First monument.** Starting with the player whose VR marker is on top of the stack and going down,
  each player must place one monument on an unoccupied starting area.
- **S12** Play then starts with Phase I.

## P1. Phase I: The Generosity of Kings [RB p.4]

- **P1.1** Clear the slate: remove the order markers from the order-of-play track.
- **P1.2** Order of plaques: the plaques form a queue in descending VR order, highest VR first ("in front",
  "leftmost"). Among players tied on VR, the owner of the lower VR marker in the stack goes first (C28).
- **P1.3** If Shadipinyi is in play, his plaque goes at the front of the queue, before the first player's plaque
  (G.SHADIPINYI). Shadipinyi never bids ([EP]).
- **P1.4** Bidding starts with the owner of the first player plaque and moves along the queue, wrapping around
  and skipping players who have passed. On their turn a player gives a gift or passes.
- **P1.5** The first gift of the phase must be at least 1 cattle.
- **P1.6** Each later gift must be at least 1 cattle more than the previous gift.
- **P1.7** A gift is paid in full immediately, from the player's own stock (except G.ELEGUA). A player can't give
  more than they can pay.
- **P1.8** Passing is always allowed.
- **P1.9** **Paying a gift.** The gift is paid out one cattle at a time over every plaque on the table, in queue
  order: the bidder's own plaque, plaques of players who have passed, and Shadipinyi's plaque all count.
- **P1.10** The first cattle of the phase goes to the first (leftmost) plaque. Each cattle after that goes to the
  next plaque, wrapping from the last plaque back to the first. A new gift continues from the plaque after the
  last one that received cattle.
- **P1.11** A player who passes takes the last open spot on the order-of-play track.
- **P1.12** When all players but one have passed, the remaining player takes the first spot. The phase ends.
- **P1.13** Each player then takes all the cattle on their own plaque into their stock (G.SHADIPINYI for
  Shadipinyi's plaque; Q5 if nobody adores him).
- **P1.14** The order-of-play track gives the turn order for Phase II.

*Worked example [RB p.4], kept as a test.* Queue Kilwa (VR 23), Zulu (21, bottom), Mutapa (21, top). Kilwa
give 2 → Kilwa, Zulu. Zulu give 3 → Mutapa, Kilwa, Zulu. Mutapa pass → 3rd. Kilwa give 5 → Mutapa, Kilwa, Zulu,
Mutapa, Kilwa. Zulu pass → 2nd. Kilwa 1st. Plaques: Kilwa 4, Zulu 3, Mutapa 3.

## P2. Phase II: Religion and Culture [RB p.5–7]

### The turn

- **P2.1** Each player takes one turn, in order of play.
- **P2.2** In a turn the player may do the following, in any order (see Q9):
  (a) choose a god *or* choose a specialist, not both;
  (b) use specialists;
  (c) one of: build a monument, place craftsmen, or raise monuments.
- **P2.3** Each of these is optional; a player may do nothing.

### Choosing a god

- **P2.4** A player who has no god may take the card of an available god (one in play and not taken).
- **P2.5** The player adjusts their VR by the god's modifier (T3). Not allowed if VR would end above 40.
- **P2.6** The god's advantages can be used immediately on choosing it (but see Q8 on Dziva).
- **P2.7** A player can choose only one god in the game, can't change it, and can't add more.

### Choosing a specialist

- **P2.8** A player may take an available specialist card (not owned by anyone) and adjust their VR by its
  modifier (T4). Not allowed if VR would end above 40.
- **P2.9** A player who chooses a specialist must pay and use it that turn.
- **P2.10** A player may own any number of specialists but choose at most one per turn.

### Using a specialist

- **P2.11** To use a specialist, the player places the required cattle on the specialist card. The specialist
  then performs its action.
- **P2.12** A player can only use specialists they own.
- **P2.13** Each specialist can be used only once per turn.
- **SP.SHAMAN** Pay 2 [CARD]. Place one resource tile (ivory, wood, clay or diamond) on an empty area (C9). If
  you pay the shaman you must place a resource. When the tiles of a kind run out, that kind can't be placed; when
  all have run out, the shaman can't be used.
- **SP.RAIN** Pay 3 [CARD]. Place one water tile (2×1) on two adjacent empty areas. If you pay the rain ceremony
  you must place a water tile. When the 8 water tiles have run out, the rain ceremony can't be used.
- **SP.NOMADS** Pay 2 [CARD]. You may ignore zoning (P2.15) for monuments you build this turn. You may pay the
  nomads and not build a monument.
- **SP.HERD** Place 2, 4 or 6 cattle on the herd. In return, the card gets an extra 1, 2 or 3 cattle from the
  common stock. All of it is collected in Phase III. ([CARD]: "May pay 2 cattle to gain 1 cattle from the common
  stock. Use at most three times per turn.")
- **SP.BUILDER** Pay 2 [CARD]. For each craftsman you build this turn after paying, the first two cattle of its
  building price go on the builder card instead of the common stock. You may pay the builder and build nothing.
- **SP.RETURN** Payments to specialists sit on the card and come back to its owner in Phase III (C16, P3.1).

### Building a monument

- **P2.14** Place one new monument of level 1 on an empty area (C9).
- **P2.15** Zoning: the new monument may not be adjacent (horizontally, vertically or diagonally) to any monument
  already on the board, of any player (SP.NOMADS).
- **P2.16** Gain 1 VP for the new monument (C12).
- **P2.17** With Obatala, the action places two monuments (G.OBATALA). Each obeys P2.14–P2.16, and zoning counts
  the first one as already on the board.

### Placing craftsmen

- **P2.18** A player may place any number of craftsmen in the action, each meeting every prerequisite below.
- **P2.19** *Technology.* The player must own the type's technology card. If they don't, they may take the top
  card of that type's stack and adjust their VR by its modifier (Gu: G.GU).
- **P2.20** A player may take more than one technology card in a turn.
- **P2.21** A player may not take a technology card without building at least one of its craftsmen that turn.
- **P2.22** A player may not take a technology card that would put their VR above 40.
- **P2.23** Each technology is available twice. The second card costs more VR. A player may not take the second
  card of a technology they already own.
- **P2.24** *Location.* The craftsman tile covers 2 or 4 empty areas (C9, C19). A 1×2 tile may lie either way.
- **P2.25** The player puts one of their ownership markers on the tile.
- **P2.26** *Input resource.* The craftsman must be in range (no hubs) of at least one resource of its required
  type (T2) that is not in range of any other craftsman of the same type, whoever owns it. Different types never
  conflict, even when they use the same resource (wood carver and sculptor, say).
- **P2.27** The range in P2.26 uses no hubs and may pass through monuments (C40).
- **P2.28** *Only 3 per type.* When all 3 tiles of a type are on the board, no more can be placed.
- **P2.29** *Cost.* The cost on the technology card (T2) is paid to the common stock for each craftsman
  (SP.BUILDER).
- **P2.30** *VP.* Each craftsman scores 1, 2 or 3 VP, the number of laurel wreaths on its card (T2).
- **P2.31** *Secondary craftsmen* must reach at least one primary craftsman of their required type, of any player:
  potter for vessel maker, wood carver for sculptor, ivory carver for throne maker. Reaching may use range alone
  or hubs (C37–C39), and the hubs are free (C42).
- **P2.32** A player may not build the first primary craftsman of a type and its secondary in the same turn. A
  primary of the type must be on the board before the turn starts ([EP]). Another player may build the secondary
  in the same phase.
- **P2.33** A secondary craftsman may use the same resource as the primary it depends on.
- **P2.34** *Setting prices.* For each technology card acquired this turn, the player must set its price to 1, 2
  or 3 cattle.
- **P2.35** *Raising prices.* After a place-craftsmen action, the player may raise any or all prices of their
  previously owned technologies, to 2 or 3. Prices can only be raised, not lowered.
- **P2.36** The place-craftsmen action may be taken just to raise prices, placing no craftsmen.
- **P2.37** Prices can't be raised at any other time (G.DZIVA).

### Raising monuments

- **P2.38** A player may raise one or more of their own monuments.
- **P2.39** Each monument may be raised by only one level per turn. A level 5 monument can't be raised.
- **P2.40** The number of ritual goods required equals the monument's level at the start of the action (1–4).
- **P2.41** The goods must all be different types (G.TSUIGOAB).
- **P2.42** The ritual goods are pottery, ivory carvings, wood carvings and diamonds (primary), and vessels,
  thrones and sculptures (secondary). Each is made by the craftsman of that type.
- **P2.43** As soon as a secondary craftsman of a type is on the board, the corresponding primary good can no
  longer be used for rituals: pottery once a vessel maker exists, wood carvings once a sculptor exists, ivory
  carvings once a throne maker exists. The primary good is still used as input (P2.47).
- **P2.44** *Obtaining goods.* Each good is bought from a craftsman in range of the monument being raised, hubs
  allowed (C37–C39, C41).
- **P2.45** *Price.* The raiser pays the craftsman's price (the price marker on its owner's technology card) from
  their stock, to that technology card. A player using their own craftsman still pays, to their own card
  (G.ANANSI).
- **P2.46** *Resource use.* Each good a craftsman produces uses up one resource of its required type that is in
  range of the craftsman (no hubs; C40) and has no used marker (G.ATETE). Place a used marker on it. A craftsman
  with no such resource can't produce.
- **P2.47** *Secondary goods.* To use a secondary craftsman, the raiser pays it and also provides a primary good:
  they reach and pay a primary craftsman of the corresponding type that is in range of the secondary craftsman,
  hubs allowed and paid for (C41). Both craftsmen use a resource (P2.46).
- **P2.48** A craftsman may produce several goods in one turn, each using its own resource.
- **P2.49** The player gains the VP for the new level (C12).

*Worked example [RB p.7].* The Zulu raise a level 2 monument: ivory carving in range (1 to Kilwa's card); sculpture
via hub (1) from a sculptor (2 to Kilwa's card) whose wood carving comes via the same hub again (1) from the Zulu's
own wood carver (1 to their card), a total of 5. They also raise a level 1 monument with ivory across water (1).
They use two wood and two ivory resources and gain 6 VP.

## P3. Phase III: Revenues [RB p.7]

- **P3.1** All players at once take the cattle on their technology cards, specialists and god into their stock.
- **P3.2** Each player gains cattle equal to the level of their highest monument (1–5). How many monuments they
  have doesn't matter.
- **P3.3** Engai: +2 (G.ENGAI).

## P4. Phase IV: Let Us Compare Mythologies [RB p.7]

- **P4.1** If at least one player has VP equal to or above their VR, the game ends immediately.
- **P4.2** If only one player has, they win.
- **P4.3** If several have, the one who overshoots their VR by the most wins.
- **P4.4** If that is tied, the tied player with the most VP wins.
- **P4.5** If that is tied, the tied player first in order of play wins.
- **P4.6** Xango wins ties (G.XANGO, Q7).
- **P4.7** If nobody has won, remove all used markers from the board and play another round.

## G. The Gods [RB p.7, CARD]

- **G.SHADIPINYI** (VR+4, Phase I) If Shadipinyi is in play, his plaque goes at the front of the queue in Phase I
  and receives cattle like the others. The player who adores him takes its cattle as well as their own.
- **G.ELEGUA** (VR+4, Phase I) In each Phase I, the player may pay up to 3 cattle of their first gift from the
  common stock instead of their own. Anything above that comes from their own stock.
- **G.DZIVA** (VR+2, Phase II) At the beginning of their turn, the player may raise and/or lower the prices on
  all their technology cards, even without a place-craftsmen action. This is the only way to lower prices.
- **G.ESHU** (VR+4, Phase II) During the Eshu player's turn, range is 6 instead of 3, for everything:
  all craftsmen on the board have range 6, hub segments are 6. This can add or remove legal craftsman locations
  (P2.26).
- **G.GU** (VR+4, Phase II) Each technology card costs the player only 1 VR. On choosing Gu, technology already
  owned is rebated to 1 VR each, before Gu's own +4 is added; so Gu may be chosen at VR 40.
- **G.OBATALA** (VR+7, Phase II) The build-a-monument action places two monuments instead of one (P2.17).
- **G.ATETE** (VR+5, Phase II) The player may use each resource a second time, placing a second used marker on it.
- **G.TSUIGOAB** (VR+3, Phase II) When raising a monument of level 2 or more, the goods need not be different.
  Primary goods superseded by a secondary (P2.43) still can't be used.
- **G.ANANSI** (VR+5, Phase II) The player pays only 1 cattle per ritual good bought at a craftsman, whatever its
  price. For a secondary good they still provide the primary good and pay that craftsman 1 as well.
- **G.QAMATA** (VR+2, Phase II, every player) Once Qamata has been taken, every player's hub fees go on the
  Qamata card instead of the common stock ([EP]). Before that, they go to the common stock.
- **G.ENGAI** (VR+5, Phase III) The player gains 2 extra cattle in each revenue phase.
- **G.XANGO** (VR−2, Phase IV) No benefits. Lowers the player's VR by 2. If several players reach their VR in the
  same round, Xango wins ties (Q7).

## V. Variants [RB p.8]

- **V1** First play: remove all specialists and use only 6 gods: Xango, Tsui-Goab, Elegua, Gu, Engai, Obatala.
  (Read as: those six are all in play, with no random removal.)

## T. Data tables

### T1. Map patterns [RB p.3]

`S` start tile, `X` random tile, `.` no tile.

```
2 players      3 players      4 players      5 players
S X            . . X          X X .          X X X
X X            . S X          X S X          X S X
               X X X          . X X          X X X
```

### T2. Technology cards [CARD, AID]

| Type | Primary/secondary | Tile | Resource | Input good | Cost | VP | VR 1st card | VR 2nd card |
|---|---|---|---|---|---|---|---|---|
| Diamond cutter | primary | 2×2 | diamond | — | 10 | 3 | +1 | +2 |
| Ivory carver | primary | 2×2 | ivory | — | 2 | 1 | +2 | +3 |
| Potter | primary | 1×2 | clay | — | 2 | 1 | +3 | +4 |
| Wood carver | primary | 1×2 | wood | — | 2 | 1 | +3 | +4 |
| Vessel maker | secondary | 2×2 | clay | pottery (potter) | 4 | 2 | +3 | +4 |
| Sculptor | secondary | 2×2 | wood | wood carving (wood carver) | 4 | 2 | +3 | +4 |
| Throne maker | secondary | 1×2 | **wood** | ivory carving (ivory carver) | 4 | 2 | +3 | +4 |

Checked against [RB]: Kilwa's ivory carver costs 2 and scores 1; their sculptor adds 3 VR, costs 4, scores 2
(p.6).

### T3. Gods [CARD]

| God | VR | Card text |
|---|---|---|
| Anansi, The Trickster | +5 | Pay only 1 cattle per good bought |
| Atete, Goddess of Fertility | +5 | May use each resource twice |
| Dziva, Who Changes her Mind | +2 | At the beginning of your turn, you may raise/lower prices on your craftsman technology cards |
| Elegua, God of Beginnings | +4 | Each turn, pay up to 3 cattle of your first turn order bid from the common stock |
| Engai, Provider of Cattle | +5 | Additional 2 cattle income each turn |
| Eshu, God of Connections | +4 | Transportation range is 6 |
| Gu, The Master Craftsman | +4 | Every craftsmen technology card costs 1 VR only |
| Obatala, Creator of Mankind | +7 | When building a new monument as your action, you may build two monuments instead of one |
| Qamata, God of Trade | +2 | Anyone using hubs of any colour for transport pays to this card |
| Shadipinyi, God of Drunks | +4 | Take the first cattle in each round of the generosity of kings phase |
| Tsui-Goab, The Shape-Shifter | +3 | You can upgrade monuments with any combination of goods |
| Xango, Lord of Drummers | −2 | Easygoing, no special benefits |

### T4. Specialists [CARD]

| Specialist | VR | Cost | Card text |
|---|---|---|---|
| Builder | +2 | 2 | Pay 2 cattle to activate for this turn. If active, you pay the first two cattle of each newly placed craftsman to this card |
| Herd | +6 | 2/4/6 | May pay 2 cattle to gain 1 cattle from the common stock. Use at most three times per turn |
| Nomads | +1 | 2 | Pay 2 cattle to ignore zoning restrictions when building a new monument |
| Rain Ceremony | +1 | 3 | May place one water tile for 3 cattle |
| Shaman | +3 | 2 | May place one resource for 2 cattle |

### T5. Map tiles [component scans]

`src/data/map-tiles.json`, transcribed from the tile scans and checked by overlay. `.` empty land, `W` water,
`C` clay, `T` wood, `I` ivory, `D` diamond, `S` starting area. Every tile but the start tile has exactly 3
resources. Printed totals: wood 10, clay 10, ivory 7, diamond 5.

### T6. Monument VP and income

| Level | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| VP (C12) | 1 | 3 | 7 | 13 | 21 |
| Goods to raise *from* this level (P2.40) | 1 | 2 | 3 | 4 | — |
| Income if highest (P3.2) | 1 | 2 | 3 | 4 | 5 |

---

## Q. Open questions

Each has a proposed answer, which the port will use unless the developer says otherwise.

- **Q1 Start tile orientation.** [RB] places the start tile "in the middle" and gives only the other tiles a
  random orientation. *Proposal:* rotate the start tile at random as well; the layout is symmetric enough that it
  changes nothing but variety. **Resolved (developer, 2026-11-14):** as proposed.
- **Q2 Monument disc limit.** Each colour has 22 discs; one is the VR marker, leaving 21 monument levels. [RB]
  never says the discs limit building. **Resolved (developer, 2026-11-01):** enforce 21 monument levels per
  player.
- **Q3 Cattle and used markers.** 60 cattle (value 120) and 25 used markers. [RB] never says what happens if they
  run out. **Resolved (developer, 2026-11-01):** both unlimited.
- **Q4 Throne maker's resource.** The throne maker's card shows an ivory carving and a wood icon. The player aid
  shows ivory carving + wood → throne. *Proposal:* the throne maker needs **wood** (T2). **Resolved (developer,
  2026-11-14):** wood, unlike the other secondaries.
- **Q5 Shadipinyi with no adorer.** If Shadipinyi is in play but nobody adores him, his plaque still takes
  cattle (P1.3). *Proposal:* those cattle go back to the common stock at the end of Phase I. **Resolved
  (developer, 2026-11-14):** as proposed.
- **Q6 Elegua's "first gift".** *Proposal:* the Elegua player's own first gift of each Phase I (not the phase's
  first gift). Up to 3 of it comes from the common stock, so Elegua may give up to 3 with an empty stock. **Resolved
  (developer, 2026-11-14):** as proposed.
- **Q7 Xango ties.** [RB]: "should multiple players reach their VR in the same round, Xango wins any ties." Read
  either as (a) Xango wins a tie on overshoot (P4.3), as [EP] reads it, or (b) Xango wins whenever several
  players reach VR together. **Resolved (developer, 2026-11-01):** (a), Xango wins a tie on overshoot.
- **Q8 Dziva on the turn she is chosen.** Gods "can be used immediately upon choosing" (P2.6), but Dziva acts "at
  the beginning of his turn". [EP] treats it as from the next turn on, and suggests immediate use as a house
  rule. **Resolved (developer, 2026-11-01):** a game option. Default: from the next turn on. Option "Dziva acts
  at once": she may also be used right after she is chosen.
- **Q9 Interleaving within a turn.** "In no particular order" (P2.2). *Proposal:* the god/specialist choice and
  specialist uses may come before or after the main action, but not in the middle of it. So the shaman can add a
  resource *before* craftsmen are placed, but not between two placements. **Resolved (developer, 2026-11-01):**
  as proposed.
- **Q10 First-play variant.** Offer V1 as a game option? *Proposal:* yes. **Resolved (developer, 2026-11-14):**
  offered.

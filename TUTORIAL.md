# The Great Zimbabwe — tutorial plan

Agreed with the developer (2026-11-02): the standard game (8 gods, all 5 specialists) for three, you and two bots;
every rule taught over the first rounds, then the same game handed over (`end: "continue"`); the narrator is a
**praise singer of the court**, the keeper of the kingdom's story, who speaks to you as the young ruler whose
empire they will sing about. Warm, measured, never comic; plain words for every rule.

## The lesson

The deal is pinned (`src/tutorial/pins.json`, found by `tutorial:search --objective deal`): you place your first
monument last, Xango and Dziva are in play, and Shadipinyi's plaque leads the gifts. The bots are Robin (Zulu) and
Sam (Mutapa); their moves are recorded and replayed. Each line is a step id.

**The table** — `welcome`, `the-game` (the shape of the game: craftsmen, goods, cattle, monuments; the three parts
of a round), `map` (water, resources, starting areas), `goal` (VP against VR; the Scoring row), `order-track` (the order of play), `vr-up` (cards raise VR,
never past 40), `queue` (the plaques), `supply` (technologies, craftsmen, resource and water tiles, shown in galleries), `gods` (12 gods, 8 drawn at random; one power each, a price in VR, one god for the game; their powers wait
until the game is known), `specialists-intro` (all 5 in every game; paid when used), `your-panel` (plaque, cattle, discs).

**First monuments** — `others-first` (Robin and Sam), `first-monument` (drag yours from the mat), `first-done`,
`first-confirm`.

**Round 1** — `gifts` (how gifts work), `give` (you give 1), `give-confirm`, `others-gifts` (both pass), `order`
(you move first; plaques emptied). `turn-menu`, `choose-god` (Xango), `god-vr` (your VR falls by 2), `take-action` (Place Craftsmen),
`choose-tech` (the Potter's card), `tech-vr` (your VR rises by 3), `range` (steps; a lake is one step), `drag-craftsman`, `craftsman-done`, `set-price` (2), `turn-confirm`.
`sam-1` (Shadipinyi, an ivory carver at 3), `robin-1` (raises with Sam's carving: cattle onto Sam's card; Qamata),
`revenue` (cards' cattle home, income by highest monument, the end check).

**Round 2** — `gifts-2` (Sam opens; you cannot beat it and pass, taking the last place), `sam-2` (raises with his own
carving; takes and pays the Builder), `build` / `drag-monument` / `build-done` / `build-confirm` (your second
monument; zoning), `robin-2` (builds), `revenue-2`.

**Round 3** — `gifts-3` (you pass again; Sam wins), `sam-3` (a Vessel Maker that must buy your pottery; pottery no
longer a ritual good; a Wood Carver; the Builder's refund), `robin-3`, `raise` / `mark` / `raise-confirm` (your
monument to level 2 with Sam's wood carving; a used marker), `rituals` (more goods per level, all different; hubs;
secondary goods; free hubs when placing), then how each god and specialist changes the game, one card at a time
in a full-screen gallery: `gods-2` (the gods not met in play), `specialists`.

**The end** — `round-end` (used markers off), `the-end` (the end condition, the tie-breaks, prices only rise, Dziva),
`aid` (the Outline of play), `handover` (`end: "continue"`).

## Coverage

| rule | how | where |
|---|---|---|
| O1 | skip | the table is set for three; the player count is the host's choice |
| O2, O3 | shown | the-game, gifts, turn-menu, revenue |
| O4 | shown | round-end |
| C1, C2, C6 | explained | map |
| C32, C33, C34, C35 | explained | range |
| C3, C4, C5, C36 | explained | rituals |
| C7 | explained | supply |
| C8 | shown | first-monument |
| C9 | explained | drag-craftsman |
| C10, C11 | explained | rituals |
| C12 | explained | raise-confirm |
| C13 | shown | mark |
| C14 | shown | drag-craftsman |
| C15, C16 | shown | robin-1 |
| C17, C18 | explained | supply |
| C19 | shown | drag-craftsman |
| C20, C21 | shown | choose-tech |
| C22 | explained | specialists-intro |
| C23, C24 | explained | gods |
| C25, C26, C27 | explained | vr-up |
| C28 | explained | gifts-2 |
| C29 | explained | goal |
| C30 | shown | order |
| C31 | explained | queue |
| C37, C38, C39, C40, C41, C42 | explained | rituals |
| K1, K2 | skip | the map is dealt by the game |
| K3, K4, K5, K6, K7, K8, K9, K10, K11, K12 | skip | component counts the game keeps; what runs out is said where it matters (supply, gods) |
| S1, S2, S3, S6, S7, S8, S9, S10 | skip | setup the game does |
| S4 | explained | specialists-intro |
| S5 | explained | gods |
| S11 | shown | first-monument |
| S12 | shown | gifts |
| P1.1, P1.2, P1.3 | explained | gifts-2 |
| P1.4, P1.5, P1.6, P1.9, P1.10 | shown | give |
| P1.7, P1.8, P1.11 | shown | gifts-2 |
| P1.12 | shown | order |
| P1.13, P1.14 | shown | gifts-3 |
| P2.1, P2.2, P2.3 | explained | turn-menu |
| P2.4, P2.5, P2.6, P2.7 | shown | choose-god |
| P2.8, P2.9, P2.10, P2.11, P2.12, P2.13 | shown | sam-2 |
| SP.BUILDER | shown | sam-3 |
| SP.SHAMAN, SP.RAIN, SP.NOMADS, SP.HERD | explained | specialists |
| SP.RETURN | shown | revenue-2 |
| P2.14, P2.15, P2.16 | shown | drag-monument |
| P2.17 | explained | gods-2 |
| P2.18, P2.19, P2.20, P2.21, P2.22, P2.23 | explained | choose-tech |
| P2.24, P2.25, P2.26, P2.27, P2.28 | explained | drag-craftsman |
| P2.29, P2.30 | shown | craftsman-done |
| P2.31, P2.32, P2.33 | shown | sam-3 |
| P2.34 | shown | set-price |
| P2.35, P2.36, P2.37 | explained | set-price |
| P2.38, P2.39, P2.40, P2.44 | shown | raise |
| P2.45 | shown | robin-1 |
| P2.41, P2.42, P2.47, P2.48 | explained | rituals |
| P2.43 | explained | sam-3 |
| P2.46 | shown | mark |
| P2.49 | shown | raise-confirm |
| P3.1, P3.2, P3.3 | shown | revenue |
| P4.1, P4.7 | shown | round-end |
| P4.2, P4.3, P4.4, P4.5, P4.6 | explained | the-end |
| G.XANGO | shown | choose-god |
| G.SHADIPINYI | shown | order (your gift on his plaque, no follower), sam-1 |
| G.QAMATA | shown | robin-1 (taken), rituals (hub fees) |
| G.ELEGUA, G.DZIVA, G.OBATALA, G.ATETE, G.TSUIGOAB | explained | gods-2 |
| G.ESHU, G.GU, G.ANANSI, G.ENGAI | skip | not among this deal's eight gods; each card's power is read on it (long press), as the gods step says |
| V1 | skip | a match option, not part of the standard game |

## Pieces

Every piece and printed area a rule depends on, and the step that introduces it (rings it while saying what it is).

| piece | step |
|---|---|
| map tiles, water, resources, starting areas | map |
| VP track and VP cubes | goal |
| Scoring row (VP per monument level) | goal |
| VR markers | goal |
| order-of-play track and order cubes | order-track (then gifts, others-gifts, order, gifts-2, gifts-3) |
| god and specialist cards (what they are) | vr-up, gods, specialists-intro; Shadipinyi at the first gifts (order), Xango, Qamata and the Builder where used, the rest in gods-2 and specialists |
| plaques and their queue | queue, gifts |
| technology cards, craftsman tiles, resource tiles, water tiles | supply |
| your plaque, cattle, discs | your-panel |
| the staging spot (a piece waiting beside the land) | first-monument |
| action cards | turn-menu, take-action |
| shields (whose a craftsman is) | craftsman-done |
| price markers | set-price |
| cattle paid onto cards | robin-1 |
| used markers | mark, round-end |
| hubs (monuments in reach) | rituals |


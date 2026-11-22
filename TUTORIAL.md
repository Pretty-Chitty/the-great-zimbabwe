# The Great Zimbabwe — tutorial plan

Agreed with the developer (2026-11-02): the standard game (8 gods, all 5 specialists) for three, you and two bots;
every rule taught over the first rounds, then the same game handed over (`end: "continue"`).

Rewritten (developer, 2026-11-14): no persona. The narrator is a plain teacher: clear, direct, complete normal
sentences, no flourishes or inverted word order. The opening is the goal and the shape of the game only; every
piece is explained the first time it is used, and every ring is the thing the sentence names.

Voice (developer, 2026-11-10): Kokoro **af_heart** on a local Voicebox server (`narrator` in `strings.en.json`),
a take per step, force-aligned with `align.py`. Kokoro mangles two god names, so `pronounce` respells them for the
voice only (Tsui-Goab → "Tsoo-ee Go-ahb", Atete → "Ah-teh-teh"; picked by ear, 2026-11-14); the screen keeps the
printed names. The other names read well as written.

## The lesson

The deal is pinned (`src/tutorial/pins.json`, found by `tutorial:search --objective deal`): you place your first
monument last, Xango and Dziva are in play, and Shadipinyi's plaque leads the gifts. The bots are Robin (Zulu) and
Sam (Mutapa); their moves are recorded and replayed. Each line is a step id.

**The opening** — `goal` (VP on its track against VR on its marker; everyone starts at 20; first to reach it
wins), `how` (discs are monument levels; ritual goods from craftsmen on resources; cattle; cards raise VR).

**First monuments** — `others-first` (Robin and Sam), `first-monument` (drag yours from beside the map),
`first-done`, `first-confirm`, `first-score` (level one is 1 VP; the Scoring row).

**Round 1** — `round` (gifts, turns, revenues), `gifts` (how gifts work; the plaques), `give` (you give 1), `give-confirm`, `others-gifts` (both pass), `order`
(you move first; plaques emptied). `turn-menu`, `choose-god` (the gods; Xango), `god-vr` (your VR falls by 2), `take-action` (Place Craftsmen),
`tech-card` (the potter's card, part by part; three potters shared), `choose-tech`, `tech-vr` (your VR rises by 3; 40 at most), `range` (steps; a lake is one step), `drag-craftsman`, `craftsman-done`, `set-price` (2), `turn-confirm`.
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
| O2, O3 | shown | round, gifts, turn-menu, revenue |
| O4 | shown | round-end |
| C1, C2, C6 | explained | how (resources), range (land and water), drag-monument (empty land) |
| C32, C33, C34, C35 | explained | range |
| C3, C4, C5, C36 | explained | rituals |
| C7 | explained | specialists (the shaman's tiles, while the supply lasts) |
| C8 | shown | first-monument |
| C9 | explained | drag-craftsman |
| C10, C11 | explained | rituals |
| C12 | explained | raise-confirm |
| C13 | shown | robin-1, mark |
| C14 | shown | drag-craftsman |
| C15, C16 | shown | robin-1 |
| C17 | explained | rituals (the seven goods), sam-3 (secondary craftsmen) |
| C18 | explained | tech-card |
| C19 | shown | drag-craftsman |
| C20, C21 | shown | choose-tech |
| C22 | explained | sam-2 |
| C23, C24 | explained | choose-god |
| C25 | explained | goal |
| C26, C27 | explained | choose-god, tech-card, tech-vr |
| C28 | explained | gifts-2 |
| C29 | explained | goal, first-score, craftsman-done |
| C30 | shown | order |
| C31 | explained | gifts, order |
| C37, C38, C39, C40, C41, C42 | explained | rituals |
| K1, K2 | skip | the map is dealt by the game |
| K3, K4, K5, K6, K7, K8, K9, K10, K11, K12 | skip | component counts the game keeps; what runs out is said where it matters (supply, gods) |
| S1, S2, S3, S6, S7, S8, S9, S10 | skip | setup the game does |
| S4 | explained | sam-2 |
| S5 | explained | choose-god |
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
| P4.1, P4.7 | shown | revenue, round-end |
| P4.2, P4.3, P4.4, P4.5, P4.6 | explained | the-end |
| G.XANGO | shown | choose-god |
| G.SHADIPINYI | shown | order (your gift on his plaque, no follower), sam-1 |
| G.QAMATA | shown | robin-1 (taken), rituals (hub fees) |
| G.ELEGUA, G.DZIVA, G.OBATALA, G.ATETE, G.TSUIGOAB | explained | gods-2 |
| G.ESHU, G.GU, G.ANANSI, G.ENGAI | skip | not among this deal's eight gods; each card's power is read on it (press and hold), as the specialists step says |
| V1 | skip | a match option, not part of the standard game |

## Pieces

Every piece and printed area a rule depends on, and the step that introduces it (rings it while saying what it is).

| piece | step |
|---|---|
| resources, water, starting areas | how, range, others-first |
| VP track and VP cubes | goal, first-score |
| Scoring row (VP per monument level) | first-score |
| VR markers | goal (then god-vr, tech-vr) |
| your discs (monument levels) | how |
| your cattle | how, gifts |
| order-of-play track and order cubes | round (then others-gifts, order, turn-menu, gifts-2, gifts-3) |
| plaques and their queue | gifts, give, order, gifts-2 |
| god cards | order (Shadipinyi), choose-god; Qamata in robin-1; the rest in gods-2 |
| specialist cards | sam-2 (the Builder); the rest in specialists |
| technology cards (resource, good, VR, cost, wreaths) and craftsman tiles | tech-card |
| the staging spot (a piece waiting beside the map) | first-monument |
| action cards | turn-menu, take-action |
| shields (whose a craftsman is) | craftsman-done |
| price markers | set-price |
| cattle paid onto cards | robin-1 |
| used markers | mark, round-end |
| hubs (monuments in reach) | rituals |


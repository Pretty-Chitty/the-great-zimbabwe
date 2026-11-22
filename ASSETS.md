# The Great Zimbabwe — assets

Every shipped image is built by `scripts/art/build_art.py` from the Tabletop Simulator mods' scans in `art-src/tts/`
(Steam workshop 2004889355 and 3648849351; decode a save with `scripts/bson2json.py`). The script cuts into
`art-build/`, then empties each sprite folder and copies only what its manifest names. Built total: ~1.8 MB.

| Family | Count | Kind | Source | Status |
|---|---|---|---|---|
| map tile grid (blank 6×6) | 3 variants | file, composed | 36 real blank cells per variant from the 11 tile scans, margins blended | have |
| map tiles' contents | data | **data** | `src/data/map-tiles.json`, transcribed from the scans, checked by overlay | have |
| water squares | 7 variants | file | the painted inside of water cells from 7 tiles; one chosen per square at setup | have |
| starting area | 1 | file | the cleanest of the start tile's 6 | have |
| resources (printed and shaman) | 4 | file | the mod's resource tile scans | have |
| rain-ceremony water tile | 1 | file | mod scan (1×2) | have |
| craftsman tiles | 7 | file | mod scans (1×2 and 2×2) | have |
| god and specialist cards | 17 | hybrid | art from the card scans with the printed text inpainted out; name, VR and rules text drawn by `CardFace` | have |
| technology cards | 7 | hybrid | one art per technology at 1.5× (text removed, the good's panel moved clear of the title); name and VR drawn by `TechFace` | have |
| wreaths and cattle on the technology cards | 2 | traced vector | every printed copy on the sheets aligned, median-averaged and traced into `src/geometry/cardIcons.ts`; counts asserted against `consts.ts`; also drawn in the player aid | have |
| card data (VR, cost, VP, text) | — | **data** | `src/consts.ts`, read off the card scans and the player aid | have |
| VP / order board | 1 | file | mod scan; spaces detected into `src/geometry/vpBoard.ts` | have |
| empire plaques | 5 + Shadipinyi | file | mod scans (English) | have |
| price markers | 3 | file | mod scans; shown in the Prices gallery, never stocked on the table (unlimited) | have |
| discs, cubes | — | geometry + colour | colours sampled from the shield scans | have |
| shields, used markers, cattle | — | traced outline, solid colour | traced from the mod's token images into `src/geometry/shapes.ts` | have |
| panel tab icons | 2 cut + 2 reused | file | the board's ziggurat, Gu's figure; start square; diamond cutter tile | have |
| fonts | 2 | package | `@fontsource/finger-paint` (card text, titles, the aid's headings); Quicksand for the interface | have |
| table | 1 | file | a photographed wood top, ambientCG Wood049 (CC0, `art-src/cc0/`), its grain greyed (`build_table`) and tinted per panel from `TABLE_TINT`, so it reads as stained wood; plain repeats (it tiles seamlessly). The developer asked for "an actual table, or dirt": Ground103 (CC0 dry earth) is in `art-src/cc0/` as the alternative | have |
| box art, screenshot | 2 | file | `static/boxArt.jpg` from BGG id 111341 (600 px); `static/screenshot.jpg` a capture of the port | have |

Not used: the mod's 8000-px lighting glows, its audio, its generic card back.

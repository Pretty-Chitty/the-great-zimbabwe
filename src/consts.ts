import mapTilesJson from "./data/map-tiles.json";
import { sampledColours } from "./geometry/shapes";

/** One map square. Every size on the table is measured in squares. */
export const BASE_SIZE = 1;

// ---------------------------------------------------------------- resources and goods (RULES C6, C7, T2)

export const RESOURCES = ["clay", "wood", "ivory", "diamond"] as const;
export type ResourceKind = (typeof RESOURCES)[number];

/** The shaman's resource tiles (C7, K4). */
export const RESOURCE_SUPPLY: Record<ResourceKind, number> = { clay: 4, wood: 6, ivory: 3, diamond: 3 };

export const RESOURCE_NAME: Record<ResourceKind, string> = { clay: "clay", wood: "wood", ivory: "ivory", diamond: "diamonds" };

// ---------------------------------------------------------------- craftsmen and technology cards (T2)

export const CRAFTSMEN = [
  "potter",
  "woodCarver",
  "ivoryCarver",
  "diamondCutter",
  "vesselMaker",
  "sculptor",
  "throneMaker",
] as const;
export type CraftsmanKind = (typeof CRAFTSMEN)[number];

export interface CraftsmanDef {
  kind: CraftsmanKind;
  name: string;
  /** The ritual good it makes (P2.42). */
  good: string;
  primary: boolean;
  /** Footprint in squares, before turning (C19). */
  w: 1 | 2;
  h: 2;
  resource: ResourceKind;
  /** A secondary craftsman's input: the primary craftsman whose good it needs (P2.31, P2.47). */
  input?: CraftsmanKind;
  /** Building cost in cattle (P2.29). */
  cost: number;
  /** Laurel wreaths: VP per craftsman (P2.30). */
  vp: number;
  /** VR modifier of the first (cheaper) and second card (P2.19, P2.23). */
  vr: [number, number];
}

/** Read off the technology cards (art-src/tts/sheet_technology_10x7.png) and the player aid's craftsman diagram. */
export const CRAFTSMAN_DEFS: readonly CraftsmanDef[] = [
  { kind: "potter", name: "Potter", good: "pottery", primary: true, w: 1, h: 2, resource: "clay", cost: 2, vp: 1, vr: [3, 4] },
  { kind: "woodCarver", name: "Wood Carver", good: "wood carving", primary: true, w: 1, h: 2, resource: "wood", cost: 2, vp: 1, vr: [3, 4] },
  { kind: "ivoryCarver", name: "Ivory Carver", good: "ivory carving", primary: true, w: 2, h: 2, resource: "ivory", cost: 2, vp: 1, vr: [2, 3] },
  { kind: "diamondCutter", name: "Diamond Cutter", good: "cut diamond", primary: true, w: 2, h: 2, resource: "diamond", cost: 10, vp: 3, vr: [1, 2] },
  { kind: "vesselMaker", name: "Vessel Maker", good: "vessel", primary: false, w: 2, h: 2, resource: "clay", input: "potter", cost: 4, vp: 2, vr: [3, 4] },
  { kind: "sculptor", name: "Sculptor", good: "sculpture", primary: false, w: 2, h: 2, resource: "wood", input: "woodCarver", cost: 4, vp: 2, vr: [3, 4] },
  // RULES Q4: the throne maker needs wood (card icon, player aid)
  { kind: "throneMaker", name: "Throne Maker", good: "throne", primary: false, w: 1, h: 2, resource: "wood", input: "ivoryCarver", cost: 4, vp: 2, vr: [3, 4] },
];

export const CRAFTSMAN: Record<CraftsmanKind, CraftsmanDef> = Object.fromEntries(
  CRAFTSMAN_DEFS.map((d) => [d.kind, d]),
) as Record<CraftsmanKind, CraftsmanDef>;

/** C18: three tiles of each type. */
export const CRAFTSMEN_PER_KIND = 3;

// ---------------------------------------------------------------- gods (T3) and specialists (T4)

export const GODS = [
  "anansi",
  "atete",
  "dziva",
  "elegua",
  "engai",
  "eshu",
  "gu",
  "obatala",
  "qamata",
  "shadipinyi",
  "tsuiGoab",
  "xango",
] as const;
export type GodId = (typeof GODS)[number];

export interface GodDef {
  id: GodId;
  name: string;
  epithet: string;
  vr: number;
  /** The phase the god acts in, as the rulebook lists it. */
  phase: string;
  /** What the card face prints: our own wording, short enough to set at twice the printed size. */
  text: string;
}

export const GOD_DEFS: readonly GodDef[] = [
  { id: "anansi", name: "Anansi", epithet: "The Trickster", vr: 5, phase: "II", text: "Pay only 1 cattle for each ritual good you buy" },
  { id: "atete", name: "Atete", epithet: "Goddess of Fertility", vr: 5, phase: "II", text: "You may use each resource twice" },
  { id: "dziva", name: "Dziva", epithet: "Who Changes her Mind", vr: 2, phase: "II", text: "At the start of your turn, raise or lower your prices" },
  { id: "elegua", name: "Elegua", epithet: "God of Beginnings", vr: 4, phase: "I", text: "Up to 3 cattle of your first gift come from the common stock" },
  { id: "engai", name: "Engai", epithet: "Provider of Cattle", vr: 5, phase: "III", text: "2 more cattle income every round" },
  { id: "eshu", name: "Eshu", epithet: "God of Connections", vr: 4, phase: "II", text: "On your turn, transportation range is 6" },
  { id: "gu", name: "Gu", epithet: "The Master Craftsman", vr: 4, phase: "II", text: "Every technology card costs you only 1 VR" },
  { id: "obatala", name: "Obatala", epithet: "Creator of Mankind", vr: 7, phase: "II", text: "Build two new monuments instead of one" },
  { id: "qamata", name: "Qamata", epithet: "God of Trade", vr: 2, phase: "II", text: "Everyone's hub fees are paid to this card" },
  { id: "shadipinyi", name: "Shadipinyi", epithet: "God of Drunks", vr: 4, phase: "I", text: "His plaque leads the gifts; you take its cattle too" },
  { id: "tsuiGoab", name: "Tsui-Goab", epithet: "The Shape-Shifter", vr: 3, phase: "II", text: "Raise monuments with any combination of goods" },
  { id: "xango", name: "Xango", epithet: "Lord of Drummers", vr: -2, phase: "IV", text: "No special benefits. Wins ties" },
];

export const GOD: Record<GodId, GodDef> = Object.fromEntries(GOD_DEFS.map((d) => [d.id, d])) as Record<GodId, GodDef>;

export const SPECIALISTS = ["shaman", "rainCeremony", "nomads", "herd", "builder"] as const;
export type SpecialistId = (typeof SPECIALISTS)[number];

export interface SpecialistDef {
  id: SpecialistId;
  name: string;
  vr: number;
  /** Cattle paid to the card to use it; the herd takes 2, 4 or 6. */
  cost: number;
  text: string;
}

export const SPECIALIST_DEFS: readonly SpecialistDef[] = [
  { id: "shaman", name: "Shaman", vr: 3, cost: 2, text: "Pay 2: place a resource tile" },
  { id: "rainCeremony", name: "Rain Ceremony", vr: 1, cost: 3, text: "Pay 3: place a water tile" },
  { id: "nomads", name: "Nomads", vr: 1, cost: 2, text: "Pay 2: build new monuments next to others this turn" },
  { id: "herd", name: "Herd", vr: 6, cost: 2, text: "Pay 2, 4 or 6: the card gains 1, 2 or 3 more" },
  { id: "builder", name: "Builder", vr: 2, cost: 2, text: "Pay 2: the first 2 cattle of each craftsman you build go on this card" },
];

export const SPECIALIST: Record<SpecialistId, SpecialistDef> = Object.fromEntries(
  SPECIALIST_DEFS.map((d) => [d.id, d]),
) as Record<SpecialistId, SpecialistDef>;

/** S5: four gods are removed at random. */
export const GODS_IN_PLAY = 8;

/** V1, the first-play variant: no specialists, and these six gods. */
export const FIRST_PLAY_GODS: readonly GodId[] = ["xango", "tsuiGoab", "elegua", "gu", "engai", "obatala"];

// ---------------------------------------------------------------- VR, VP, monuments (C12, C25, C27, T6)

export const START_VR = 20;
export const MAX_VR = 40;
export const START_CATTLE = 3;
export const WATER_TILES = 8;
export const MAX_MONUMENT_LEVEL = 5;
/** Q2: 22 discs per colour, one of them the VR marker. */
export const MONUMENT_DISCS = 21;
/** C12: VP of a monument by level (index = level). */
export const MONUMENT_VP = [0, 1, 3, 7, 13, 21] as const;

// ---------------------------------------------------------------- the map (K1, K2, T1, T5)

export type Terrain = "land" | "water" | "start";
export interface TileDef {
  id: number;
  start?: boolean;
  /** Six rows of six: "." land, "W" water, "S" starting area, "C" clay, "T" wood, "I" ivory, "D" diamond. */
  rows: string[];
}

export const MAP_TILES: readonly TileDef[] = (mapTilesJson as { tiles: TileDef[] }).tiles;
export const TILE_SIZE = 6;

export const RESOURCE_LETTER: Record<string, ResourceKind> = { C: "clay", T: "wood", I: "ivory", D: "diamond" };

/** T1: the map pattern by player count. S is the start tile; X a random tile. */
export const MAP_PATTERNS: Record<number, string[]> = {
  2: ["SX", "XX"],
  3: ["..X", ".SX", "XXX"],
  4: ["XX.", "XSX", ".XX"],
  5: ["XXX", "XSX", "XXX"],
};

/** Water squares draw one of these textures, chosen at setup. */
export const WATER_VARIANTS = 7;
/** Blank grid backgrounds a map tile can draw. */
export const GRID_BACKGROUNDS = 3;

// ---------------------------------------------------------------- players and colours

export const PLAYER_COLOURS = ["red", "green", "yellow", "black", "white"] as const;
export type PlayerColour = (typeof PLAYER_COLOURS)[number];

export const EMPIRE: Record<PlayerColour, string> = {
  red: "Kilwa",
  green: "Zulu",
  yellow: "Mutapa",
  black: "Lozi",
  white: "Mapungubwe",
};

/** The wood of each colour, sampled from the shield scans. */
export const WOOD: Record<PlayerColour, string> = {
  red: sampledColours.red,
  green: sampledColours.green,
  yellow: sampledColours.yellow,
  black: "#26222a", // the scan's #0c0a0e reads as a hole; lifted a little so the disc keeps its shape
  white: sampledColours.white,
};

export const CATTLE_SILVER = "#c9c9cf";
export const CATTLE_GOLD = sampledColours.cattleGold;
export const USED_WOOD = sampledColours.usedWood;

/** The palette of the rulebook cover: its gold title, the dusk's rose and plum, the near-black edges. */
export const COVER = {
  gold: "#f2b230",
  ink: "#21141c",
  plum: "#3d2a36",
  rose: "#5a2c3d",
} as const;

/** The table under each panel: the cover's dusk plum on shared panels; on a player's own panel their colour, taken
 *  well down in saturation and brightness so it tints rather than shouts. */
export const TABLE_TINT: Record<PlayerColour | "shared", string> = {
  shared: COVER.plum,
  red: "#5c3030",
  green: "#2f4a37",
  yellow: "#6a5a2c",
  black: "#252327",
  white: "#6f6a62",
};

/** The one outline colour that means "you can click this": the cover's gold (warmer than the yellow player's wood). */
export const CLICK_COLOR = COVER.gold;
/** On the map the gold vanishes into the cream squares: map pieces and spots outline in violet instead. */
export const BOARD_CLICK = "#9c27b0";

/** Finger Paint (one weight, 400): a painted hand for card titles and text. */
export const FONT_TITLE = "'Finger Paint', serif";
export const FONT_BODY = "'Finger Paint', serif";

/** Where each god's or specialist's figure sits on its art (fraction of the card's height): the card face shows a
 *  band of the art centred here. */
export const ART_FOCUS: Record<GodId | SpecialistId, number> = {
  anansi: 0.6,
  atete: 0.3,
  dziva: 0.5,
  elegua: 0.54,
  engai: 0.44,
  eshu: 0.46,
  gu: 0.38,
  obatala: 0.52,
  qamata: 0.6,
  shadipinyi: 0.66,
  tsuiGoab: 0.46,
  xango: 0.5,
  builder: 0.66,
  herd: 0.6,
  nomads: 0.68,
  rainCeremony: 0.6,
  shaman: 0.44,
};

// ---------------------------------------------------------------- load-time checks against the component list

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error(`consts: ${msg}`);
}

assert(CRAFTSMAN_DEFS.length === 7 && new Set(CRAFTSMAN_DEFS.map((d) => d.kind)).size === 7, "7 craftsman types (C17)");
assert(CRAFTSMAN_DEFS.filter((d) => d.primary).length === 4, "4 primary craftsmen (C17)");
assert(CRAFTSMAN_DEFS.every((d) => d.primary === !d.input), "a secondary craftsman names its input");
assert(CRAFTSMAN_DEFS.every((d) => !d.input || CRAFTSMAN[d.input].primary), "inputs are primary craftsmen");
assert(GOD_DEFS.length === 12 && SPECIALIST_DEFS.length === 5, "12 gods, 5 specialists (K3)");
assert(MAP_TILES.length === 11 && MAP_TILES.filter((t) => t.start).length === 1, "11 map tiles, 1 start tile (K1)");
for (const t of MAP_TILES) {
  assert(t.rows.length === 6 && t.rows.every((r) => /^[.WSCTID]{6}$/.test(r)), `tile ${t.id} is 6x6`);
  const resources = t.rows.join("").replace(/[^CTID]/g, "").length;
  assert(t.start ? t.rows.join("").split("S").length - 1 === 6 : resources === 3, `tile ${t.id} contents`);
}
for (const [n, rows] of Object.entries(MAP_PATTERNS)) {
  const cells = rows.join("");
  const tiles = { 2: 3, 3: 5, 4: 6, 5: 8 }[Number(n)];
  assert(cells.split("S").length - 1 === 1 && cells.split("X").length - 1 === tiles, `pattern for ${n} (K2)`);
}

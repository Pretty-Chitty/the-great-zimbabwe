/** Every image the game draws, keyed by game data. The maps are exhaustive Records, so a new kind without art fails
 *  the build instead of drawing a grey slab. */
import type { ImageSpec } from "@pretty-chitty/core";
import * as map from "./assets/map";
import * as craftsmen from "./assets/craftsmen";
import * as cards from "./assets/cards";
import * as boards from "./assets/boards";
import * as tokens from "./assets/tokens";
import * as tabs from "./assets/tabs";
import type { CraftsmanKind, GodId, PlayerColour, ResourceKind, SpecialistId } from "./consts";

export const gridArt: ImageSpec[] = [map.bgA, map.bgB, map.bgC];
export const waterArt: ImageSpec[] = [map.water0, map.water1, map.water2, map.water3, map.water4, map.water5, map.water6];
export const startArt = map.start;
export const rainWaterArt = map.rainWater;

export const resourceArt: Record<ResourceKind, ImageSpec> = {
  clay: map.clay,
  wood: map.wood,
  ivory: map.ivory,
  diamond: map.diamond,
};

export const craftsmanArt: Record<CraftsmanKind, ImageSpec> = {
  potter: craftsmen.potter,
  woodCarver: craftsmen.woodCarver,
  ivoryCarver: craftsmen.ivoryCarver,
  diamondCutter: craftsmen.diamondCutter,
  vesselMaker: craftsmen.vesselMaker,
  sculptor: craftsmen.sculptor,
  throneMaker: craftsmen.throneMaker,
};

export const techArt: Record<CraftsmanKind, ImageSpec> = {
  potter: cards.techPotter,
  woodCarver: cards.techWoodCarver,
  ivoryCarver: cards.techIvoryCarver,
  diamondCutter: cards.techDiamondCutter,
  vesselMaker: cards.techVesselMaker,
  sculptor: cards.techSculptor,
  throneMaker: cards.techThroneMaker,
};

export const godArt: Record<GodId, ImageSpec> = {
  anansi: cards.godAnansi,
  atete: cards.godAtete,
  dziva: cards.godDziva,
  elegua: cards.godElegua,
  engai: cards.godEngai,
  eshu: cards.godEshu,
  gu: cards.godGu,
  obatala: cards.godObatala,
  qamata: cards.godQamata,
  shadipinyi: cards.godShadipinyi,
  tsuiGoab: cards.godTsuiGoab,
  xango: cards.godXango,
};

export const specialistArt: Record<SpecialistId, ImageSpec> = {
  shaman: cards.specShaman,
  rainCeremony: cards.specRainCeremony,
  nomads: cards.specNomads,
  herd: cards.specHerd,
  builder: cards.specBuilder,
};

export const plaqueArt: Record<PlayerColour | "shadipinyi", ImageSpec> = {
  red: boards.plaqueRed,
  green: boards.plaqueGreen,
  yellow: boards.plaqueYellow,
  black: boards.plaqueBlack,
  white: boards.plaqueWhite,
  shadipinyi: boards.plaqueShadipinyi,
};

export const vpBoardArt = boards.vpBoard;
export const priceArt: Record<1 | 2 | 3, ImageSpec> = { 1: tokens.price1, 2: tokens.price2, 3: tokens.price3 };
export const tabArt = { kings: tabs.tabKings, gods: tabs.tabGods };

/** A horizontal band of an image, `top` and `height` as fractions of its height (both sheets' bounds are cut). */
export function cropY(image: ImageSpec, top: number, height: number): ImageSpec {
  const cut = <B extends { y: number; height: number }>(b: B): B => ({
    ...b,
    y: b.y + Math.round(b.height * top),
    height: Math.round(b.height * height),
  });
  return {
    ...image,
    primary: { ...image.primary, bounds: cut(image.primary.bounds) },
    micro: image.micro && { ...image.micro, bounds: cut(image.micro.bounds) },
  };
}

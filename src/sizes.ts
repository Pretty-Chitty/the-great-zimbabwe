import { vpBoardPx } from "./geometry/vpBoard";

/** Sizes of the components, in map squares. The map's printed square (69 px of an 83 px cell on the scans) and
 *  the cards' own aspect (761 x 500) are measured; the rest are proportioned against the square. */
export const SQUARE_INNER = 69 / 83;
export const SQUARE_RADIUS = 11 / 83;

export const TILE_THICK = 0.08; // map tiles, the VP board, plaques
export const TOKEN_THICK = 0.05; // craftsman, resource, water and price tiles

export const CARD_LONG = 4.3;
export const CARD_SHORT = CARD_LONG * (500 / 761);
export const CARD_GAP = 0.3;

export const DISC_D = 0.62;
export const DISC_H = 0.2;
export const CUBE = 0.26;
export const SHIELD = 0.56; // about a monument disc across, as the box's wooden shields are (0.44 read as a speck)
export const SHIELD_DEPTH = 0.14;
export const USED = 0.64;
export const USED_DEPTH = 0.1;
export const CATTLE = 0.8;
export const CATTLE_DEPTH = 0.12;
export const PRICE = 0.7;

export const PLAQUE_W = 3.1;
export const PLAQUE_H = (PLAQUE_W * 500) / 534;
/** Plaques in the Kings queue are smaller than a player's own copy, so the whole queue fits in one row. */
export const QUEUE_SCALE = 0.7;

export const VPBOARD_W = 9;
export const VPBOARD_H = (VPBOARD_W * vpBoardPx.h) / vpBoardPx.w;
/** Board pixels to the board's own units, centred on the board. */
export function vpBoardPoint([px, py]: [number, number]): { x: number; y: number } {
  return { x: (px / vpBoardPx.w - 0.5) * VPBOARD_W, y: (0.5 - py / vpBoardPx.h) * VPBOARD_H };
}

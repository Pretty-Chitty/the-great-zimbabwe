import React from "react";
import { ParameterizedCanvas, ReactCanvas } from "@pretty-chitty/core";
import { craftsmanArt } from "../art";
import { CARD_DARK, Grain } from "./cardStyle";

const { Layered, Image, Pad, Color, RoundedRect, Raw } = ReactCanvas;

export type MainAction = "build" | "craftsmen" | "raise";

/** Each action's name (under its icon in the inline gallery) and what it does (the full gallery, a long press). */
export const ACTION_TEXT: Record<MainAction, { name: string; text: string }> = {
  build: {
    name: "Build",
    text:
      "Build a monument: place one new monument, a disc of your colour, on an empty square of land that touches no " +
      "other monument, not even at a corner (the Nomads lift that). It costs nothing and is worth 1 VP. Obatala builds two.",
  },
  craftsmen: {
    name: "Craftsmen",
    text:
      "Place craftsmen, as many as you can pay for. Each needs its technology: the first of a kind takes the card from " +
      "the supply, and its VR is added to yours. A craftsman pays its cost in cattle and stands on empty land within 3 " +
      "squares of a resource of its kind that no other craftsman of that kind reaches. Then set the price of each new " +
      "technology, and you may raise your older prices.",
  },
  raise: {
    name: "Raise",
    text:
      "Raise monuments: each of your monuments may rise one level. A monument needs as many ritual goods as its level, " +
      "all different, bought at their prices from craftsmen in reach (3 squares, or further through hubs). Each good " +
      "uses up a resource near its craftsman.",
  },
};

const S = 360;

/** A monument disc in perspective, as on the map; `levels` stacked. */
function discs(levels: number) {
  return (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => {
    const cx = x + w / 2;
    const rx = w * 0.32;
    const ry = rx * 0.42;
    const t = rx * 0.32; // thickness
    const base = y + h / 2 + ((levels - 1) * t) / 2 + t / 2;
    ctx.lineWidth = 5;
    ctx.strokeStyle = "rgba(0,0,0,0.65)";
    for (let i = 0; i < levels; i++) {
      const cy = base - i * t;
      ctx.fillStyle = "#c9a35a";
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI);
      ctx.lineTo(cx - rx, cy - t);
      ctx.ellipse(cx, cy - t, rx, ry, 0, Math.PI, 0, true);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(cx, cy - t, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#e0bd73";
      ctx.fill();
      ctx.stroke();
    }
  };
}

/** One of the three main actions of a turn (P2.2c): its icon on a dark square, for the actions gallery. The name
 *  is the gallery's caption and the rules its summary, so nothing is printed small on the square. */
export class ActionFace extends ParameterizedCanvas {
  width = S;
  height = S;
  action: MainAction = "build";

  render() {
    return (
      <RoundedRect radius={36}>
        <Layered>
          <Color hex={CARD_DARK} />
          <Grain colour={0x8a5a2b} seed={7} keep={0.35} />
          {this.action === "craftsmen" ? (
            <Pad amount={56}>
              <Image image={craftsmanArt.ivoryCarver} />
            </Pad>
          ) : (
            <Raw cb={discs(this.action === "build" ? 1 : 3)} />
          )}
        </Layered>
      </RoundedRect>
    );
  }
}

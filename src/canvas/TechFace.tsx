import React from "react";
import { ParameterizedCanvas, ReactCanvas } from "@pretty-chitty/core";
import { CRAFTSMAN, CraftsmanKind, FONT_TITLE } from "../consts";
import { cropY, techArt } from "../art";
import { cowIcon, techIconLayout, wreathGold, wreathIcon } from "../geometry/cardIcons";
import { CARD_DARK, CARD_VR, drawIcon, titleSize, vrLabel } from "./cardStyle";

const { Layered, Image, Pad, Vertical, Text, Raw, RoundedRect, Spacer } = ReactCanvas;

/** Drawn at 1.2x the print (913 x 600), as CardFace: the art is the print's own pixels, everything over it is drawn crisp. */
const K = 1.2;
const k = (n: number) => Math.round(n * K);
const PRINT_W = 761;
const PRINT_H = 500;
const W = k(PRINT_W);
const H = k(PRINT_H);
const FRAME = k(12);
const INNER_W = W - 2 * FRAME;
const INNER_H = H - 2 * FRAME;
/** The art is cropped top and bottom to the framed card's proportions. */
const SHARE = PRINT_W / (INNER_W / INNER_H) / PRINT_H;
const CROP_TOP = (1 - SHARE) / 2;
/** Wreaths drawn at their printed size, in a row from the first printed centre with a clear gap; cattle a little
 *  larger than printed, on their printed centres (they print further apart). */
const WREATH_SCALE = 1.0;
const WREATH_GAP = 0.16;
const COW_SCALE = 1.06;
const TEXT_LEFT = k(240);
const TEXT_RIGHT = k(20);
const SHADOW = "rgba(0,0,0,0.75)";

/** A technology card as printed: the card's own art (its resource icons and the good), framed like the other cards,
 *  with the name and VR drawn larger where the print has them, and its wreaths (VP) and cattle (cost) drawn from the
 *  traced print icons. The two cards of a type differ only in `copy`. */
export class TechFace extends ParameterizedCanvas {
  width = W;
  height = H;
  kind: CraftsmanKind = "potter";
  copy: 0 | 1 = 0;

  render() {
    const def = CRAFTSMAN[this.kind];
    const layout = techIconLayout[this.kind];
    return (
      <RoundedRect radius={k(28)}>
        <Layered>
          <Raw
            cb={(ctx, x, y, w, h) => {
              ctx.fillStyle = CARD_DARK;
              ctx.fillRect(x, y, w, h);
            }}
          />
          <Pad amount={FRAME}>
            <RoundedRect radius={k(16)}>
              <Layered>
                <Image image={cropY(techArt[this.kind], CROP_TOP, SHARE)} fill />
                <Raw
                  cb={(ctx, x, y, w, h) => {
                    // deepen the print's own dark corner under the title
                    const g = ctx.createRadialGradient(x + w, y, 0, x + w, y, w * 0.45);
                    g.addColorStop(0, "rgba(12,7,3,0.6)");
                    g.addColorStop(0.7, "rgba(12,7,3,0.2)");
                    g.addColorStop(1, "rgba(12,7,3,0)");
                    ctx.fillStyle = g;
                    ctx.fillRect(x, y, w, h);
                    // the printed icons' centres, mapped through the crop
                    const sx = w / PRINT_W;
                    const at = ([px, py]: [number, number]) => [x + px * sx, y + ((py / PRINT_H - CROP_TOP) / SHARE) * h];
                    const wreath = wreathIcon.px * sx * WREATH_SCALE;
                    layout.wreaths.forEach((c, i) => {
                      const [cx, cy] = at(layout.wreaths[0]);
                      drawIcon(ctx, wreathIcon, cx + i * wreath * (1 + WREATH_GAP), cy, wreath, {
                        fill: wreathGold,
                        stroke: "rgba(70,45,0,0.75)",
                        lineWidth: 1.2 * K,
                      });
                    });
                    for (const c of layout.cows) {
                      const [cx, cy] = at(c);
                      drawIcon(ctx, cowIcon, cx, cy, cowIcon.px * sx * COW_SCALE, {
                        fill: "#f8f5ee",
                        shadow: "rgba(0,0,0,0.55)",
                        shadowBlur: 5 * K,
                      });
                    }
                  }}
                />
                <Pad left={TEXT_LEFT} right={TEXT_RIGHT} top={k(4)}>
                  <Vertical>
                    <Text
                      size={k(78)}
                      align="right"
                      fontSize={titleSize(def.name, W - FRAME * 2 - TEXT_LEFT - TEXT_RIGHT, k(62))}
                      fontFamily={FONT_TITLE}
                      fontWeight={400}
                      fill="#ffffff"
                      shadowColor={SHADOW}
                      shadowBlur={k(9)}
                    >
                      {def.name}
                    </Text>
                    <Text
                      size={k(118)}
                      align="right"
                      fontSize={k(98)}
                      fontFamily={FONT_TITLE}
                      fontWeight={400}
                      fill={CARD_VR}
                      shadowColor={SHADOW}
                      shadowBlur={k(10)}
                    >
                      {vrLabel(def.vr[this.copy])}
                    </Text>
                    <Spacer />
                  </Vertical>
                </Pad>
              </Layered>
            </RoundedRect>
          </Pad>
        </Layered>
      </RoundedRect>
    );
  }
}

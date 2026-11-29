import React from "react";
import { ParameterizedCanvas, ReactCanvas } from "@pretty-chitty/core";
import { ART_FOCUS, FONT_BODY, FONT_TITLE, GOD, GodId, SPECIALIST, SpecialistId } from "../consts";
import { cropY, godArt, specialistArt } from "../art";
import { CARD_DARK, CARD_RULE, CARD_TEXT, CARD_VR, Grain, bodySize, seedOf, titleSize, vrLabel } from "./cardStyle";

const { Layered, Image, Pad, Vertical, Horizontal, Text, MultiLineText, Color, RoundedRect } = ReactCanvas;

/** Drawn at 1.2x the print (600 x 917): the art is the print's own pixels, everything over it is drawn crisp. At 1.5x
 *  the 27 card faces (these and TechFace) took ~124 MB of GPU memory, for detail only a long-press on a high-DPI
 *  screen showed; 1.2x is ~79 MB. */
const K = 1.2;
const k = (n: number) => Math.round(n * K);
const W = k(500);
const H = k(764);
const FRAME = k(12);
const RULE = k(3);
// the blocks are measured on the whole card: title to 20%, art to 50%, rules text the bottom half
const TITLE_H = Math.round(H * 0.2) - FRAME;
const ART_H = Math.round(H * 0.5) - Math.round(H * 0.2) - 2 * RULE;
const INNER_W = W - 2 * FRAME;
const VR_W = k(140);

/** A god or specialist card in three blocks: the name, VR and epithet (top 20%); the card's own art cropped to its
 *  figure (the next 30%); the rules text, large, in the bottom half. The dark blocks take the card's own tint. */
export class CardFace extends ParameterizedCanvas {
  width = W;
  height = H;
  card: GodId | SpecialistId = "gu";

  render() {
    const god = GOD[this.card as GodId];
    const spec = SPECIALIST[this.card as SpecialistId];
    const name = god?.name ?? spec.name;
    const sub = god?.epithet ?? "Specialist";
    const vr = god?.vr ?? spec.vr;
    const text = god?.text ?? spec.text;
    const art = god ? godArt[this.card as GodId] : specialistArt[this.card as SpecialistId];
    // the art band keeps the art's proportions: its share of the art's height follows from the band's aspect
    const share = 500 / (INNER_W / ART_H) / 764;
    const top = Math.min(1 - share, Math.max(0, ART_FOCUS[this.card] - share / 2));
    const seed = seedOf(this.card);
    return (
      <RoundedRect radius={k(28)}>
        <Layered>
          <Color hex={CARD_DARK} />
          <Pad amount={FRAME}>
            <RoundedRect radius={k(16)}>
              <Vertical>
                <Layered size={TITLE_H}>
                  <Grain colour={art.color} seed={seed} keep={0.3} />
                  <Pad left={k(20)} right={k(20)} top={k(8)} bottom={k(10)}>
                    <Vertical>
                      <Horizontal size={k(84)}>
                        <Text align="left" fontSize={titleSize(name, INNER_W - k(40) - VR_W, k(62))} fontFamily={FONT_TITLE} fontWeight={400} fill="#ffffff">
                          {name}
                        </Text>
                        <Text size={VR_W} align="right" fontSize={k(50)} fontFamily={FONT_TITLE} fontWeight={400} fill={CARD_VR}>
                          {vrLabel(vr)}
                        </Text>
                      </Horizontal>
                      <Text align="left" fontSize={titleSize(sub, INNER_W - k(40), k(30))} fontFamily={FONT_BODY} fontWeight={400} fill="#e6d2b0">
                        {sub}
                      </Text>
                    </Vertical>
                  </Pad>
                </Layered>
                <Color size={RULE} hex={CARD_RULE} />
                <Image size={ART_H} image={cropY(art, top, share)} fill />
                <Color size={RULE} hex={CARD_RULE} />
                <Layered>
                  <Grain colour={art.color} seed={seed + 1} keep={0.22} />
                  <Pad left={k(26)} right={k(26)} top={k(16)} bottom={k(16)}>
                    <MultiLineText
                      fontSize={k(bodySize(text))}
                      lineHeight={1.08}
                      color={CARD_TEXT}
                      align="center"
                      verticalAlign="middle"
                      fontFamily={FONT_BODY}
                      wordBreak="keep-all"
                    >
                      {text}
                    </MultiLineText>
                  </Pad>
                </Layered>
              </Vertical>
            </RoundedRect>
          </Pad>
        </Layered>
      </RoundedRect>
    );
  }
}

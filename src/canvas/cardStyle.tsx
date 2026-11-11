import React from "react";
import { ReactCanvas } from "@pretty-chitty/core";

const { Raw } = ReactCanvas;

/** The card's border: the cover's dusk plum, a touch lighter than the table, so the card's edge reads. */
export const CARD_DARK = "#4a3040";
export const CARD_RULE = "#c9a35a";
export const CARD_TEXT = "#f3e6cf";
export const CARD_VR = "#f6c35a";

export function vrLabel(vr: number) {
  return vr < 0 ? `VR−${-vr}` : `VR+${vr}`;
}

/** A title that shrinks only when it must: about 0.62 em per character in Finger Paint. */
export function titleSize(text: string, width: number, max: number) {
  return Math.min(max, Math.floor(width / (text.length * 0.62)));
}

/** Rules text sized to its length, so short texts read from across the table. */
export function bodySize(text: string) {
  return text.length <= 36 ? 54 : text.length <= 52 ? 48 : text.length <= 70 ? 44 : 40;
}

/** The art's sampled colour taken most of the way to black: each card's blocks keep its own tint. */
export function shade(colour: number, keep: number) {
  const r = ((colour >> 16) & 255) * keep;
  const g = ((colour >> 8) & 255) * keep;
  const b = (colour & 255) * keep;
  return `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
}

/** A dark block in the card's tint with a fine grain, like the print's grunge (seeded, so a face never shimmers). */
export function Grain({ colour, seed, keep = 0.26 }: { colour: number; seed: number; keep?: number }) {
  return (
    <Raw
      cb={(ctx, x, y, w, h) => {
        const base = shade(colour, keep);
        const g = ctx.createLinearGradient(0, y, 0, y + h);
        g.addColorStop(0, base);
        g.addColorStop(1, shade(colour, keep * 0.7));
        ctx.fillStyle = g;
        ctx.fillRect(x, y, w, h);
        let s = seed * 9301 + 49297;
        const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
        for (let i = 0; i < (w * h) / 90; i++) {
          const light = rnd() < 0.5;
          ctx.fillStyle = light ? `rgba(255,236,200,${0.03 + rnd() * 0.05})` : `rgba(0,0,0,${0.08 + rnd() * 0.12})`;
          ctx.fillRect(x + rnd() * w, y + rnd() * h, 1 + rnd() * 2.5, 1 + rnd() * 2.5);
        }
      }}
    />
  );
}

export const seedOf = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 10007, 7);

export interface IconPaths {
  w: number;
  h: number;
  paths: [number, number][][];
}

/** A traced print icon (normalised: centred, longer side 1, y down) filled at (cx, cy), `size` px on its longer side. */
export function drawIcon(
  ctx: CanvasRenderingContext2D,
  icon: IconPaths,
  cx: number,
  cy: number,
  size: number,
  style: { fill: string; stroke?: string; lineWidth?: number; shadow?: string; shadowBlur?: number },
) {
  ctx.save();
  ctx.beginPath();
  for (const path of icon.paths) {
    path.forEach(([px, py], i) => (i ? ctx.lineTo(cx + px * size, cy + py * size) : ctx.moveTo(cx + px * size, cy + py * size)));
    ctx.closePath();
  }
  if (style.shadow) {
    ctx.shadowColor = style.shadow;
    ctx.shadowBlur = style.shadowBlur ?? 0;
  }
  ctx.fillStyle = style.fill;
  ctx.fill();
  if (style.stroke) {
    ctx.shadowColor = "transparent";
    ctx.strokeStyle = style.stroke;
    ctx.lineWidth = style.lineWidth ?? 1;
    ctx.lineJoin = "round";
    ctx.stroke();
  }
  ctx.restore();
}

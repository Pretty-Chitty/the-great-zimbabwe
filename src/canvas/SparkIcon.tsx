import React from "react";
import { ParameterizedCanvas, ReactCanvas } from "@pretty-chitty/core";
import { CATTLE_SILVER, FONT_TITLE } from "../consts";
import { cattleOutline } from "../geometry/shapes";

const { Layered, Raw, Text } = ReactCanvas;

/** The player bar's icons: a cattle silhouette (stock), a monument disc, or the letters VR. */
export class SparkIcon extends ParameterizedCanvas {
  width = 64;
  height = 64;
  kind: "cattle" | "vr" | "disc" = "cattle";
  colour = "#888888";

  render() {
    if (this.kind === "disc") {
      return (
        <Raw
          cb={(ctx, x, y, w, h) => {
            ctx.fillStyle = this.colour;
            ctx.strokeStyle = "rgba(0,0,0,0.6)";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(x + w / 2, y + h * 0.42, w * 0.38, h * 0.2, 0, 0, Math.PI * 2);
            ctx.rect(x + w * 0.12, y + h * 0.42, w * 0.76, h * 0.16);
            ctx.fill();
            ctx.beginPath();
            ctx.ellipse(x + w / 2, y + h * 0.58, w * 0.38, h * 0.2, 0, 0, Math.PI);
            ctx.fill();
            ctx.stroke();
            ctx.beginPath();
            ctx.ellipse(x + w / 2, y + h * 0.42, w * 0.38, h * 0.2, 0, 0, Math.PI * 2);
            ctx.stroke();
          }}
        />
      );
    }
    if (this.kind === "vr") {
      return (
        <Layered>
          <Text fontSize={34} fontFamily={FONT_TITLE} fill="#ffffff">
            VR
          </Text>
        </Layered>
      );
    }
    return (
      <Raw
        cb={(ctx, x, y, w, h) => {
          ctx.fillStyle = CATTLE_SILVER;
          ctx.beginPath();
          cattleOutline.points.forEach(([px, py], i) => {
            const cx = x + w / 2 + px * w * 0.9;
            const cy = y + h / 2 - py * w * 0.9;
            if (i === 0) ctx.moveTo(cx, cy);
            else ctx.lineTo(cx, cy);
          });
          ctx.closePath();
          ctx.fill();
        }}
      />
    );
  }
}

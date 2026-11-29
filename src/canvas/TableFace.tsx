import React from "react";
import { ParameterizedCanvas, ReactCanvas } from "@pretty-chitty/core";
import { table } from "../assets/environment";

const { Layered, Image, Color } = ReactCanvas;

/** How much of the tint the table shows over its grain (0xa0 / 255). */
export const TABLE_WASH_ALPHA = 0xa0 / 255;

/** The table under each panel: a wooden top's grey grain. The tables share this one untinted texture and take their
 *  colour (TABLE_TINT) in the material (`setupTable`): a tinted copy each was a 1024² texture (5.6 MB) per player.
 *  `wash` tints the canvas itself, for the canvas library viewer. */
export class TableFace extends ParameterizedCanvas {
  width = 1024;
  height = 1024;
  wash = "";

  protected get mipLevels() {
    return 0;
  }

  render() {
    if (!this.wash) return <Image image={table} fill />;
    return (
      <Layered>
        <Image image={table} fill />
        <Color hex={this.wash + Math.round(TABLE_WASH_ALPHA * 255).toString(16)} />
      </Layered>
    );
  }
}

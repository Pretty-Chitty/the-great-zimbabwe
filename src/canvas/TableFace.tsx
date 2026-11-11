import React from "react";
import { ParameterizedCanvas, ReactCanvas } from "@pretty-chitty/core";
import { table } from "../assets/environment";

const { Layered, Image, Color } = ReactCanvas;

/** The table under each panel: a wooden top's grey grain under a colour (TABLE_TINT), so it reads as stained wood
 *  and the colour is exactly the one chosen. */
export class TableFace extends ParameterizedCanvas {
  width = 1024;
  height = 1024;
  wash = "#3d2a36";

  protected get mipLevels() {
    return 0;
  }

  render() {
    return (
      <Layered>
        <Image image={table} fill />
        <Color hex={this.wash + "a0"} />
      </Layered>
    );
  }
}

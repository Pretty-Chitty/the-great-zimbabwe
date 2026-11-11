import { Game, GameResult, Turn, GameTheme, ChitRenderSpec, Light, LightSpec, GameMetaData } from "@pretty-chitty/core";
import "@fontsource/quicksand/400.css";
import "@fontsource/quicksand/700.css";
import "@fontsource/finger-paint/400.css";

import * as ButtonLibrary from "./ButtonLibrary";
import { ChitLibrary } from "./chits/ChitLibrary";
import { CanvasLibrary } from "./canvas/CanvasLibrary";

import { Root } from "./chits/Root";
import { Player } from "./chits/Player";
import { CLICK_COLOR, COVER } from "./consts";
import { ai } from "./ai";
import { RANGES2, W2 } from "./bots/v2";
import { tutorials } from "./tutorial/script";
import { installAutoplay } from "./devAutoplay";
import { phase1 } from "./phases/phase1";
import { phase2 } from "./phases/phase2";
import { phase3 } from "./phases/phase3";
import { phase4, rankWinners } from "./phases/phase4";

import boxArt from "../static/boxArt.jpg";
import screenshot from "../static/screenshot.jpg";

// canvas text is drawn once and cached: start the card fonts loading before any face is drawn
if (typeof document !== "undefined") {
  void document.fonts?.load("400 40px 'Finger Paint'");
}

// the rulebook cover: near-black dusk, gold title, a rose-plum bar
const theme = GameTheme.withDefaults(COVER.ink, COVER.gold);
theme.fontFamily = "Quicksand, sans-serif";
theme.actionBarColor = COVER.rose;
theme.chitHighlightColor = CLICK_COLOR;

export default class GreatZimbabwe implements Game<Player, Root> {
  metadata = {
    name: "The Great Zimbabwe",
    licenseInformation: "",
    implementationNotes:
      "All rules implemented. Cattle and used markers are unlimited; monument discs are limited to 21 per player. Xango wins a tie on overshoot. Specialists may be used before or after the main action, not inside it. Options: the first-play variant (6 set gods, no specialists), and Dziva acting on the turn she is chosen (default: from the next turn).",
    publisher: "Splotter Spellen",
    designer: "Jeroen Doumen, Joris Wiersinga",
    artist: "Ynze Moedt",
    tutorialVideoUrl: "",
    rulesPdfUrl: "",
    purchaseUrl: "",
    publisherUrl: "http://www.splotter.nl",
    repositoryUrl: "",
    description:
      "African kingdoms raise monuments to win cultural dominance. The more power you take from gods, specialists and technologies, the more points you need to win.",
    boxArt,
    screenshot,
  } as GameMetaData;

  chitLibrary = ChitLibrary;
  canvasLibrary = CanvasLibrary;
  buttonLibrary = ButtonLibrary;

  theme = theme;
  ai = ai;
  /** For scripts/tune: the v2 bot's weights and how far each may move. */
  public botTuning = { defaults: W2, ranges: RANGES2 };

  tokenMap = {};
  tutorials = tutorials;

  async run(setup: Turn<GameResult<Player>, Player, Root>, root: Root) {
    installAutoplay(root); // dev only: /demo?autoplay&stopAt=word
    const rng = await setup.takeRng(400);
    root.buildTable(rng);
    await root.placeFirstMonuments(setup);
    // O2, O4: rounds of four phases until someone has won
    for (;;) {
      root.round++;
      await phase1(root, setup);
      await phase2(root, setup);
      phase3(root, setup);
      const winner = phase4(root, setup);
      if (winner) return { winners: [winner] };
      if (root.round >= 60) {
        // a safety stop the rules don't have: a game this long has stalled
        setup.log("The game was stopped after 60 rounds");
        return { winners: [rankWinners(root.players.copy())[0]] };
      }
    }
  }

  renderDefaultRootChit(spec: ChitRenderSpec): void {
    spec.lightSpec = tableLight();
  }
}

/** One key light that casts the shadows and a softer fill that doesn't. The engine's `realistic()` has two equally
 *  strong shadow-casting lights, so each fills the other's shadows in: cattle on a plaque cast almost nothing. */
function tableLight(): LightSpec {
  const spec = new LightSpec();
  spec.ambientIntensity = 0.45;
  spec.shadowOpacity = 0.35;
  const key = new Light();
  key.intensity = 1.6;
  key.angleRadians = Math.PI * (2.75 / 4);
  key.angleElevationRadians = Math.PI * (0.75 / 4); // low enough that a disc's shadow reads
  const fill = new Light();
  fill.intensity = 0.5;
  fill.angleRadians = -Math.PI * (6.6 / 8);
  fill.angleElevationRadians = Math.PI * (1.5 / 4);
  fill.shadow = false;
  spec.lights.push(key, fill);
  return spec;
}

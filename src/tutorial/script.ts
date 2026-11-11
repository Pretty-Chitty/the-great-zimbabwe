/**
 * The tutorial: a standard game for three (you, Robin and Sam), narrated by a praise singer of the court, scripted
 * from the deal through every rule of the game, then handed over. Every bot move is pinned (pins.json, recorded by
 * scripts/tutorial), and the deal is a pinned setup draw, so the table is the same for everyone and the narration
 * can name what happens. The game draws nothing after setup.
 *
 * The plumbing (pins, chit paths, say/narrate/doIt/othersStep/beats/watch, the timeline helpers) is the
 * board-game-port kit's; the selectors, checks and steps are this game's.
 */
import { checks, defineTutorial, ForcedDecision, splitSentences, TutorialSpec, TutorialStep } from "@pretty-chitty/core";
import type { AiOption, Checker, Chit, Cue as CueOf, Focus as FocusOf, TutorialContext } from "@pretty-chitty/core";
import type { Root } from "../chits/Root";
import type { Player } from "../chits/Player";
import type { Square } from "../chits/Square";
import { CRAFTSMAN, GOD, SPECIALIST_DEFS } from "../consts";
import { MapView, monumentSquares } from "../rules";
import pinsJson from "./pins.json";
import en from "./strings.en.json";
import { narration } from "./audio/index";

/**
 * A bot move recorded by the tutorial harness (scripts/tutorial), replayed as a forced move so the
 * bots do exactly what the narration says, whatever the timing. `chit` and `target` are paths
 * (`chitPath`), not ids: chits that exist before the first turn are numbered by walking the tree,
 * and that order differs between builds (the game's webpack/babel build and the harness's esbuild).
 */
export type PinnedMove = { key: string; chit?: string; target?: string; button?: string };

/**
 * Everything random the script relies on, recorded from one headless run and replayed:
 * `setup` — the draws before the first step (the seating shuffle first, then the deal);
 * `steps` — per step, the draws made while it is live; `ai` — per step and bot, every bot move.
 * Regenerate with scripts/tutorial (see its README); never edit by hand.
 */
export type Pins = {
  setup: (number | number[])[];
  steps: { [stepId: string]: (number | number[])[] };
  ai: { [stepId: string]: { [playerId: string]: PinnedMove[] } };
};

/** One locale's texts: step texts (markdown with :tokens:), hints, and how tokens are read aloud. */
type Strings = typeof en;

type Step = TutorialStep<Player, Root>;
type Ctx = TutorialContext<Player, Root>;
type Focus = FocusOf<Player, Root>;
type Cue = CueOf<Player, Root>;

/**
 * Where a chit is, from the root: outlet names, with the index in ordered outlets
 * (`players[1].mat.smallShip`, `players[2].hand.cards[3]`). The same in every build of the game.
 */
export function chitPath(chit: Chit): string {
  const parts: string[] = [];
  for (let c: Chit | undefined = chit; c?.parent; c = c.parent) {
    const outlet = c.parentOutlet;
    if (!outlet) throw new Error(`chit ${c.id} has no outlet: it cannot be pinned by path`);
    const holder = (c.parent as unknown as Record<string, unknown>)[outlet] as { copy?: () => Chit[] } | undefined;
    const index = holder?.copy ? holder.copy().indexOf(c) : -1;
    parts.unshift(index >= 0 ? `${outlet}[${index}]` : outlet);
  }
  return parts.join(".");
}

/** The chit at a `chitPath`, or undefined. */
export function chitAt(root: Root, path: string): Chit | undefined {
  let c: unknown = root;
  for (const part of path.split(".")) {
    const m = /^([^[]+)(?:\[(\d+)\])?$/.exec(part);
    if (!m || !c) return undefined;
    const value = (c as Record<string, unknown>)[m[1]] as { get?: (i: number) => unknown } | undefined;
    c = m[2] !== undefined ? value?.get?.(Number(m[2])) : value;
  }
  return c as Chit | undefined;
}

function forced(moves: PinnedMove[]): ForcedDecision<Player, Root>[] {
  return moves.map((m) => ({
    key: m.key || undefined,
    chit: m.chit ? (root: Root) => chitAt(root, m.chit!) : undefined,
    target: m.target ? (root: Root) => chitAt(root, m.target!) : undefined,
    button: m.button,
  }));
}

// ---------------------------------------------------------------------------------- selectors ---
const robin = (root: Root) => root.players.get(1)!;
const sam = (root: Root) => root.players.get(2)!;
const monumentsOf = (root: Root, p: Player): Square[] =>
  root.map.squares.filter((s) => s.monument.length > 0 && s.monument.get(0).colour === p.colourKey);
const terrain = (kinds: string[]) => (root: Root) => root.map.terrain.filter((t) => kinds.includes(t.kind));
const plaques = (root: Root) => root.court.queue.copy();
const godCard = (god: string) => (root: Root) => root.display.gods.find((g) => g.god === god);
const actionCard = (action: string) => (root: Root) => root.actions.find((a) => a.action === action);
const techTop = (kind: string) => (root: Root) => root.supply.techStacks.find((t) => t.kind === kind)?.cards.last();
const pricePile = (value: number) => (root: Root) => root.prices.find((p) => p.value === value);
const spark = (pick: (me: Player) => { id?: string }) => (_root: Root, me: Player) => `spark:${pick(me).id}`;
// A ring is the box around a chit's own mesh, and a container (the map, a stack, a pile, the display) has none: it
// rings nothing. Ring what the container shows instead.
const mapTiles = (root: Root) => root.map.tiles.copy();
const displayCards = (root: Root) => [...root.display.gods.copy(), ...root.display.available.copy()];
/** The top card of each technology in the supply (primaries, secondaries, or both). */
const techCards = (primary?: boolean) => (root: Root) =>
  root.supply.techStacks.filter((s) => primary === undefined || CRAFTSMAN[s.kind].primary === primary).flatMap((s) => s.cards.copy().slice(-1));
/** The top tile of each pile: the technologies' craftsmen, the shaman's resources, the water. */
const craftsmanPiles = (root: Root) => root.supply.techStacks.flatMap((s) => s.tiles.copy().slice(-1));
const resourcePiles = (root: Root) => root.supply.resourcePiles.flatMap((p) => p.tiles.copy().slice(-1));
const waterPile = (root: Root) => root.supply.waterPile!.tiles.copy().slice(-1);
/** Parts of a technology card, in its bbox units (half-extent 0.5, +y up), measured on the print (761 × 500, framed
 *  and cropped by TechFace): the resource icons top-left (one for a primary, two for a secondary), the good pictured,
 *  the VR beside the name, the cattle (cost) bottom right and the wreaths (VP) bottom left. */
const CARD_PART = {
  icon: { offset: { x: -0.379, y: 0.31 }, scale: { x: 0.16, y: 0.25 } },
  icons2: { offset: { x: -0.372, y: 0.128 }, scale: { x: 0.16, y: 0.62 } },
  picture: { offset: { x: -0.084, y: 0.107 }, scale: { x: 0.42, y: 0.62 } },
  vr: { offset: { x: 0.3, y: 0.19 }, scale: { x: 0.34, y: 0.2 } },
  cattle: { offset: { x: 0.33, y: -0.36 }, scale: { x: 0.3, y: 0.18 } },
  wreaths: { offset: { x: -0.36, y: -0.36 }, scale: { x: 0.2, y: 0.18 } },
};
const onCard = (card: (root: Root) => Chit | undefined, part: { offset: { x: number; y: number }; scale: { x: number; y: number } }) => ({
  chit: card,
  ...part,
});
// ---- range, shown on the dealt map with the game's own range graph (C32–C35) -------------------------------------
/** The land squares within three steps of a square. */
const reachOf = (root: Root, from: Square): Square[] => {
  const g = root.map.graph();
  const squares = root.map.squares.copy();
  const d = g.distances([g.node[g.index(from.x, from.y)!]], 3);
  return squares.filter((sq, k) => sq !== from && sq.terrain !== "water" && d[g.node[k]] > 0);
};
/** Of those, the ones only the water brings in range (more than three squares away as the crow flies). */
const acrossWater = (root: Root, from: Square) =>
  reachOf(root, from).filter((sq) => Math.max(Math.abs(sq.x - from.x), Math.abs(sq.y - from.y)) > 3);
/** The two clay squares the lesson uses: one with no water near (plain range), and the one a lake helps most. */
const rangeExamples = (root: Root) => {
  const clay = root.map.squares.filter((sq) => sq.printed === "clay");
  const scored = clay.map((sq) => ({ sq, far: acrossWater(root, sq).length, all: reachOf(root, sq).length }));
  const plain = [...scored].filter((c) => c.far === 0).sort((a, b) => b.all - a.all)[0]?.sq ?? clay[0];
  const lake = [...scored].sort((a, b) => b.far - a.far)[0]?.sq ?? clay[0];
  return { plain, lake };
};
const plainClay = (root: Root) => rangeExamples(root).plain;
const lakeClay = (root: Root) => rangeExamples(root).lake;
/** The water next to the lake example: every square of the lakes it touches. */
const lakeWater = (root: Root) => {
  const from = lakeClay(root);
  const g = root.map.graph();
  const squares = root.map.squares.copy();
  const near = new Set(g.nb[g.node[g.index(from.x, from.y)!]]);
  return squares.filter((sq, k) => sq.terrain === "water" && near.has(g.node[k]));
};
/** Where the lesson was recorded with the piece: the first place the game offers (what the recording's stand-in for
 *  you took). The bots' pinned moves depend on it (Robin buys from Sam, not from your potter; their monuments keep
 *  clear of yours; Sam's vessel maker reaches your potter), so the lesson pins your placements to it. */
/** Your potter's spot: the first the game offered when the lesson was recorded (top-left square 12, 0). Selected by
 *  position from both target pools, since the targets are pooled and a view a beat behind still holds them as spare.
 *  If a new recording moves it, the check fails on this step. */
const POTTER_SPOT = { x: 12, y: 0 };
const recordedSpot = (root: Root) =>
  [...root.map.dropTargets.copy(), ...root.map.spareTargets.copy()].filter((t) => t.x === POTTER_SPOT.x && t.y === POTTER_SPOT.y);
const recordedSpotShown = (root: Root) => root.map.dropTargets.filter((t) => t.x === POTTER_SPOT.x && t.y === POTTER_SPOT.y);
/** The same for a monument: a first one goes on the first free starting area, a new one on the first legal square. */
const recordedStart = (root: Root) => root.map.squares.filter((sq) => sq.terrain === "start" && sq.monument.length === 0).slice(0, 1);
const recordedBuild = (root: Root, me: Player) => monumentSquares(new MapView(root.map), me.nomadsActive).slice(0, 1);
const sparkOf = (who: (root: Root) => Player, pick: (p: Player) => { id?: string }) => (root: Root) => `spark:${pick(who(root)).id}`;
const cardOf = (who: (root: Root) => Player, kind: string) => (root: Root) => who(root).techs.filter((t) => t.kind === kind);
const cattleOn = (cards: { cattle: { length: number } }[]) => cards.reduce((n, c) => n + c.cattle.length, 0);
const supplyAll = (root: Root) => [...techCards()(root), ...craftsmanPiles(root), ...resourcePiles(root), ...waterPile(root)];
const vpCube = (root: Root, me: Player) => root.court.board!.vpCubes.find((c) => c.colour === me.colourKey)!;
const vrMarker = (root: Root, me: Player) => root.court.board!.vrMarkers.find((c) => c.colour === me.colourKey)!;
const godOf = (who: (root: Root) => Player, god: string) => (root: Root) => who(root).god ?? godCard(god)(root);
const specialistOf = (who: (root: Root) => Player, id: string) => (root: Root) =>
  who(root).specialists.find((s) => s.specialist === id) ?? root.display.available.find((s) => s.specialist === id);
/** The printed order-of-play track on the VP board (its five spaces and title), in the board's bbox units, from the
 *  art's pixel positions (geometry/vpBoard: spaces at x 1491–2492, y ≈ 255 of 2718 × 1781). */
const orderTrack = { chit: (root: Root) => root.court.board!, offset: { x: 0.232, y: 0.362 }, scale: { x: 0.464, y: 0.152 } };
/** The board's Scoring row: the VP of a monument of each level (x 150–1260, y 90–420 px). */
const scoringRow = { chit: (root: Root) => root.court.board!, offset: { x: -0.241, y: 0.357 }, scale: { x: 0.408, y: 0.185 } };
/** Your craftsmen (a shield alone is too small to ring: the panel went full screen for it); before Done, the one
 *  waiting for its shield. */
const myCraftsmen = (root: Root, me: Player) => {
  const mine = root.map.craftsmen.filter((c) => c.shield?.colour === me.colourKey);
  return mine.length ? mine : root.map.craftsmen.filter((c) => !c.shield);
};
const myOrderCube = (root: Root, me: Player) => root.court.board!.orderCubes.find((c) => c.colour === me.colourKey)!;
const shadipinyiPlaque = (root: Root) => root.court.queue.find((q) => q.owner === "shadipinyi");
const craftsmenOf = (who: (root: Root) => Player) => (root: Root) => root.map.craftsmen.filter((c) => c.shield?.colour === who(root).colourKey);
const samWoodCarver = (root: Root) => craftsmenOf(sam)(root).filter((c) => c.kind === "woodCarver");
const samWoodCard = (root: Root) => sam(root).techs.filter((t) => t.kind === "woodCarver");
// every god and specialist card, in the display or taken by a ruler (late in the lesson three gods and the Builder are)
const allGods = (root: Root) => [...root.display.gods.copy(), ...root.players.copy().flatMap((p) => (p.god ? [p.god] : []))];
const anyGod = (god: string) => (root: Root) => allGods(root).find((g) => g.god === god);
const allSpecialists = (root: Root) => [...root.display.available.copy(), ...root.players.copy().flatMap((p) => p.specialists.copy())];
const anySpecialist = (id: string) => (root: Root) => allSpecialists(root).find((s) => s.specialist === id);

// ------------------------------------------------------------------------------------- checks ---
const hasButton = (ctx: Ctx, label: string) => !!ctx.prompt?.buttons.some((b) => b.label.toLowerCase() === label.toLowerCase());

/** The player pressed the engine's Confirm: one was showing during this step and is gone now. */
function confirmed(hint: string): Checker<Player, Root> {
  let seen: string | undefined;
  const check = ((ctx: Ctx) => {
    if (hasButton(ctx, "Confirm")) {
      seen = ctx.prompt!.id;
      return hint;
    }
    return seen !== undefined && ctx.prompt?.id !== seen ? true : hint;
  }) as Checker<Player, Root>;
  // A Confirm already showing when the step starts counts as seen: it can be answered before the
  // check is next read
  check.reset = (ctx) => {
    seen = hasButton(ctx as Ctx, "Confirm") ? ctx.prompt!.id : undefined;
  };
  return check;
}

/** Done once `done` holds, or once the engine stops to ask for a Confirm on the way there (a draw
 *  after a choice): the next step is the Confirm. */
const awaitingConfirm = (done: (root: Root, me: Player) => boolean): Checker<Player, Root> =>
  ((ctx: Ctx) => done(ctx.root, ctx.me) || hasButton(ctx, "Confirm")) as Checker<Player, Root>;

/**
 * The bots' steps wait for what the board shows (a bot's move, a log line), never for the bots'
 * prompts, which you cannot see. While your part of a simultaneous step is open you cannot see theirs
 * at all, so their steps come after yours.
 */

/**
 * What the gallery buttons a step asks the player to tap would open, for headless runs (the
 * harness taps them; in the browser the player does).
 */
export const uiGalleries: { [ui: string]: { of: (root: Root, me: Player) => Chit } } = {
  "button:Gods": { of: (root) => root.display },
};

/**
 * The bots that may move in a step, for recording a run (scripts/tutorial): any other bot waits,
 * Confirms aside. Replays need no list: a bot waits for the step of its next scripted move.
 */
export const stepActors: Record<string, string[]> = {};
/**
 * While a run is recorded (scripts/tutorial), each bot's free choice is steered: the result is added to the
 * option's score, and -Infinity vetoes it. Use it for what the lesson needs the bots not to do (end the period
 * early, take the card you will need); replays follow the pins, so it only shapes what gets recorded.
 */
export type Steer = (c: { step: string; bot: string; option: AiOption; view: Root; me: Player }) => number;
export const steer: Steer = () => 0;

/** Cue phrases that no sentence contains (see `beats`). */
export const cueProblems: string[] = [];
/** Steps with no narration recording (see `say`). */
export const narrationProblems: string[] = [];

/** Where a cue falls, as a sentence index (a cue timed in seconds counts as later than any sentence). */
const sentenceOf = (c: Cue) => (typeof c.at === "number" ? Number.MAX_SAFE_INTEGER : c.at.sentence);

// -------------------------------------------------------------------------------------- script ---
function intro(t: Strings, pins: Pins): TutorialSpec<Player, Root> {
  const text = (id: string) => (t.steps as Record<string, string>)[id] ?? `(missing text: ${id})`;
  const hint = (id: string) => (t.hints as Record<string, string>)[id];
  // Narration rendered by scripts/tutorial/audio.mjs (MP3 + exact sentence times). A step without a
  // recording stays silent and is reported by `narrationProblems` (scripts/tutorial `check` fails on it).
  const say = (id: string): Pick<Step, "id" | "text" | "audio" | "sentenceTimes"> => {
    const n = narration[t.locale]?.[id];
    if (!n) narrationProblems.push(`step "${id}" (${t.locale}) has no recording: run scripts/tutorial/audio.mjs`);
    return n ? { id, text: text(id), audio: n.url, sentenceTimes: n.sentenceTimes } : { id, text: text(id) };
  };
  /** A step that waits for the bots: they play, you watch. */
  const othersStep = (id: string, waitFor: Checker<Player, Root>, extra: Partial<Step> = {}): Step => ({
    ...say(id),
    allow: [],
    waitFor,
    hint: { after: 12, text: hint(id) ?? "Robin and Sam are still taking their turns." },
    timeline: "play", // what it waits for only shows once the board has caught up
    ...extra,
  });
  /** A step that asks you to do one thing. */
  const doIt = (id: string, allow: Step["allow"], waitFor: Checker<Player, Root>, extra: Partial<Step> = {}): Step => ({
    ...say(id),
    allow,
    waitFor,
    hint: { after: 8, text: hint(id) ?? "" },
    timeline: "play", // your prompt only shows once the board has caught up
    ...extra,
  });
  /**
   * Highlights that follow the narration, one beat per sentence: each beat starts at the sentence
   * that contains its phrase (the first beat, with phrase "", at the start). Phrases rather than
   * sentence numbers, so editing a text cannot silently shift its highlights; a phrase that is no
   * longer in the text is reported by `cueProblems` (scripts/tutorial `check` fails on it).
   */
  /** The sentence of step `id` that contains `phrase` (see `beats`). */
  const at = (id: string, phrase: string): { sentence: number } => {
    const i = splitSentences(text(id)).findIndex((x) => x.includes(phrase));
    if (i < 0) cueProblems.push(`step "${id}": no sentence contains "${phrase}"`);
    return { sentence: Math.max(0, i) };
  };
  /**
   * When `word` is spoken in step `id` (its `nth` occurrence, 0-based): the second it starts, from
   * the recording's word times, or else its sentence. For cues inside a sentence ("Launch, Advertise…").
   */
  const onWord = (id: string, word: string, nth = 0): number | { sentence: number } => {
    const norm = (w: string) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
    const hits = (narration[t.locale]?.[id]?.words ?? []).filter(([w]) => norm(w) === norm(word));
    if (hits[nth]) return hits[nth][1];
    return at(id, word);
  };
  const beats = (id: string, list: [string, Focus[], Partial<Cue>?][]): Partial<Step> => {
    const sentences = splitSentences(text(id));
    const cues: Cue[] = [];
    let focus: Focus[] | undefined;
    let start: Partial<Cue> = {}; // the first beat's gallery, box…: the step's own
    for (const [phrase, f, extra] of list) {
      if (phrase === "") {
        focus = f;
        start = extra ?? {};
        continue;
      }
      const at = sentences.findIndex((x) => x.includes(phrase));
      if (at < 0) cueProblems.push(`step "${id}": no sentence contains "${phrase}"`);
      // two beats on one sentence: the second replaces the first at once, so the first is never seen
      else if (cues.some((c) => (c.at as { sentence: number }).sentence === at) || (at === 0 && focus))
        cueProblems.push(`step "${id}": "${phrase}" is in the same sentence as another beat (merge them, or use onWord)`);
      else if (at === 0 && !focus && !extra) focus = f;
      else cues.push({ at: { sentence: at }, focus: f, ...extra });
    }
    const { at: _at, focus: _focus, ...own } = start as Cue;
    return { ...(own as Partial<Step>), focus: focus ?? [], cues };
  };
  // Cards and tiles are small on the table: a step about them shows them full screen in a gallery (the inline strip
  // is too small to read), and closes it when it goes back to the board. The gallery is a carousel showing two or
  // three at once, and the overlay scrolls to any ringed item out of view every 400 ms: ring at most ONE item in it
  // at a time (several chase each other back and forth). A group is shown as exactly those items, unringed.
  // The box moves to the top-left corner, clear of the cards: the carousel leaves the top band free.
  const show = (items: (root: Root, me: Player) => Chit | Chit[] | undefined): Partial<Cue> => ({
    gallery: { items: items as never, mode: "fullscreen" },
    box: { anchor: "top-left" },
  });
  const close: Partial<Cue> = { gallery: "close" };
  // No step pauses the bots: each waits for the step that scripts its next move (pins), and their
  // Confirms go through whenever they come, so a turn can end behind any step.
  const narrate = (id: string, extra: Partial<Step> = {}): Step => ({ ...say(id), ...extra });
  // ---- the board's timeline: show each thing while it is said ------------------------------------
  // The board plays the game one moment at a time; a step or a beat can play it up to a moment and
  // hold it there (`timeline`), so a bot's move is on screen, and ringed, while the singer tells it. Checks read the board as shown.
  /**
   * A log line the board has shown since the step (or the timeline command) began. Not for a bot's
   * last move before another player's part: a moment shows the latest line written before it, so
   * that line is replaced by the next part's first one and never shows (use `since`).
   */
  const logged = (re: RegExp) => checks.logged<Player, Root>(re);
  /** `done(before, now)` holds for a value read on the board, `before` read when the step (or the
   *  timeline command) began */
  const since = <T,>(read: (root: Root, me: Player) => T, done: (before: T, now: T) => boolean): Checker<Player, Root> => {
    let before: T | undefined;
    const check = ((ctx: Ctx) => before !== undefined && done(before, read(ctx.root, ctx.me))) as Checker<Player, Root>;
    check.reset = (ctx) => {
      before = read(ctx.root, ctx.me);
    };
    return check;
  };
  const grew = (read: (root: Root, me: Player) => number) => since(read, (b, n) => n > b);
  // The moments a bot's step ends on. Absolute (not "grew since"): a beat can fire before the board
  // has reached the step's earlier hold, and the step's last hold must still land on its end.
  /** Play the board on to the first moment that passes `check`, and hold it there */
  const upTo = (check: Checker<Player, Root>) => ({ timeline: { until: check } });
  /** Hold the board on the moment showing as the step starts (a paced step's first beat). */
  const hold = { timeline: "hold" as const };
  /**
   * A bot's part of the turn, watched as it happens: the board plays its moves and holds on the last
   * one (`last`) while the narration explains them. Only that bot moves meanwhile (`stepActors`:
   * recorded, its moves are pinned to this step, and a replay holds the others until their own).
   */
  const watch = (id: string, bot: "p1" | "p2", last: Checker<Player, Root>, extra: Partial<Step> = {}): Step => {
    stepActors[id] = [bot];
    const step = othersStep(id, last, { ...upTo(last), ...extra });
    // Whatever order the beats fire in, the board must end up on the moment the step waits for
    const commands = [step.timeline, ...(step.cues ?? []).map((c) => c.timeline)].filter(Boolean);
    const final = commands[commands.length - 1] as { until?: unknown } | undefined;
    if (final?.until !== last) cueProblems.push(`step "${id}": its last timeline command must play the board up to the moment it waits for`);
    return step;
  };
  const confirm = (id: string, extra: Partial<Step> = {}): Step =>
    doIt(id, { button: "Confirm" }, confirmed(hint(id) ?? "Tap Confirm."), { focus: [{ arrow: { ui: "button:Confirm" } }], box: { anchor: "top-right" }, ...extra });

  // ------------------------------------------------------------------------------ the checks
  /** Robin and Sam have built (and confirmed) their first monuments: your own prompt is up. */
  const othersFirst = ((ctx: Ctx) =>
    monumentsOf(ctx.root, robin(ctx.root)).length > 0 && monumentsOf(ctx.root, sam(ctx.root)).length > 0 && !!ctx.prompt
      ? true
      : "Robin and Sam are building their first monuments.") as Checker<Player, Root>;
  /** Your first monument is on a starting area (it can still be moved until Done). */
  const myFirstDown = checks.state<Player, Root>((root, me) => monumentsOf(root, me).length > 0);
  /** Sam's turn is over: the next turn of the phase (Robin's) has begun. */
  const samPlaced = checks.state<Player, Root>((root) => root.turnSerial >= 3 && root.map.craftsmen.some((c) => c.shield?.colour === sam(root).colourKey));
  // Sam's first turn, moment by moment
  const samHasGod = checks.state<Player, Root>((root) => !!sam(root).god);
  const samCarverDown = checks.state<Player, Root>((root) => root.map.craftsmen.some((c) => c.kind === "ivoryCarver"));
  const samCarverPaid = checks.state<Player, Root>((root) => root.map.craftsmen.some((c) => c.kind === "ivoryCarver" && !!c.shield));
  // Robin's first turn
  const robinPaidSam = checks.state<Player, Root>((root) => cattleOn(cardOf(sam, "ivoryCarver")(root)) >= 3);
  const robinLevel2 = checks.state<Player, Root>((root) => monumentsOf(root, robin(root)).some((m) => m.monument.length >= 2));
  // the first revenues
  // (Robin's three are off Sam's card, after Robin raised: only the revenue empties it)
  const samCollected = checks.state<Player, Root>(
    (root) => monumentsOf(root, robin(root)).some((m) => m.monument.length >= 2) && cattleOn(cardOf(sam, "ivoryCarver")(root)) === 0,
  );
  // round 2: the gifts, Sam's turn, Robin's build, the revenues
  const robinPassed2 = checks.state<Player, Root>((root) => root.round >= 2 && root.lastGift >= 1 && robin(root).orderSlot > 0);
  const samPaidOwn = checks.state<Player, Root>((root) => root.round >= 2 && cattleOn(cardOf(sam, "ivoryCarver")(root)) >= 3);
  const samLevel2 = checks.state<Player, Root>((root) => monumentsOf(root, sam(root)).some((m) => m.monument.length >= 2));
  const robinBuilt2 = checks.state<Player, Root>((root) => monumentsOf(root, robin(root)).length >= 2);
  const builderEmptied = checks.state<Player, Root>((root) => root.round >= 2 && sam(root).specialists.some((x) => x.specialist === "builder" && x.cattle.length === 0) && cattleOn(cardOf(sam, "ivoryCarver")(root)) === 0);
  // round 3: the gifts, Sam's turn
  const giftsTo2 = checks.state<Player, Root>((root) => root.round >= 3 && root.lastGift >= 2);
  const youPassed3 = checks.state<Player, Root>((root, me) => root.round >= 3 && me.orderSlot > 0);
  const samFirst3 = checks.state<Player, Root>((root) => root.round >= 3 && sam(root).orderSlot === 1);
  const vesselDown = checks.state<Player, Root>((root) => root.map.craftsmen.some((c) => c.kind === "vesselMaker"));
  /** Sam's is the first wood carver on the map (yours is a potter). */
  const samWoodDown = checks.state<Player, Root>((root) => root.map.craftsmen.some((c) => c.kind === "woodCarver"));
  /** Robin has raised a monument and chosen a god (his first turn). */
  const robinRaised = checks.state<Player, Root>((root) => monumentsOf(root, robin(root)).some((m) => m.monument.length >= 2) && !!robin(root).god);
  /** This round's order of play is set (Phase II has begun). */
  const orderSet = checks.state<Player, Root>((root, me) => root.turnSerial >= 4 || (root.round >= 2 && me.orderSlot > 0 && root.players.every((p) => p.orderSlot > 0)));
  /** Sam has taken and paid the Builder (his second turn). */
  const samBuilder = checks.state<Player, Root>((root) => sam(root).specialists.some((x) => x.specialist === "builder" && x.cattle.length > 0));
  /** The n-th Phase II turn of the game has begun (three a round: rounds 1, 2, 3 start at turns 1, 4, 7), or, with
   *  `started` false, the turn before it is over and the next round's gifts are under way. */
  const turnAt = (n: number, started = true) =>
    checks.state<Player, Root>((root) => (started ? root.turnSerial >= n : root.turnSerial >= n - 1 && root.round >= Math.ceil(n / 3)));
  const samTurn3Over = turnAt(8);
  /** Round n has begun. */
  const roundAt = (n: number) => checks.state<Player, Root>((root) => root.round >= n);
  /** Your prompt says this (the next part of an action has begun). Read `message`, a getter: JSON.stringify skips it,
   *  so on the browser's live prompt (unlike the harness's deserialized one) the text was missing and the step hung. */
  const promptText = (ctx: Ctx): string => {
    if (!ctx.prompt) return "";
    let json = "";
    try {
      json = JSON.stringify(ctx.prompt);
    } catch {
      // a live prompt can hold cycles
    }
    return `${ctx.prompt.message ?? ""} ${json}`;
  };
  const prompted = (re: RegExp): Checker<Player, Root> => ((ctx: Ctx) => (re.test(promptText(ctx)) ? true : "")) as Checker<Player, Root>;
  /** It is your move again (the bots have answered). */
  const myPrompt = (hint: string): Checker<Player, Root> => ((ctx: Ctx) => (ctx.prompt ? true : hint)) as Checker<Player, Root>;

  const steps: Step[] = [
    // ------------------------------------------------------------------------- the table
    narrate("welcome", { box: { anchor: "center" }, focus: [{ ring: mapTiles, reveal: true }] }),
    narrate(
      "the-game",
      beats("the-game", [
        ["", [{ ring: terrain(["clay", "wood", "ivory", "diamond"]), separate: true, dim: true, zoom: false }]],
        ["buy those goods", [{ arrow: { ui: spark((me) => me.cattle) } }]],
        ["bring fame", [{ ring: (root) => root.court.board!, reveal: true }]],
        ["three parts", [{ ring: plaques, separate: true }]],
      ]),
    ),
    narrate(
      "map",
      beats("map", [
        // water and resources lie all over the land: one box round them all would be the whole map, so each square
        // is ringed on its own and the rest dimmed (dim on every beat, so it stays steady through the step)
        ["", [{ ring: mapTiles, reveal: true, dim: true }]],
        ["water", [{ ring: terrain(["water"]), separate: true, dim: true, zoom: false }]],
        ["Clay, wood, ivory", [{ ring: terrain(["clay", "wood", "ivory", "diamond"]), separate: true, dim: true, zoom: false }]],
        ["starting areas", [{ ring: terrain(["start"]), separate: true, arrow: true, dim: true }]],
      ]),
    ),
    narrate(
      "goal",
      beats("goal", [
        ["", [{ ring: (root) => root.court.board!, reveal: true }]],
        ["victory points", [{ ring: vpCube, arrow: true }]],
        ["monuments earn", [{ ring: scoringRow }]],
        ["victory requirement", [{ ring: vrMarker, arrow: true }]],
        ["Everyone begins", [{ ring: (root) => root.court.board!.vrMarkers.copy() }]],
        ["first ruler", [{ ring: vpCube, arrow: true }, { ring: vrMarker, arrow: true }]],
      ]),
    ),
    narrate(
      "order-track",
      beats("order-track", [
        ["", [{ ring: orderTrack, arrow: true }]],
        ["a cube shows", [{ ring: (root) => root.court.board!.orderCubes.copy(), separate: true }]],
      ]),
    ),
    narrate("queue", { focus: [{ ring: plaques, separate: true, reveal: true }] }),
    // one craft in full (the wood carver and its sculptor, each part of the card ringed as it is named), then the rest
    narrate(
      "supply",
      beats("supply", [
        ["", [{ ring: supplyAll, reveal: true }]],
        ["Take the wood carver", [{ ring: techTop("woodCarver") }], show(techTop("woodCarver"))],
        ["It works wood", [{ ring: onCard(techTop("woodCarver"), CARD_PART.icon), arrow: true }]],
        ["the mask pictured", [{ ring: onCard(techTop("woodCarver"), CARD_PART.picture) }]],
        ["beside its name", [{ ring: onCard(techTop("woodCarver"), CARD_PART.vr), arrow: true }]],
        ["costs the cattle", [{ ring: onCard(techTop("woodCarver"), CARD_PART.cattle), arrow: true }]],
        ["for each wreath", [{ ring: onCard(techTop("woodCarver"), CARD_PART.wreaths), arrow: true }]],
        ["The sculptor refines", [{ ring: techTop("sculptor") }], show((root) => [techTop("woodCarver")(root)!, techTop("sculptor")(root)!])],
        ["as well as wood", [{ ring: onCard(techTop("sculptor"), CARD_PART.icons2), arrow: true }]],
        ["Every craft works", [], show(techCards())],
        ["Beside each card", [], show(craftsmanPiles)],
        ["resource tiles", [], show((root) => [...resourcePiles(root), ...waterPile(root)])],
      ]),
    ),
    // the idea of the gods, then of the specialists, each shown full screen; what each one does comes once the game
    // is known (gods-2, specialists)
    narrate("gods", beats("gods", [["", [], show((root) => root.display.gods.copy())]])),
    narrate("specialists-intro", beats("specialists-intro", [["", [], show((root) => root.display.available.copy())]])),
    narrate(
      "vr-up",
      beats("vr-up", [
        ["", [{ ring: displayCards, reveal: true }]],
        ["technology", [{ ring: techCards(), reveal: true }]],
        ["forty", [{ ring: (root) => root.court.board!, reveal: true }]],
      ]),
    ),
    narrate(
      "your-panel",
      beats("your-panel", [
        ["", [{ ring: (_root, me) => me.plaque!, reveal: true }], close],
        ["cattle", [{ arrow: { ui: spark((me) => me.cattle) } }]],
        ["discs", [{ arrow: { ui: spark((me) => me.discSpark) } }]],
      ]),
    ),
    othersStep("others-first", othersFirst, { focus: [{ ring: terrain(["start"]), separate: true }] }),
    doIt("first-monument", { key: "firstMonument.drag", target: recordedStart }, myFirstDown, {
      ...beats("first-monument", [
        ["", [{ ring: (root) => root.map.stage, arrow: true }]],
        ["any free starting area", [{ ring: terrain(["start"]), separate: true }]],
        ["the ringed one", [{ ring: recordedStart, arrow: true }]],
      ]),
    }),
    doIt("first-done", { key: "firstMonument.confirm" }, awaitingConfirm(() => false), { focus: [{ arrow: { ui: "button:Done" } }] }),
    confirm("first-confirm"),

    // ------------------------------------------------------------------------- round 1: gifts
    narrate(
      "gifts",
      beats("gifts", [
        ["", [{ ring: plaques, separate: true }]],
        ["order of play is kept", [{ ring: orderTrack, arrow: true }]],
        ["A gift must beat", [{ ring: plaques, separate: true }]],
      ]),
    ),
    doIt("give", { key: "bid.give" }, awaitingConfirm(() => false), { focus: [{ arrow: { ui: "prompt" } }] }),
    confirm("give-confirm"),
    othersStep("others-gifts", myPrompt("Robin and Sam are answering your gift."), {
      ...beats("others-gifts", [
        ["", [{ ring: plaques, separate: true }]],
        ["Both pass", [{ ring: orderTrack, arrow: true }]],
      ]),
    }),
    narrate(
      "order",
      beats("order", [
        ["", [{ ring: orderTrack }, { ring: myOrderCube, arrow: true }]],
        ["Then each ruler takes", [{ ring: plaques, separate: true }]],
        ["the front plaque", [{ ring: shadipinyiPlaque, arrow: true }]],
        ["god of drunks", [{ ring: godCard("shadipinyi"), arrow: true }]],
        ["No one adores him", [{ ring: shadipinyiPlaque, arrow: true }]],
      ]),
    ),

    // ------------------------------------------------------------------------- round 1: your turn
    narrate(
      "turn-menu",
      beats("turn-menu", [
        ["", [{ ring: orderTrack, arrow: true }]],
        ["a god or a specialist", [{ arrow: { ui: "button:Gods" } }, { arrow: { ui: "button:Specialists" } }]],
        ["one action", [{ arrow: { ui: "button:Actions" } }]],
        ["galleries", [{ arrow: { ui: "button:Gods" } }, { arrow: { ui: "button:Actions" } }]],
      ]),
    ),
    doIt("choose-god", { key: "turn.god", chit: godCard("xango") }, checks.state((_root, me) => me.god?.god === "xango"), {
      focus: [{ ring: godCard("xango"), arrow: true }],
    }),
    // what the card just did to your VR: the marker on the track, and the counter
    narrate("god-vr", { focus: [{ ring: vrMarker, arrow: true }, { arrow: { ui: spark((me) => me.vrSpark) } }] }),
    doIt("take-action", { key: "turn.action", chit: actionCard("craftsmen") }, prompted(/choose a craftsman/), {
      focus: [{ ring: actionCard("craftsmen"), arrow: true }],
    }),
    doIt("choose-tech", { key: "place.tile", chit: techTop("potter") }, checks.state((root) => !!root.map.stage.piece), {
      focus: [{ ring: techTop("potter"), arrow: true }],
    }),
    narrate("tech-vr", { focus: [{ ring: vrMarker, arrow: true }, { arrow: { ui: spark((me) => me.vrSpark) } }] }),
    // range (C32–C35) before the first placement that depends on it: water is one step however wide
    // range on this map: a clay square's reach, then one beside a lake reaching across it (each square ringed)
    narrate(
      "range",
      beats("range", [
        ["", [{ ring: terrain(["clay"]), separate: true, dim: true, zoom: false }]],
        ["A step is one square", [{ ring: plainClay, arrow: true, dim: true, zoom: false }]],
        [
          "Take this clay",
          [
            { ring: plainClay, arrow: true, dim: true, zoom: false },
            { ring: (root) => reachOf(root, plainClay(root)), separate: true, dim: true, zoom: false },
          ],
        ],
        ["Water is different", [{ ring: lakeClay, arrow: true, dim: true, zoom: false }, { ring: lakeWater, separate: true, dim: true, zoom: false }]],
        [
          "reaches straight across",
          [
            { ring: lakeClay, arrow: true, dim: true, zoom: false },
            { ring: (root) => reachOf(root, lakeClay(root)), separate: true, dim: true, zoom: false },
          ],
        ],
      ]),
    ),
    doIt("drag-craftsman", { key: "place.drag", target: recordedSpot }, checks.state((root) => !root.map.stage.piece && root.map.craftsmen.some((c) => !c.shield)), {
      ...beats("drag-craftsman", [
        ["", [{ ring: (root) => root.map.stage, arrow: true }]],
        ["outlined places", [{ ring: (root) => root.map.dropTargets.copy(), separate: true }]],
        ["the ringed place", [{ ring: recordedSpotShown, arrow: true }]],
      ]),
    }),
    doIt("craftsman-done", { key: "place.confirm" }, prompted(/set the price/), {
      ...beats("craftsman-done", [
        ["", [{ arrow: { ui: "button:Rotate" } }]],
        ["Today, press Done", [{ arrow: { ui: "button:Done" } }]],
        ["your shield on it", [{ ring: myCraftsmen, arrow: true }]],
        ["Its cost", [{ arrow: { ui: spark((me) => me.cattle) } }, { ring: vpCube, arrow: true, zoom: false }]],
        ["With no cattle left", [{ arrow: { ui: "button:Done" } }]],
      ]),
    }),
    doIt("set-price", { key: "price.set", chit: pricePile(2) }, awaitingConfirm(() => false), { focus: [{ ring: pricePile(2), arrow: true }] }),
    confirm("turn-confirm"),
    // The bots' turns are played one move at a time: each step holds the board as it starts, and each sentence plays
    // it on to the move it tells, so the move happens while it is said (the developer: "it's not a race")
    watch(
      "sam-1",
      "p2",
      samPlaced,
      beats("sam-1", [
        ["", [{ ring: (root) => sam(root).plaque! }], hold],
        ["He adores Shadipinyi", [{ ring: godOf(sam, "shadipinyi"), arrow: true }], upTo(samHasGod)],
        ["places an ivory carver", [{ ring: (root) => root.map.craftsmen.filter((c) => c.kind === "ivoryCarver"), arrow: true }], upTo(samCarverDown)],
        [
          "Its technology card",
          [{ ring: cardOf(sam, "ivoryCarver"), arrow: true }, { arrow: { ui: sparkOf(sam, (p) => p.vrSpark) } }, { arrow: { ui: sparkOf(sam, (p) => p.cattle) } }],
          upTo(samCarverPaid),
        ],
        ["He prices its carvings", [{ ring: cardOf(sam, "ivoryCarver"), arrow: true }], upTo(samPlaced)],
      ]),
    ),
    watch(
      "robin-1",
      "p1",
      robinRaised,
      beats("robin-1", [
        ["", [{ ring: (root) => monumentsOf(root, robin(root)), arrow: true }], hold],
        ["He buys an ivory carving", [{ ring: (root) => root.map.craftsmen.filter((c) => c.kind === "ivoryCarver"), arrow: true }]],
        // the cattle leave Robin's herd (his counter) and land on Sam's card
        ["He pays its price", [{ ring: cardOf(sam, "ivoryCarver"), arrow: true }, { arrow: { ui: sparkOf(robin, (p) => p.cattle) } }], upTo(robinPaidSam)],
        ["Now his monument stands", [{ ring: (root) => monumentsOf(root, robin(root)), arrow: true }], upTo(robinLevel2)],
        ["Then Robin adores Qamata", [{ ring: godOf(robin, "qamata"), arrow: true }], upTo(robinRaised)],
      ]),
    ),
    narrate(
      "revenue",
      beats("revenue", [
        ["", [{ arrow: { ui: spark((me) => me.cattle) } }], hold],
        ["come home", [{ ring: cardOf(sam, "ivoryCarver"), arrow: true }, { arrow: { ui: sparkOf(sam, (p) => p.cattle) } }], upTo(samCollected)],
        ["highest monument", [{ ring: (root) => root.map.squares.filter((s) => s.monument.length > 0), separate: true }], upTo(roundAt(2))],
        ["VP had reached", [{ ring: (root) => root.court.board! }]],
      ]),
    ),
    othersStep(
      "gifts-2",
      orderSet,
      beats("gifts-2", [
        ["", [{ ring: plaques, separate: true }], hold],
        ["Shadipinyi's always leads", [{ ring: shadipinyiPlaque, arrow: true }]],
        ["Sam opens", [{ ring: plaques, separate: true }], upTo(robinPassed2)],
        ["you must pass", [{ ring: orderTrack, arrow: true }], upTo(orderSet)],
      ]),
    ),
    watch(
      "sam-2",
      "p2",
      samBuilder,
      beats("sam-2", [
        ["", [{ ring: (root) => monumentsOf(root, sam(root)), arrow: true }], hold],
        ["his own carver", [{ ring: (root) => root.map.craftsmen.filter((c) => c.kind === "ivoryCarver"), arrow: true }]],
        ["He still pays its price", [{ ring: cardOf(sam, "ivoryCarver"), arrow: true }, { arrow: { ui: sparkOf(sam, (p) => p.cattle) } }], upTo(samPaidOwn)],
        ["Now his monument stands", [{ ring: (root) => monumentsOf(root, sam(root)), arrow: true }], upTo(samLevel2)],
        ["the Builder", [{ ring: specialistOf(sam, "builder"), arrow: true }, { arrow: { ui: sparkOf(sam, (p) => p.cattle) } }], upTo(samBuilder)],
      ]),
    ),
    doIt("build", { key: "turn.action", chit: actionCard("build") }, checks.state((root) => !!root.map.stage.piece), {
      focus: [{ ring: actionCard("build"), arrow: true }],
    }),
    doIt("drag-monument", { key: "build.drag", target: recordedBuild }, checks.state((root, me) => monumentsOf(root, me).length >= 2), {
      ...beats("drag-monument", [
        ["", [{ ring: (root) => root.map.stage, arrow: true }]],
        ["the ringed square", [{ ring: recordedBuild, arrow: true }]],
      ]),
    }),
    doIt("build-done", { key: "build.confirm" }, awaitingConfirm(() => false), { focus: [{ arrow: { ui: "button:Done" } }] }),
    confirm("build-confirm"),
    watch("robin-2", "p1", robinBuilt2, { ...upTo(robinBuilt2), focus: [{ ring: (root) => monumentsOf(root, robin(root)), separate: true }] }),
    narrate(
      "revenue-2",
      beats("revenue-2", [
        ["", [{ ring: (root) => monumentsOf(root, sam(root)) }], hold],
        ["Sam's Builder card", [{ ring: specialistOf(sam, "builder"), arrow: true }, { arrow: { ui: sparkOf(sam, (p) => p.cattle) } }], upTo(builderEmptied)],
        ["level two", [{ ring: (root) => root.map.squares.filter((s) => s.monument.length >= 2), separate: true }], upTo(roundAt(3))],
      ]),
    ),
    othersStep(
      "gifts-3",
      turnAt(7),
      beats("gifts-3", [
        ["", [{ ring: plaques, separate: true }], hold],
        ["Sam gives one", [{ ring: plaques, separate: true }], upTo(giftsTo2)],
        ["once more you pass", [{ ring: orderTrack, arrow: true }], upTo(youPassed3)],
        ["wins the first place", [{ ring: orderTrack, arrow: true }], upTo(samFirst3)],
        ["Shadipinyi's plaque", [{ ring: shadipinyiPlaque, arrow: true }, { arrow: { ui: sparkOf(sam, (p) => p.cattle) } }], upTo(turnAt(7))],
      ]),
    ),
    watch(
      "sam-3",
      "p2",
      samTurn3Over,
      beats("sam-3", [
        ["", [{ ring: craftsmenOf(sam), separate: true }], hold],
        ["A vessel maker", [{ ring: (root) => root.map.craftsmen.filter((c) => c.kind === "vesselMaker" || c.kind === "potter"), separate: true }], upTo(vesselDown)],
        ["pay you", [{ ring: (root) => root.map.craftsmen.filter((c) => c.kind === "potter"), arrow: true }, { ring: (_root, me) => me.techs.copy() }]],
        ["no longer serve", [{ ring: (root) => root.map.craftsmen.filter((c) => c.kind === "potter" || c.kind === "vesselMaker"), separate: true }]],
        ["a wood carver too", [{ ring: (root) => root.map.craftsmen.filter((c) => c.kind === "woodCarver"), arrow: true }], upTo(samWoodDown)],
        ["His Builder", [{ ring: specialistOf(sam, "builder"), arrow: true }], upTo(samTurn3Over)],
      ]),
    ),
    othersStep("robin-3", prompted(/play the turn/), { gallery: "close", focus: [{ ring: (root) => monumentsOf(root, robin(root)), separate: true }] }),
    doIt("raise", { key: "turn.action", chit: actionCard("raise") }, prompted(/mark the/), {
      ...beats("raise", [
        ["", [{ ring: (root, me) => monumentsOf(root, me)[0], arrow: true }]],
        ["Sam's wood carver", [{ ring: samWoodCarver, arrow: true }]],
        ["Choose Raise", [{ ring: actionCard("raise"), arrow: true }]],
      ]),
    }),
    doIt("mark", { key: "raise.resource" }, awaitingConfirm(() => false), {
      focus: [{ ring: samWoodCarver, arrow: true }, { ring: terrain(["wood"]), separate: true }],
    }),
    // its narration finishes after your Confirm, as round 4 begins: it holds the board where round-end does
    confirm("raise-confirm", {
      pauseAi: true,
      ...upTo(roundAt(4)),
      // the price leaves your herd (your counter) and lands on Sam's card
      ...beats("raise-confirm", [
        ["", [{ ring: samWoodCard, arrow: true }, { arrow: { ui: spark((me) => me.cattle) } }]],
        ["Your monument stands", [{ ring: (root, me) => monumentsOf(root, me), separate: true }]],
        ["Confirm.", [{ arrow: { ui: "button:Confirm" } }]],
      ]),
    }),
    narrate("rituals", {
      pauseAi: true, // from here to the hand-over the bots hold (see round-end)
      ...beats("rituals", [
        ["", [{ ring: (root, me) => monumentsOf(root, me), separate: true }]],
        ["different", [{ ring: (root) => root.map.craftsmen.copy(), separate: true }]],
        ["secondary good", [{ ring: (root) => root.map.craftsmen.filter((c) => c.kind === "potter" || c.kind === "vesselMaker"), separate: true }]],
        ["through hubs", [{ ring: (root) => root.map.squares.filter((s) => s.monument.length > 0), separate: true }]],
        ["Qamata's power", [{ ring: godOf(robin, "qamata"), arrow: true }]],
        ["hubs cost nothing", [{ ring: (root) => root.map.craftsmen.copy(), separate: true }]],
      ]),
    }),
    // how each god and specialist changes the game, now that it is known: one card at a time, full screen
    narrate("gods-2", {
      pauseAi: true,
      ...beats("gods-2", [
        ["", [], show(allGods)],
        ...(["atete", "dziva", "elegua", "obatala", "tsuiGoab"] as const).map((g): [string, Focus[]] => [GOD[g].name, [{ ring: anyGod(g), arrow: true }]]),
      ]),
    }),
    narrate("specialists", {
      pauseAi: true,
      ...beats("specialists", [
        ["", [], show(allSpecialists)],
        ...SPECIALIST_DEFS.map((s): [string, Focus[]] => [`The ${s.name.toLowerCase()}`, [{ ring: anySpecialist(s.id), arrow: true }]]),
        ["Press long", []],
      ]),
    }),
    // The closing steps talk over the start of round 4: the bots hold their gifts until the hand-over, so every
    // timing shows the same board (their moves are not part of the lesson).
    narrate("round-end", { ...upTo(roundAt(4)), pauseAi: true, gallery: "close", focus: [{ ring: (root) => root.court.board! }] }),
    narrate("the-end", {
      pauseAi: true,
      ...beats("the-end", [
        ["", [{ ring: (root) => root.court.board!, arrow: true }]],
        ["Xango's follower", [{ ring: (_root, me) => me.god!, arrow: true }], show((_root, me) => me.god!)],
      ]),
    }),
    narrate("aid", { pauseAi: true, gallery: "close", focus: [{ arrow: { ui: (root) => `dropdown:${root.playerAid.id}` } }] }),
    narrate("handover", { box: { anchor: "center" }, pauseAi: true, timeline: "play", focus: [], end: "continue" }),
  ];
  // A gallery a step opened stays open into the next step: a step that opens none of its own closes it, so the board
  // it rings is not left under a full-screen gallery (the gods step under the supply's resource tiles)
  let galleryOpen = false;
  for (const s of steps) {
    if (galleryOpen && s.gallery === undefined) s.gallery = "close";
    const commands = [s.gallery, ...[...(s.cues ?? [])].sort((a, b) => sentenceOf(a) - sentenceOf(b)).map((c) => c.gallery)];
    for (const g of commands) if (g !== undefined) galleryOpen = g !== "close";
  }
  for (const s of steps) {
    if (pins.steps[s.id]) s.rng = pins.steps[s.id];
    const ai = pins.ai[s.id];
    if (ai) s.ai = Object.fromEntries(Object.entries(ai).map(([id, moves]) => [id, forced(moves)]));
  }
  return defineTutorial<Player, Root>({
    id: "tutorial",
    locale: t.locale,
    title: t.title,
    intro: t.intro,
    match: {
      players: [{ name: t.you }, { name: "Robin", ai: {} }, { name: "Sam", ai: {} }],
      // The seating shuffle (zeros keep the order), then the deal
      rng: pins.setup.length ? pins.setup : [[0, 0, 0, 0, 0, 0]],
      ai: { seed: 7, thinkMs: 700 },
    },
    steps,
  });
}

export function buildTutorial(locale: string, pins: Pins): TutorialSpec<Player, Root> {
  void locale; // one locale so far
  return intro(en, pins);
}

export const tutorials: TutorialSpec<Player, Root>[] = [buildTutorial("en", pinsJson as Pins)];

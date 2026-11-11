/** The player aid: the box's "Outline of play" made live. Every number is read through the rules' own functions
 *  (`revenue`, `RitualSolver.cheapest`, `priceOf`, `rankWinners`, `rangeFor`, `Player.vp/vr`), never re-derived. */
import React, { useEffect, useRef, useState } from "react";
import { DropdownChit, ImageSpec } from "@pretty-chitty/core";
import {
  COVER,
  CRAFTSMAN,
  CRAFTSMEN,
  CraftsmanKind,
  EMPIRE,
  FONT_TITLE,
  GOD,
  GodId,
  MONUMENT_VP,
  RESOURCE_NAME,
  ResourceKind,
  SPECIALIST,
  SpecialistId,
  WOOD,
} from "../consts";
import { craftsmanArt, godArt, resourceArt, specialistArt } from "../art";
import { cowIcon, wreathGold, wreathIcon } from "../geometry/cardIcons";
import { rangeFor } from "../rules";
import { RitualSolver } from "../rituals";
import { revenue } from "../phases/phase3";
import { rankWinners } from "../phases/phase4";
import { vrLabel } from "../canvas/cardStyle";
import type { Root } from "./Root";
import type { Player } from "./Player";

// ---------------------------------------------------------------- the facts, computed once per refresh

interface Seat {
  name: string;
  colour: string;
  vp: number;
  vr: number;
  order: number;
  me: boolean;
}

interface Facts {
  ready: boolean;
  round: number;
  me?: Seat & {
    cattle: number;
    discs: number;
    range: number;
    onCards: number;
    income: number;
    monuments: { level: number; note: string }[];
    anansi: boolean;
  };
  race: Seat[];
  winner?: string;
  goods: {
    kind: CraftsmanKind;
    superseded: boolean;
    nextVr?: number;
    left: number;
    owners: { colour: string; price?: number }[];
  }[];
  gods: { id: GodId; owner?: string }[];
  specialists: { id: SpecialistId; owner?: string }[];
}

function seat(p: Player, me: Player | undefined): Seat {
  return { name: EMPIRE[p.colourKey], colour: WOOD[p.colourKey], vp: p.vp(), vr: p.vr(), order: p.orderSlot, me: p === me };
}

function sheetFacts(root: Root, playerId: string): Facts {
  const players = root.players.copy();
  if (!root.map.squares.length || !players.every((p) => p.colourKey)) return { ready: false, round: 0, race: [], goods: [], gods: [], specialists: [] };
  const me = players.find((p) => p.playerId === playerId);
  const owner = (has: (p: Player) => boolean) => {
    const p = players.find(has);
    return p ? WOOD[p.colourKey] : undefined;
  };
  let mine: Facts["me"];
  if (me) {
    const range = rangeFor(me);
    const monuments = root.map.squares
      .filter((s) => s.monument.length > 0 && s.monument.get(0).colour === me.colourKey)
      .map((s) => {
        const level = s.monument.length;
        if (level >= 5) return { level, note: "the top level" };
        if (s.raisedOn === root.turnSerial) return { level, note: "raised this turn" };
        const cost = new RitualSolver(root, me, s, range).cheapest(level);
        const goods = `${level} good${level > 1 ? "s" : ""}`;
        return { level, note: cost === undefined ? `${goods}: none in reach now` : `${goods}, from ${cost} cattle now` };
      })
      .sort((a, b) => b.level - a.level);
    mine = {
      ...seat(me, me),
      cattle: me.cattleCount(),
      discs: me.discSpark.value,
      range,
      ...revenue(me),
      monuments,
      anansi: me.god?.god === "anansi",
    };
  }
  const reached = players.filter((p) => p.vp() >= p.vr());
  const onBoard = root.map.craftsmen.copy();
  return {
    ready: true,
    round: root.round,
    me: mine,
    race: root.inOrder().map((p) => seat(p, me)),
    winner: reached.length ? EMPIRE[rankWinners(reached)[0].colourKey] : undefined,
    goods: CRAFTSMEN.map((kind) => {
      const stack = root.supply.stack(kind);
      const top = stack.cards.length ? stack.cards.last() : undefined;
      return {
        kind,
        superseded: onBoard.some((c) => CRAFTSMAN[c.kind].input === kind),
        // what taking it would cost the viewer: 1 with Gu (G.GU)
        nextVr: top ? (me?.god?.god === "gu" ? 1 : CRAFTSMAN[kind].vr[top.copy]) : undefined,
        left: stack.tiles.length,
        owners: players
          .filter((p) => p.techs.some((t) => t.kind === kind))
          .map((p) => ({ colour: WOOD[p.colourKey], price: p.techs.find((t) => t.kind === kind)?.price?.value })),
      };
    }),
    gods: [...root.display.gods.copy().map((g) => g.god), ...players.filter((p) => p.god).map((p) => p.god!.god)]
      .sort((a, b) => GOD[a].name.localeCompare(GOD[b].name))
      .map((id) => ({ id, owner: owner((p) => p.god?.god === id) })),
    specialists: [
      ...root.display.available.copy().map((s) => s.specialist),
      ...players.flatMap((p) => p.specialists.copy().map((s) => s.specialist)),
    ]
      .sort((a, b) => SPECIALIST[a].name.localeCompare(SPECIALIST[b].name))
      .map((id) => ({ id, owner: owner((p) => p.specialists.some((s) => s.specialist === id)) })),
  };
}

// ---------------------------------------------------------------- icons: the table's own pictures

function Icon({ image, h = 18, title }: { image: ImageSpec; h?: number; title?: string }) {
  const b = image.primary.bounds;
  const s = h / b.height;
  return (
    <span className="aid-ic" title={title} style={{ width: Math.round(b.width * s), height: h }}>
      <img src={image.primary.file} alt={title ?? ""} style={{ left: -b.x * s, top: -b.y * s, transform: `scale(${s})` }} />
    </span>
  );
}

function Traced({ icon, fill, h, title }: { icon: { w: number; h: number; paths: [number, number][][] }; fill: string; h: number; title: string }) {
  const d = icon.paths.map((path) => "M" + path.map(([x, y]) => `${(x * 100).toFixed(1)} ${(y * 100).toFixed(1)}`).join("L") + "Z").join("");
  const w = (h * icon.w) / icon.h;
  return (
    <svg className="aid-svg" width={w} height={h} viewBox={`${-50 * icon.w} ${-50 * icon.h} ${100 * icon.w} ${100 * icon.h}`} aria-label={title}>
      <path d={d} fill={fill} fillRule="evenodd" />
    </svg>
  );
}

const Cow = ({ h = 13 }: { h?: number }) => <Traced icon={cowIcon} fill="#e4e0d8" h={h} title="cattle" />;
const Wreath = ({ h = 15 }: { h?: number }) => <Traced icon={wreathIcon} fill={wreathGold} h={h} title="VP" />;
const Dot = ({ colour }: { colour: string }) => <span className="aid-dot" style={{ background: colour }} />;
const n = (count: number, one: string, many = one + "s") => `${count} ${count === 1 ? one : many}`;

// ---------------------------------------------------------------- the sheet

const CSS = `
.aid{container-type:inline-size;font-size:13.5px;line-height:1.38;color:#f3ece2}
.aid-grid{display:flex;gap:10px;flex-wrap:wrap;align-items:flex-start}
.aid .stack{display:flex;flex-direction:column;gap:10px;flex:1 1 0;min-width:0}
.aid .wide{flex-basis:100%}
.aid section{background:${COVER.plum}cc;border:1px solid ${COVER.gold}40;border-radius:8px;padding:7px 10px 8px}
.aid h3{font-family:${FONT_TITLE};font-weight:normal;font-size:15px;color:${COVER.gold};margin:0 0 5px}
.aid p{margin:3px 0}
.aid .dim{opacity:.62}
.aid .big{font-size:20px;font-family:${FONT_TITLE}}
.aid table{border-collapse:collapse;width:100%}
.aid td,.aid th{padding:2px 6px 2px 0;vertical-align:middle;text-align:left}
.aid th{font-weight:normal;opacity:.62;font-size:12px}
.aid tr+tr td{border-top:1px solid #ffffff14}
.aid .num{text-align:right;white-space:nowrap}
.aid .chips{display:flex;flex-wrap:wrap;gap:4px 6px}
.aid .chip{background:#ffffff12;border-radius:5px;padding:1px 7px;white-space:nowrap}
.aid .chip b{color:${COVER.gold};font-weight:normal;font-family:${FONT_TITLE};margin-right:5px}
.aid .cols{columns:2 260px;column-gap:16px}
.aid .cols>div{break-inside:avoid;margin-bottom:5px;display:flex;gap:7px;align-items:flex-start}
.aid-ic{display:inline-block;position:relative;overflow:hidden;vertical-align:-.28em;border-radius:2px}
.aid-ic img{position:absolute;max-width:none;width:auto;height:auto;transform-origin:0 0;display:block}
.aid-svg{display:inline-block;vertical-align:-.15em;margin:0 1px}
.aid-dot{display:inline-block;width:11px;height:11px;border-radius:50%;border:1px solid #0008;vertical-align:-.05em;margin-right:4px}
@container (max-width:620px){
  .aid .stack{display:contents}
  .aid-grid{flex-direction:column;flex-wrap:nowrap}
  .aid .s-now{order:1}.aid .s-race{order:2}.aid .s-turn{order:3}.aid .s-goods{order:4}.aid .s-range{order:5}
  .aid .s-gods{order:6}.aid .s-spec{order:7}
  .aid .why{display:none}
}
`;

function Body({ facts }: { facts: Facts }) {
  if (!facts.ready) return <div className="aid">Setting up the table…</div>;
  const { me } = facts;
  return (
    <div className="aid-grid">
      <div className="stack">
        {me && (
          <section className="s-now">
            <h3>Right now, for you</h3>
            <p>
              <span className="big">{me.vp}</span> <Wreath /> of <span className="big">{me.vr}</span> VR:{" "}
              {me.vp >= me.vr ? <b>you have reached it</b> : <>{me.vr - me.vp} more to win</>}
            </p>
            <div className="chips">
              <span className="chip">
                <b>stock</b>
                {me.cattle} <Cow />
              </span>
              <span className="chip">
                <b>next revenue</b>
                {me.onCards} on your cards + {me.income} income
              </span>
              <span className="chip">
                <b>range</b>
                {me.range}
              </span>
              <span className="chip">
                <b>discs left</b>
                {me.discs}
              </span>
            </div>
            {me.monuments.map((m, i) => (
              <p key={i}>
                Monument at level {m.level}: {m.note}
              </p>
            ))}
            {me.anansi && <p className="dim">Anansi: every good costs you 1, whatever its price.</p>}
          </section>
        )}
        <section className="s-turn">
          <h3>A round</h3>
          <div className="chips">
            <span className="chip"><b>I</b>gifts set the order</span>
            <span className="chip"><b>II</b>your turn</span>
            <span className="chip"><b>III</b>revenues</span>
            <span className="chip"><b>IV</b>has anyone won?</span>
          </div>
          <p>
            <b>Your turn</b>, in any order: choose a god <i>or</i> a specialist; use your specialists; and one action:
            build a monument, place craftsmen, or raise monuments.
          </p>
          <p className="why dim">
            Gifts go round every plaque one cattle at a time; each gift beats the last by at least 1. Passing takes the
            last open place in the order.
          </p>
        </section>
      </div>
      <div className="stack">
        <section className="s-race">
          <h3>The race{facts.round ? `, round ${facts.round}` : ""}</h3>
          <table>
            <tbody>
              {facts.race.map((s) => (
                <tr key={s.name} style={s.me ? { color: COVER.gold } : undefined}>
                  <td>
                    <Dot colour={s.colour} />
                    {s.name}
                  </td>
                  <td className="num">
                    {s.vp} / {s.vr}
                  </td>
                  <td className="num dim">{s.vp >= s.vr ? `+${s.vp - s.vr}` : `${s.vr - s.vp} to go`}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className={facts.winner ? "" : "dim"}>
            {facts.winner
              ? `${facts.winner} would win if the round ended now.`
              : "The game ends after a round in which anyone's VP reaches their VR."}
          </p>
          <p className="why dim">Then the biggest overshoot wins; ties go to Xango, then the most VP, then the earlier player.</p>
        </section>
        <section className="s-range">
          <h3>Monuments and range</h3>
          <div className="chips">
            {MONUMENT_VP.slice(1).map((vp, i) => (
              <span className="chip" key={i}>
                <b>level {i + 1}</b>
                {vp} <Wreath h={13} />
                {i < 4 ? `, raise with ${n(i + 1, "good")}` : ""}
              </span>
            ))}
          </div>
          <p>
            Range is 3 steps in any direction; a whole water area is one step. Craftsmen reach resources directly, never
            by hubs.
          </p>
          <p>
            Any monument is a hub: from it you may go on another 3. A path through a monument must use it. Hubs cost 1{" "}
            <Cow /> each when raising, nothing when placing craftsmen.
          </p>
          <p className="why dim">A new monument may not touch another, even diagonally. Income is 1 per level of your highest monument.</p>
        </section>
      </div>
      <section className="wide s-goods">
        <h3>Ritual goods and craftsmen</h3>
        <table>
          <thead>
            <tr>
              <th>Craftsman</th>
              <th>from</th>
              <th className="num">build</th>
              <th className="num">VP</th>
              <th className="num">next VR</th>
              <th className="num">left</th>
              <th>owners and prices</th>
            </tr>
          </thead>
          <tbody>
            {facts.goods.map((g) => {
              const d = CRAFTSMAN[g.kind];
              return (
                <tr key={g.kind}>
                  <td>
                    <Icon image={craftsmanArt[g.kind]} h={20} /> {d.name}
                    <span className="dim"> · {d.good}</span>
                    {g.superseded && <span className="dim"> (no longer a ritual good)</span>}
                  </td>
                  <td>
                    <Icon image={resourceArt[d.resource as ResourceKind]} title={RESOURCE_NAME[d.resource as ResourceKind]} />
                    {d.input && <span className="dim"> + {CRAFTSMAN[d.input].good}</span>}
                  </td>
                  <td className="num">
                    {d.cost} <Cow />
                  </td>
                  <td className="num">
                    {d.vp} <Wreath h={13} />
                  </td>
                  <td className="num">{g.nextVr === undefined ? "—" : vrLabel(g.nextVr).replace("VR", "")}</td>
                  <td className="num">{g.left}</td>
                  <td>
                    {g.owners.length
                      ? g.owners.map((o, i) => (
                          <span key={i} style={{ marginRight: 8, whiteSpace: "nowrap" }}>
                            <Dot colour={o.colour} />
                            {o.price ?? "?"}
                          </span>
                        ))
                      : <span className="dim">nobody yet</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="why dim">
          A monument of level N needs N different goods from craftsmen in range of it. A secondary good also needs its
          primary good, from a craftsman in range of the secondary. Each craftsman marks a resource in its range for every
          good; marks clear at the end of the round.
        </p>
      </section>
      <section className="wide s-gods">
        <h3>Gods in play</h3>
        <div className="cols">
          {facts.gods.map((g) => (
            <div key={g.id}>
              <Icon image={godArt[g.id]} h={30} />
              <span>
                <b>{GOD[g.id].name}</b> <span className="dim">{vrLabel(GOD[g.id].vr)}</span>
                {g.owner && (
                  <>
                    {" "}
                    <Dot colour={g.owner} />
                  </>
                )}
                <br />
                {GOD[g.id].text}.
              </span>
            </div>
          ))}
        </div>
      </section>
      {facts.specialists.length > 0 && (
        <section className="wide s-spec">
          <h3>Specialists</h3>
          <div className="cols">
            {facts.specialists.map((s) => (
              <div key={s.id}>
                <Icon image={specialistArt[s.id]} h={30} />
                <span>
                  <b>{SPECIALIST[s.id].name}</b> <span className="dim">{vrLabel(SPECIALIST[s.id].vr)}</span>
                  {s.owner && (
                    <>
                      {" "}
                      <Dot colour={s.owner} />
                    </>
                  )}
                  <br />
                  {SPECIALIST[s.id].text}.
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

/** Recomputes the facts while the aid is open (a closed dropdown is parked above the screen): the dropdown redraws
 *  only when this chit changes, and nothing on it does, so the body watches the table itself. */
function LiveAid({ root, playerId }: { root: Root; playerId: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const read = () => {
    try {
      return JSON.stringify(sheetFacts(root, playerId));
    } catch {
      return JSON.stringify({ ready: false });
    }
  };
  const [json, setJson] = useState(read);
  useEffect(() => {
    const timer = setInterval(() => {
      const box = ref.current?.getBoundingClientRect();
      if (box && box.bottom > 0) setJson(read());
    }, 300);
    return () => clearInterval(timer);
  }, [root, playerId]);
  return (
    <div className="aid" ref={ref}>
      <style>{CSS}</style>
      <Body facts={JSON.parse(json)} />
    </div>
  );
}

export class PlayerAid extends DropdownChit {
  renderLabel() {
    return "Outline of play";
  }
  renderBody(playerId: string) {
    return <LiveAid root={this.parent as Root} playerId={playerId} />;
  }
}

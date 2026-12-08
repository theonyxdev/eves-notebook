import { easeInOutCubic, envelope, progress, pulse } from '../lib/anim';
import type { Director, Flight } from './director';
import { solveFigure, type Face, type FigureFrame } from './figure';
import { DICE_AT, LINE_Y, SPOT, STAGE } from './layout';
import { COLOR } from './palette';
import type { Point, Who } from './rig';

/** Everything the World draws in one frame. Pure data; the components only render it. */
export interface SceneFrame {
  figures: Record<Who, FigureFrame>;
  wire: { color: string; width: number; opacity: number };
  flights: { flight: Flight; at: Point; opacity: number; lock: number; ghost?: { at: Point; opacity: number } }[];
  marks: { symbol: string; who: Who; at: Point; opacity: number }[];
  dice?: { value: number; spinning: boolean; angle: number; opacity: number };
}

const blink = (t: number, times: readonly number[], d = 0.16) => times.reduce((m, a) => Math.max(m, pulse(t, a, d)), 0);
const MID_X = (STAGE.alice.x + STAGE.bob.x) / 2;

function flightAt(f: Flight, t: number): Point {
  const [ax, ay] = SPOT[f.from], [bx, by] = SPOT[f.to];
  const u = easeInOutCubic(progress(t, f.start, f.end));
  const arc = f.from === 'eve' || f.to === 'eve' ? 90 * Math.sin(u * Math.PI) : 0;
  return [ax + (bx - ax) * u, ay + (by - ay) * u - arc];
}

/** What each character is looking at: a value in flight first, otherwise whoever matters now. */
function lookTarget(d: Director, who: Who, t: number): Point {
  const flying = d.flights.find(f => t >= f.start - 0.2 && t <= f.end + 0.2);
  if (flying) return flightAt(flying, t);
  const atEve: Point = [STAGE.eve.x, STAGE.eve.base - 300];
  if (who === 'alice') return d.level('alice.watchesEve', t, 0.3) > 0.5 ? atEve : [STAGE.bob.x, STAGE.bob.base - 380];
  if (who === 'bob') {
    if (d.level('dice', t, 0.2) > 0.5) return DICE_AT;
    return d.level('bob.watchesEve', t, 0.3) > 0.5 ? atEve : [STAGE.alice.x, STAGE.alice.base - 380];
  }
  return [MID_X, STAGE.alice.base - 300];
}

export function composeScene(d: Director, t: number): SceneFrame {
  const fx = (name: Parameters<Director['level']>[0], fade?: number) => d.level(name, t, fade);

  const target = lookTarget(d, 'eve', t);
  d.gaze = [d.gaze[0] + (target[0] - d.gaze[0]) * 0.12, d.gaze[1] + (target[1] - d.gaze[1]) * 0.12];
  const eveFace: Face = {
    sx: 1,
    sy: (1 - 0.42 * fx('eve.squint', 0.4) + 0.3 * fx('eve.panic', 0.2)) * (1 - 0.9 * blink(t, d.blinkTimes('eve', t), 0.18)),
    look: [d.gaze[0] + 14 * Math.sin(t * 4.4), d.gaze[1] + 10 * Math.sin(t * 3.3)],
  };
  const eve = solveFigure('eve', d.keysOf('eve'), t, { ...STAGE.eve, x: STAGE.eve.x + 14 * fx('eve.flinch', 0.2) }, eveFace);

  const surprise = fx('alice.surprise'), joy = fx('alice.joy');
  const aliceFace: Face = {
    sx: 1 + 0.12 * surprise,
    sy: (1 + 0.22 * surprise + 0.1 * joy) * (1 - 0.92 * blink(t, d.blinkTimes('alice', t))),
    lash: 1 + 0.8 * fx('alice.joy', 0.3) * (0.5 + 0.5 * Math.sin(t * 44)),
    look: lookTarget(d, 'alice', t),
  };
  const hopWindow = d.windowOf('alice.hop');
  const hop = hopWindow && fx('alice.hop', 0.1) > 0 ? 0.12 * Math.abs(Math.sin(2 * Math.PI * progress(t, hopWindow.start, hopWindow.end))) : 0;
  const alice = solveFigure('alice', d.keysOf('alice'), t, { ...STAGE.alice, base: STAGE.alice.base - hop * STAGE.alice.scale }, aliceFace);

  const squint = fx('bob.squint');
  const bobFace: Face = {
    sx: 1 - 0.24 * squint,
    sy: (1 - 0.45 * squint) * (1 - 0.92 * blink(t, d.blinkTimes('bob', t), 0.12)),
    nod: 0.11 * fx('bob.nod', 0.15),
    shake: fx('bob.shake', 0.1) * Math.sin(t * 2 * Math.PI * 3.5),
    look: lookTarget(d, 'bob', t),
  };
  const bob = solveFigure('bob', d.keysOf('bob'), t, STAGE.bob, bobFace);

  const ok = fx('line.accepted', 0.3), bad = fx('line.rejected', 0.3), lit = Math.max(ok, bad);
  const notebook = eve.node('hand');
  const figures = { alice, bob, eve };

  const dice = d.windowOf('dice');
  const diceLevel = fx('dice', 0.2);

  const frame: SceneFrame = {
    figures,
    wire: { color: ok > 0.01 ? COLOR.bob : bad > 0.01 ? COLOR.refusal : COLOR.wire, width: 2 + 4 * lit, opacity: 0.6 + 0.4 * lit },
    flights: d.flights.map(flight => {
      const at = flightAt(flight, t);
      const opacity = envelope(t, flight.start, flight.end + 1.2, 0.4);
      const view: SceneFrame['flights'][number] = { flight, at, opacity, lock: opacity * progress(t, flight.end - 0.4, flight.end) };
      if (flight.ghost) {
        // After arrival a faint copy drifts up into Eve's notebook: she hears everything on the line.
        const g = progress(t, flight.end - 0.2, flight.end + 1.4), e = easeInOutCubic(g);
        view.ghost = {
          at: [MID_X + (notebook[0] - MID_X) * e, LINE_Y + (notebook[1] - LINE_Y) * e - 120 * Math.sin(e * Math.PI)],
          opacity: g > 0 && g < 1 ? 0.85 * Math.sin(g * Math.PI) : 0,
        };
      }
      return view;
    }),
    marks: d.marks.map(m => ({ symbol: m.symbol, who: m.who, at: figures[m.who].top, opacity: envelope(t, m.start, m.end, 0.2) })),
    dice: dice && diceLevel > 0
      ? { value: d.diceValue, spinning: t < dice.start + 0.9, angle: t < dice.start + 0.9 ? 16 * Math.sin(t * 23) : 0, opacity: diceLevel }
      : undefined,
  };
  d.prune(t);
  return frame;
}

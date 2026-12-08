import { envelope } from '../lib/anim';
import type { Keyframe } from './pose';
import type { PoseName, Who } from './rig';

/** Short-lived states the scene reacts to. Prefixed by who shows them; `line.*` colours the wire. */
export type Effect =
  | 'line.accepted'
  | 'line.rejected'
  | 'dice'
  | 'alice.surprise'
  | 'alice.joy'
  | 'alice.hop'
  | 'alice.watchesEve'
  | 'bob.squint'
  | 'bob.nod'
  | 'bob.shake'
  | 'bob.watchesEve'
  | 'eve.squint'
  | 'eve.panic'
  | 'eve.flinch';

export interface Flight {
  label: string;
  from: Who;
  to: Who;
  start: number;
  end: number;
  /** A padlock snaps shut on arrival: the value is committed. */
  lock: boolean;
  /** A small copy peels off into Eve's notebook. */
  ghost: boolean;
}

export interface Mark {
  who: Who;
  symbol: '?' | '!';
  start: number;
  end: number;
}

interface Window {
  start: number;
  end: number;
}

/** How often each one blinks: a base gap plus random jitter, seconds. Bob blinks like a metronome. */
const BLINK: Record<Who, { gap: number; jitter: number }> = {
  alice: { gap: 2.6, jitter: 2.2 },
  bob: { gap: 4, jitter: 0 },
  eve: { gap: 7, jitter: 6 },
};

const REST: Record<Who, PoseName> = { alice: 'idle', bob: 'idle', eve: 'hold' };

/**
 * Stage direction for one scene. Pages call the moves; the World component asks the director what is
 * happening at time t. Every move takes a delay in seconds from now, so a step reads like a cue sheet.
 * With reduced motion the moves are ignored and the characters just stand and blink.
 */
export class Director {
  readonly still: boolean;
  diceValue = 3;
  /** Eve's gaze, smoothed so her pupil glides rather than snaps. */
  gaze: [number, number] = [600, 300];

  private keys: Record<Who, Keyframe[]> = { alice: [], bob: [], eve: [] };
  private effects = new Map<Effect, Window>();
  private blinks: Record<Who, number[]> = { alice: [], bob: [], eve: [] };
  flights: Flight[] = [];
  marks: Mark[] = [];

  constructor(still = false) {
    this.still = still;
    for (const who of Object.keys(REST) as Who[]) this.keys[who] = [{ at: 0, pose: REST[who] }];
  }

  now(): number {
    return performance.now() / 1000;
  }

  /** Move into a pose after `delay` seconds. */
  pose(who: Who, pose: PoseName, delay = 0): this {
    if (this.still) return this;
    const at = this.now() + delay;
    this.keys[who] = [...this.keys[who].filter(k => k.at <= at).slice(-6), { at, pose }];
    return this;
  }

  /** Strike a pose, then return to rest. */
  gesture(who: Who, pose: PoseName, delay: number, hold: number): this {
    return this.pose(who, pose, delay).pose(who, REST[who], delay + hold);
  }

  effect(name: Effect, delay: number, length: number): this {
    if (this.still) return this;
    const start = this.now() + delay;
    this.effects.set(name, { start, end: start + length });
    return this;
  }

  /** A value travels along the line, in the colour of who sent it. */
  fly(label: string, from: Who, to: Who, delay: number, duration: number, opts: { lock?: boolean; ghost?: boolean } = {}): this {
    if (this.still) return this;
    const start = this.now() + delay;
    this.flights.push({ label, from, to, start, end: start + duration, lock: !!opts.lock, ghost: opts.ghost ?? true });
    return this;
  }

  mark(who: Who, symbol: Mark['symbol'], delay: number, length: number): this {
    if (this.still) return this;
    const start = this.now() + delay;
    this.marks.push({ who, symbol, start, end: start + length });
    return this;
  }

  /** Bob rolls his die: it spins, settles on `value`, and he says the number. */
  roll(value: number, delay = 0, length = 2.2): this {
    this.diceValue = value;
    return this.effect('dice', delay, length).gesture('bob', 'greet', delay + 0.2, 1.2);
  }

  /** The reaction when someone taps a character. */
  greet(who: Who): void {
    if (who === 'alice') this.gesture('alice', 'greet', 0, 1.4).effect('alice.joy', 0, 1.4);
    if (who === 'bob') this.gesture('bob', 'acknowledge', 0, 1.2).effect('bob.nod', 0, 0.5);
    if (who === 'eve') this.gesture('eve', 'write', 0, 1.6).effect('eve.squint', 0, 1.6);
  }

  keysOf(who: Who): readonly Keyframe[] {
    return this.keys[who];
  }

  /** 0…1: how strongly an effect shows at t, with soft edges of `fade` seconds. */
  level(name: Effect, t: number, fade = 0.25): number {
    const w = this.effects.get(name);
    return w ? envelope(t, w.start, w.end, fade) : 0;
  }

  windowOf(name: Effect): Window | undefined {
    return this.effects.get(name);
  }

  /** Upcoming blink times; a new one is scheduled whenever the last has passed. */
  blinkTimes(who: Who, t: number): readonly number[] {
    const list = this.blinks[who];
    const { gap, jitter } = BLINK[who];
    if (!list.length || list[list.length - 1]! < t) list.push(t + gap + Math.random() * jitter);
    while (list.length > 3) list.shift();
    return list;
  }

  /** Forget flights and marks that have finished. */
  prune(t: number): void {
    this.flights = this.flights.filter(f => t < f.end + 1.6);
    this.marks = this.marks.filter(m => t < m.end);
  }
}

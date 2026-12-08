import { easeQuad, easeSine } from '../lib/anim';
import library from './pose-library.json';

/** The three characters. Their design is fixed; everything here is about how they move. */
export type Who = 'alice' | 'bob' | 'eve';
export const CAST_ORDER: readonly Who[] = ['alice', 'bob', 'eve'];

export type PoseName = 'idle' | 'greet' | 'curious' | 'transfer' | 'receive' | 'acknowledge' | 'hold' | 'watch' | 'write';

export type Point = [x: number, y: number];

/** One pose: every stroke is a run of cubic Béziers (8 numbers each), every node a named point. Units are rig units, y up. */
export interface Pose {
  strokes: number[][];
  nodes: Point[];
}

export interface RigCharacter {
  color: string;
  light: string;
  opacity: number[];
  names: string[];
  node_names: string[];
  poses: Record<PoseName, Pose>;
}

export const RIG = library as unknown as Record<Who, RigCharacter>;

/**
 * Character of motion: each actor moves by its own rules over the same rig.
 * Alice gestures smoothly, her arm follows a beat later and keeps drifting.
 * Bob is strict: short even moves that start only on a half-second grid.
 * Eve barely moves; only her pupil keeps following the numbers.
 */
export interface MotionStyle {
  /** Seconds a pose change takes. */
  duration: number;
  ease: (x: number) => number;
  /** Seconds the gesturing arm runs behind the body. */
  armLag: number;
  breath: number;
  /** Idle hand drift amplitude, rig units. */
  drift: Point;
  /** Moves start only on multiples of this many seconds (0 = any time). */
  grid: number;
}

export const MOTION: Record<Who, MotionStyle> = {
  alice: { duration: 1.15, ease: easeSine, armLag: 0.2, breath: 0.008, drift: [0.045, 0.035], grid: 0 },
  bob: { duration: 0.45, ease: easeQuad, armLag: 0, breath: 0.003, drift: [0, 0], grid: 0.5 },
  eve: { duration: 1.6, ease: easeSine, armLag: 0, breath: 0, drift: [0, 0], grid: 0 },
};

/** The node each character looks with. */
export const EYE: Record<Who, string> = { alice: 'eye', bob: 'core', eve: 'pupil' };

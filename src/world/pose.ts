import { progress } from '../lib/anim';
import type { MotionStyle, Point, PoseName, RigCharacter } from './rig';

/** "From time `at`, move towards `pose`." */
export interface Keyframe {
  at: number;
  pose: PoseName;
}

export type PoseWeights = Partial<Record<PoseName, number>>;

const startOf = (key: Keyframe, style: MotionStyle): number =>
  style.grid ? Math.ceil(key.at / style.grid - 1e-9) * style.grid : key.at;

/**
 * How much of each pose is showing at time t. A new pose blends from wherever the previous move
 * had got to when it started, so a change of mind mid-gesture never jumps.
 */
export function poseWeights(keys: readonly Keyframe[], t: number, style: MotionStyle): PoseWeights {
  let current = 0;
  for (let j = 1; j < keys.length; j++) if (startOf(keys[j]!, style) <= t) current = j;
  const key = keys[current]!;
  if (current === 0) return { [key.pose]: 1 };

  const start = startOf(key, style);
  const m = style.ease(progress(t, start, start + style.duration));
  const before = poseWeights(keys.slice(0, current), start, style);
  const out: PoseWeights = {};
  for (const [pose, w] of Object.entries(before) as [PoseName, number][]) out[pose] = (1 - m) * w;
  out[key.pose] = (out[key.pose] ?? 0) + m;
  return out;
}

/** A pose mixed from several: strokes and nodes are weighted sums. */
export function mixPose(rig: RigCharacter, weights: PoseWeights): { strokes: number[][]; nodes: Point[] } {
  const parts = (Object.entries(weights) as [PoseName, number][]).filter(([, w]) => w > 1e-5);
  const strokes = rig.names.map((_, s) => {
    const out = new Array<number>(rig.poses[parts[0]![0]].strokes[s]!.length).fill(0);
    for (const [pose, w] of parts) rig.poses[pose].strokes[s]!.forEach((v, i) => (out[i]! += v * w));
    return out;
  });
  const nodes = rig.node_names.map((_, n): Point => {
    let x = 0, y = 0;
    for (const [pose, w] of parts) {
      const [px, py] = rig.poses[pose].nodes[n]!;
      x += px * w;
      y += py * w;
    }
    return [x, y];
  });
  return { strokes, nodes };
}

import { clamp } from '../lib/anim';
import { mixPose, poseWeights, type Keyframe } from './pose';
import { EYE, MOTION, RIG, type Point, type Who } from './rig';

/** Where a character stands on screen: x of the feet, y of the ground, pixels per rig unit. */
export interface Placement {
  x: number;
  base: number;
  scale: number;
}

/** Acting on top of the pose: eye shape, lashes, head nod, a shake of the eye, where to look. */
export interface Face {
  sx: number;
  sy: number;
  lash?: number;
  nod?: number;
  shake?: number;
  /** Screen point to look at. Eve's pupil uses it; Alice and Bob turn their eye dot to it. */
  look: Point;
}

export interface Stroke {
  part: string;
  d: string;
  opacity: number;
  /** Eve's notebook and notes are drawn over her body; the notebook is filled. */
  prop: boolean;
  filled: boolean;
}

export interface FigureFrame {
  who: Who;
  color: string;
  light: string;
  strokes: Stroke[];
  dots: { x: number; y: number; r: number }[];
  /** Screen position of a rig node. */
  node: (name: string) => Point;
  /** Top of the head, where reaction marks sit. */
  top: Point;
}

export const STROKE_WIDTH = 2.7;

const HEAD_FIRST_POINT: Partial<Record<Who, number>> = { alice: 16, bob: 24 };
const EYE_TRAVEL: Partial<Record<Who, Point>> = { alice: [0.055, 0.045], bob: [0.085, 0.05] };
const FACING: Record<Who, 1 | -1> = { alice: 1, bob: -1, eve: -1 };
const ARM = ['upper_arm', 'forearm'] as const;
const PROPS = new Set(['notebook', 'notes']);
const HIDDEN_NODES = new Set(['neck', 'left_hip', 'right_hip']);

const bounds = (q: readonly number[]) => {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (let i = 0; i < q.length; i += 2) {
    x0 = Math.min(x0, q[i]!); x1 = Math.max(x1, q[i]!);
    y0 = Math.min(y0, q[i + 1]!); y1 = Math.max(y1, q[i + 1]!);
  }
  return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, rx: (x1 - x0) / 2, ry: (y1 - y0) / 2 };
};

/** The character at time t: pose blend, follow-through, breathing, gaze and face, projected to screen. */
export function solveFigure(who: Who, keys: readonly Keyframe[], t: number, at: Placement, face: Face): FigureFrame {
  const rig = RIG[who];
  const style = MOTION[who];
  const weights = poseWeights(keys, t, style);
  const { strokes, nodes } = mixPose(rig, weights);
  const s = (name: string) => rig.names.indexOf(name);
  const n = (name: string) => rig.node_names.indexOf(name);

  // Follow-through: the gesturing arm runs behind the body, re-attached at the shoulder, and drifts a little.
  if (style.armLag || style.drift[0]) {
    const late = style.armLag ? mixPose(rig, poseWeights(keys, t - style.armLag, style)) : { strokes, nodes };
    const [sx, sy] = nodes[n('front_shoulder')]!;
    const [lx, ly] = late.nodes[n('front_shoulder')]!;
    const dx = sx - lx, dy = sy - ly;
    const amp = 0.35 + 0.65 * (1 - (weights.idle ?? 0));
    const hx = style.drift[0] * amp * Math.sin(t * 2 * Math.PI * 0.31);
    const hy = style.drift[1] * amp * Math.sin(t * 2 * Math.PI * 0.23 + 1.3);
    ARM.forEach((part, segment) => {
      const q = late.strokes[s(part)]!;
      const count = q.length / 2;
      strokes[s(part)] = q.map((v, i) => {
        const along = Math.floor(i / 2) / (count - 1);
        const f = segment === 0 ? 0.4 * along : 0.4 + 0.6 * along;
        return v + (i % 2 ? dy + hy * f : dx + hx * f);
      });
    });
    for (const [part, f] of [['elbow', 0.4], ['hand', 1]] as const) {
      const [qx, qy] = late.nodes[n(part)]!;
      nodes[n(part)] = [qx + dx + hx * f, qy + dy + hy * f];
    }
  }

  const breath = 1 + style.breath * Math.sin(t * 2 * Math.PI * 0.22 + at.x);
  const toX = (v: number) => at.x + v * at.scale;
  const toY = (v: number) => at.base - v * at.scale * breath;
  const head = strokes[s('head')]!;
  const eye = n(EYE[who]);
  const radius: Record<string, number> = {};

  if (who === 'eve') {
    // The pupil sits in the middle of the lens and turns towards what Eve is watching.
    const { cx, cy, rx, ry } = bounds(head);
    const vx = (face.look[0] - toX(cx)) / at.scale;
    const vy = (toY(cy) - face.look[1]) / at.scale;
    const d = Math.hypot(vx, vy) || 1;
    const reach = Math.min(1, (d * at.scale) / 260);
    nodes[eye] = [cx + (vx / d) * reach * rx * 0.5, cy + (vy / d) * reach * ry * 0.38];
  }

  actFace(who, face, head, nodes, eye, at, breath);
  radius[EYE[who]] = clamp(face.sy * 1.3 - 0.25, 0, 1.15);

  const xy = (q: number[], j: number) => `${toX(q[j]!).toFixed(1)},${toY(q[j + 1]!).toFixed(1)}`;
  const curve = (q: number[], j: number) => `C${xy(q, j + 2)} ${xy(q, j + 4)} ${xy(q, j + 6)}`;
  const out: Stroke[] = rig.names.map((part, i) => {
    const q = strokes[i]!;
    const filled = part === 'notebook';
    let d = '';
    for (let j = 0; j < q.length; j += 8) d += (filled && j > 0 ? '' : `M${xy(q, j)}`) + curve(q, j);
    return { part, d: filled ? d + 'Z' : d, opacity: rig.opacity[i]!, prop: PROPS.has(part), filled };
  });

  const screen = (p: Point): Point => [toX(p[0]), toY(p[1])];
  const dots = rig.node_names.flatMap((name, i) => {
    if (HIDDEN_NODES.has(name)) return [];
    const [x, y] = screen(nodes[i]!);
    return [{ x, y, r: at.scale * (name === 'pupil' ? 0.1 : 0.034) * (radius[name] ?? 1) }];
  });

  let top: Point = [0, -Infinity];
  for (let i = 0; i < head.length; i += 2) if (head[i + 1]! > top[1]) top = [head[i]!, head[i + 1]!];

  return {
    who,
    color: rig.color,
    light: rig.light,
    strokes: out,
    dots,
    node: name => screen(nodes[n(name)]!),
    top: screen(top),
  };
}

/** Squint, lash flutter, eye direction and nod, applied to the head stroke and the eye node in place. */
function actFace(who: Who, f: Face, head: number[], nodes: Point[], eye: number, at: Placement, breath: number): void {
  const first = HEAD_FIRST_POINT[who] ?? 0;
  const [cx, cy] = who === 'eve' ? ((b => [b.cx, b.cy])(bounds(head)) as Point) : nodes[eye]!;

  if (who === 'alice' && f.lash !== undefined && f.lash !== 1) {
    for (let lash = 0; lash < 3; lash++) {
      const root = 2 * (first + 16 + 4 * lash);
      for (let i = root + 2; i < root + 8; i += 2) {
        head[i] = head[root]! + (head[i]! - head[root]!) * f.lash;
        head[i + 1] = head[root + 1]! + (head[i + 1]! - head[root + 1]!) * f.lash;
      }
    }
  }
  for (let i = 2 * first; i < head.length; i += 2) {
    head[i] = cx + (head[i]! - cx) * f.sx;
    head[i + 1] = cy + (head[i + 1]! - cy) * f.sy;
  }

  if (who === 'eve') {
    const [px, py] = nodes[eye]!;
    nodes[eye] = [px, cy + (py - cy) * f.sy];
  } else {
    const vx = (f.look[0] - at.x) / at.scale - cx;
    const vy = (at.base - f.look[1]) / (at.scale * breath) - cy;
    const d = Math.hypot(vx, vy) || 1;
    const [tx, ty] = EYE_TRAVEL[who]!;
    nodes[eye] = [cx + (vx / d) * tx + (f.shake ?? 0) * tx * 0.9, cy + (vy / d) * ty * f.sy];
  }

  const angle = -FACING[who] * (f.nod ?? 0);
  if (angle) {
    const px = head[0]!, py = head[1]!, c = Math.cos(angle), s = Math.sin(angle);
    const turn = (x: number, y: number): Point => [px + (x - px) * c - (y - py) * s, py + (x - px) * s + (y - py) * c];
    for (let i = 0; i < head.length; i += 2) [head[i], head[i + 1]] = turn(head[i]!, head[i + 1]!);
    nodes[eye] = turn(...nodes[eye]!);
  }
}

import { STROKE_WIDTH, type FigureFrame } from './figure';
import { COLOR, FONT } from './palette';
import type { Point } from './rig';

/** A character: a faint wide halo under a crisp light line, joints as dots, Eve's notebook on top. */
export function Figure({ frame }: { frame: FigureFrame }) {
  const body = frame.strokes.filter(s => !s.prop);
  const props = frame.strokes.filter(s => s.prop);
  const line = (s: FigureFrame['strokes'][number]) => (
    <path key={s.part} data-part={s.part} d={s.d} strokeOpacity={s.opacity} fill={s.filled ? COLOR.night : undefined} />
  );
  return (
    <g data-character={frame.who} fill="none" stroke={frame.color} strokeLinecap="round" strokeLinejoin="round">
      <g strokeWidth={STROKE_WIDTH * 3.4}>
        {frame.strokes.map(s => <path key={s.part} d={s.d} strokeOpacity={0.08 * s.opacity} />)}
      </g>
      <g stroke={frame.light} strokeWidth={STROKE_WIDTH}>{body.map(line)}</g>
      {frame.dots.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={d.r} fill={frame.light} stroke="none" />)}
      <g stroke={frame.light} strokeWidth={STROKE_WIDTH}>{props.map(line)}</g>
    </g>
  );
}

/** A value on the line: a pill with the number in the sender's colour. */
export function Capsule({ at, label, color, opacity, scale = 1 }: { at: Point; label: string; color: string; opacity: number; scale?: number }) {
  if (opacity <= 0.001) return null;
  const w = (label.length * 24 + 44) * scale, h = 64 * scale, grow = 0.85 + 0.15 * opacity;
  return (
    <g opacity={opacity} transform={`translate(${at[0]},${at[1]}) scale(${grow})`}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h / 2} fill={COLOR.night} stroke={color} strokeWidth={2.4} />
      <text y={13 * scale} fontSize={38 * scale} fontFamily={FONT.mono} fontWeight={700} fill={color} textAnchor="middle">{label}</text>
    </g>
  );
}

export function Padlock({ at, opacity }: { at: Point; opacity: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity} transform={`translate(${at[0]},${at[1]})`} fill="none" stroke={COLOR.ink} strokeWidth={3}>
      <path d="M-9,-4 V-12 A9,9 0 0 1 9,-12 V-4" />
      <rect x={-14} y={-4} width={28} height={22} rx={4} fill={COLOR.night} />
    </g>
  );
}

/** Bob's die. While it spins the face flickers through 1…10. */
export function Die({ at, value, spinning, angle, opacity, t }: { at: Point; value: number; spinning: boolean; angle: number; opacity: number; t: number }) {
  const shown = spinning ? 1 + (Math.floor(t * 14) % 10) : value;
  return (
    <g opacity={opacity} transform={`translate(${at[0]},${at[1]}) rotate(${angle})`}>
      <rect x={-38} y={-38} width={76} height={76} rx={16} fill={COLOR.night} stroke={COLOR.bob} strokeWidth={3} />
      <text y={14} fontSize={40} fontFamily={FONT.mono} fontWeight={700} fill={COLOR.bob} textAnchor="middle">{shown}</text>
    </g>
  );
}

/** A '?' or '!' that pops over a head. */
export function ReactionMark({ top, symbol, color, opacity }: { top: Point; symbol: string; color: string; opacity: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity} transform={`translate(${top[0]},${top[1] - 46}) scale(${0.6 + 0.4 * opacity})`}>
      <text fontSize={64} fontFamily={FONT.sans} fontWeight={700} fill={color} textAnchor="middle">{symbol}</text>
    </g>
  );
}

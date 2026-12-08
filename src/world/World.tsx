import { useState, type KeyboardEvent } from 'react';
import { CAST } from './cast';
import { Director } from './director';
import { HIT, LINE_Y, SPOT, STAGE, VIEW, DICE_AT } from './layout';
import { COLOR, FONT, colorOf } from './palette';
import { Capsule, Die, Figure, Padlock, ReactionMark } from './parts';
import { CAST_ORDER, type Who } from './rig';
import { composeScene } from './scene';
import { useClock } from './useClock';
import styles from './World.module.css';

const prefersStill = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** One director per scene, created once. Pass it to <World> and give it cues from the page. */
export function useDirector(): Director {
  const [director] = useState(() => new Director(prefersStill()));
  return director;
}

interface WorldProps {
  director: Director;
  label: string;
  onPick?: (who: Who) => void;
}

const glow = { alice: 0.2, bob: 0.2, eve: 0.24 } as const;

/** The world of the series: Alice and Bob on both ends of the line, Eve listening from the top right. */
export function World({ director, label, onPick }: WorldProps) {
  const t = useClock();
  const frame = composeScene(director, t);
  const mid = (STAGE.alice.x + STAGE.bob.x) / 2;

  const pick = (who: Who) => {
    director.greet(who);
    onPick?.(who);
  };
  const onKey = (who: Who) => (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      pick(who);
    }
  };

  return (
    <svg className={styles.svg} viewBox={`0 0 ${VIEW.width} ${VIEW.height}`} role="group" aria-label={label}>
      <defs>
        {CAST_ORDER.map(who => (
          <radialGradient key={who} id={`glow-${who}`}>
            <stop offset="0" stopColor={colorOf(who)} stopOpacity={glow[who]} />
            <stop offset="1" stopColor={colorOf(who)} stopOpacity="0" />
          </radialGradient>
        ))}
      </defs>

      <g opacity={frame.wire.opacity} fill={frame.wire.color}>
        <path d={`M${SPOT.alice[0]},${LINE_Y} L${SPOT.bob[0]},${LINE_Y}`} stroke={frame.wire.color} strokeWidth={frame.wire.width} strokeLinecap="round" />
        <circle cx={SPOT.alice[0]} cy={LINE_Y} r={7} />
        <circle cx={SPOT.bob[0]} cy={LINE_Y} r={7} />
      </g>
      <text x={mid} y={LINE_Y + 44} className={styles.caption}>линия: видят все, и Ева</text>
      <path
        d={`M${mid},${LINE_Y} C${mid + 30},${LINE_Y - 120} ${STAGE.eve.x - 160},${STAGE.eve.base + 80} ${STAGE.eve.x - 40},${STAGE.eve.base + 6}`}
        stroke={COLOR.eve} strokeWidth={2} strokeDasharray="6 12" fill="none" opacity={0.35}
      />
      <ellipse cx={STAGE.alice.x} cy={STAGE.alice.base - 200} rx={200} ry={260} fill="url(#glow-alice)" />
      <ellipse cx={STAGE.bob.x} cy={STAGE.bob.base - 200} rx={200} ry={260} fill="url(#glow-bob)" />
      <ellipse cx={STAGE.eve.x} cy={STAGE.eve.base - 170} rx={150} ry={230} fill="url(#glow-eve)" />

      {(['eve', 'alice', 'bob'] as const).map(who => <Figure key={who} frame={frame.figures[who]} />)}
      {CAST_ORDER.map(who => (
        <text key={who} x={STAGE[who].x} y={STAGE[who].base + (who === 'eve' ? 38 : 40)} fill={colorOf(who)}
          fontSize={who === 'eve' ? 26 : 28} fontFamily={FONT.sans} fontWeight={800} textAnchor="middle">
          {CAST[who].name}
        </text>
      ))}

      {frame.marks.map((m, i) => <ReactionMark key={i} top={m.at} symbol={m.symbol} color={colorOf(m.who)} opacity={m.opacity} />)}
      {frame.dice && <Die at={DICE_AT} t={t} {...frame.dice} />}
      {frame.flights.map(({ flight, at, opacity, lock, ghost }) => (
        <g key={`${flight.label}@${flight.start}`}>
          <Capsule at={at} label={flight.label} color={colorOf(flight.from)} opacity={opacity} scale={0.8} />
          {flight.lock && <Padlock at={[at[0] + (flight.label.length * 24 + 44) * 0.4 + 22, at[1] - 4]} opacity={lock} />}
          {ghost && <Capsule at={ghost.at} label={flight.label} color={COLOR.eve} opacity={ghost.opacity} scale={0.5} />}
        </g>
      ))}

      {CAST_ORDER.map(who => (
        <rect key={who} className={styles.hit} x={HIT[who].x} y={HIT[who].y} width={HIT[who].w} height={HIT[who].h}
          role="button" tabIndex={0} aria-label={CAST[who].name}
          onClick={() => pick(who)} onKeyDown={onKey(who)} />
      ))}
    </svg>
  );
}

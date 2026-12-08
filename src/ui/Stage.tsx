import { useEffect, useState } from 'react';
import { CAST } from '../world/cast';
import type { Director } from '../world/director';
import { colorOf } from '../world/palette';
import type { Who } from '../world/rig';
import { World } from '../world/World';
import styles from './Stage.module.css';

interface StageProps {
  director: Director;
  label: string;
  /** Also show how each one moves, not only who they are. */
  withHabits?: boolean;
}

/**
 * The scene in its frame, and under it a note about whoever was tapped.
 * The note stays until the reader closes it: ×, Escape, or a second tap on the same character.
 */
export function Stage({ director, label, withHabits }: StageProps) {
  const [picked, setPicked] = useState<Who | null>(null);

  useEffect(() => {
    if (!picked) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setPicked(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [picked]);

  const pick = (who: Who) => setPicked(current => (current === who ? null : who));
  const who = picked && CAST[picked];

  return (
    <div>
      <div className={styles.frame}>
        <World director={director} label={label} onPick={pick} />
      </div>
      <div className={styles.under} aria-live="polite">
        {picked && who ? (
          <div className={styles.note} style={{ borderColor: colorOf(picked) }}>
            <div>
              <b style={{ color: colorOf(picked) }}>{who.name}</b> <span className="dim">· {who.role}</span>
              <br />
              {who.line} {withHabits && <span className="dim">{who.habit}</span>}
            </div>
            <button type="button" className={styles.close} aria-label="Закрыть" onClick={() => setPicked(null)}>×</button>
          </div>
        ) : (
          <p className={styles.hint}>Нажми на героя, чтобы познакомиться.</p>
        )}
      </div>
    </div>
  );
}

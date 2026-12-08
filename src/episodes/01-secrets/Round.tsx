import { useEffect, useRef, useState } from 'react';
import { LinkCard, LinkCards } from '../../ui/LinkCard';
import { Page } from '../../ui/Page';
import { Stage } from '../../ui/Stage';
import { useDirector } from '../../world/World';
import { START, deriveRound, reroll, type RoundInput } from './state';
import { KNOWLEDGE, STEPS, cueQuestion } from './steps';
import styles from './Round.module.css';

const QUESTION_STEP = STEPS.findIndex(s => s.title === 'Вопрос');
const ANSWER_STEP = STEPS.findIndex(s => s.title === 'Ответ');

/** Page 1, «Секреты»: one Schnorr round on the teaching numbers, step by step, in sync with the scene. */
export default function Round() {
  const director = useDirector();
  const [step, setStep] = useState(0);
  const [input, setInput] = useState<RoundInput>(START);
  const round = deriveRound(input);
  const current = STEPS[step]!;
  const last = step === STEPS.length - 1;

  const go = (to: number) => {
    const next = (to + STEPS.length) % STEPS.length;
    const fresh = next === 0 && last ? START : { ...input, answered: input.answered || next >= ANSWER_STEP };
    setStep(next);
    setInput(fresh);
    STEPS[next]!.cue(director, deriveRound(fresh));
  };

  const roll = () => {
    const next = reroll(input);
    setInput(next);
    cueQuestion(director, deriveRound(next));
  };

  const pills = useRef<HTMLOListElement>(null);
  useEffect(() => {
    // Keep the current step in view inside the scrolling strip, without scrolling the page.
    const strip = pills.current, pill = strip?.children[step] as HTMLElement | undefined;
    if (strip && pill && strip.scrollWidth > strip.clientWidth) strip.scrollLeft = pill.offsetLeft - strip.offsetLeft - 16;
  }, [step]);

  // A chip pops in when it mounts, i.e. on the step where that number first appears.
  const chips = (side: 'alice' | 'line') =>
    KNOWLEDGE.filter(k => k.side === side && step >= k.from).map(k => (
      <span key={k.from + k.tone} className={`${styles.chip} ${k.tone} ${k.from === step ? styles.fresh : ''}`}>
        {k.text(round)}
      </span>
    ));

  return (
    <Page
      crumbs={[{ label: 'Блокнот Евы', to: '/' }, { label: 'страница 1' }]}
      title="Секреты"
      lead="Ева слышит каждое слово. Алиса докажет Бобу, что знает секрет, а Ева его так и не узнает."
      footer={<><b className="ev">Страница первая. Секреты.</b> Ева записала каждое слово. Секрета там нет.<br /></>}
    >
      <main className={`wrap ${styles.layout}`}>
        <div className={styles.stage}>
          <Stage director={director} label="Алиса и Боб по разные стороны линии связи, Ева наблюдает. Нажми на героя." />
        </div>

        <div>
          <ol className={styles.steps} ref={pills} aria-label="Шаги раунда">
            {STEPS.map((s, i) => (
              <li key={s.title}>
                <button
                  type="button"
                  className={i === step ? styles.current : i < step ? styles.done : undefined}
                  aria-current={i === step ? 'step' : undefined}
                  onClick={() => go(i)}
                >
                  {i + 1}. {s.title}
                </button>
              </li>
            ))}
          </ol>

          <p className={styles.voice}>{current.voice}</p>
          <div className={styles.board} aria-live="polite">{current.board(round)}</div>

          <div className={styles.nav}>
            <button type="button" onClick={() => go(step - 1)} disabled={step === 0}>← Назад</button>
            <button type="button" className="primary" onClick={() => go(step + 1)}>{last ? 'Сначала ↺' : 'Дальше →'}</button>
            {step === QUESTION_STEP && <button type="button" onClick={roll}>🎲 Бросить кубик за Боба</button>}
          </div>

          <div className={styles.knowledge}>
            <div><span className={`${styles.side} x`}>только у Алисы</span>{chips('alice')}</div>
            <div><span className={styles.side}>на линии · видят Боб и Ева</span>{step >= 1 ? chips('line') : <span className="dim">пока ничего</span>}</div>
          </div>
          <p className={`dim ${styles.small}`}>Учебные числа: p = 23, q = 11, g = 2. На них секрет подбирается перебором, настоящий обмен в лаборатории.</p>
        </div>
      </main>

      <section className="wrap section">
        <h2>Ещё на этой странице</h2>
        <LinkCards>
          <LinkCard to="/01/eve" tone="ev" kicker="Игра" title="Сыграй за Еву" text="Угадай вопрос Боба и попробуй его обмануть." />
          <LinkCard to="/01/theory" tone="x" kicker="Теория" title="Почему это работает" text="Формулы без упрощений: проверка, порядок, нулевое разглашение." />
          <LinkCard to="01/lab/" external tone="c" kicker="Лаборатория" title="Настоящий обмен" text="3072 бита, два изолированных окна, всё в браузере." />
        </LinkCards>
      </section>
    </Page>
  );
}

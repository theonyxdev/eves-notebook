import type { ReactNode } from 'react';
import { sup } from '../../lib/sup';
import type { Director } from '../../world/director';
import type { Round } from './state';
import styles from './Round.module.css';

export interface Step {
  title: string;
  /** The voice line from the video, word for word. */
  voice: string;
  /** The formula, then the same formula with the numbers of this round. */
  board: (r: Round) => ReactNode;
  /** Stage directions for the scene. */
  cue: (d: Director, r: Round) => void;
}

/** Bob's die. Used by the "question" step and whenever the reader rolls for Bob. */
export function cueQuestion(d: Director, r: Round): void {
  d.roll(r.question)
    .effect('alice.surprise', 1, 1.2)
    .fly(`c = ${r.question}`, 'bob', 'alice', 1.1, 1.2)
    .gesture('alice', 'receive', 2.1, 0.9)
    .gesture('eve', 'write', 2.3, 1);
}

const Board = ({ general, worked, note }: { general: ReactNode; worked: ReactNode; note?: ReactNode }) => (
  <>
    <div className={styles.general}>{general}</div>
    <div className={styles.worked}>{worked}</div>
    {note && <div className={styles.note}>{note}</div>}
  </>
);

/** Bob's two independent paths to the same fingerprint, one under the other, and the verdict between them. */
const TwoWays = ({ leftLabel, rightLabel, left, right, sign }: { leftLabel: ReactNode; rightLabel: ReactNode; left: ReactNode; right: ReactNode; sign: ReactNode }) => (
  <div className={styles.two}>
    <div className={styles.path}>
      <div className={styles.label}>{leftLabel} <span className={styles.general}>gᶻ mod p</span></div>
      <div className={styles.result}>{left}</div>
    </div>
    <div className={styles.sign}>{sign}</div>
    <div className={styles.path}>
      <div className={styles.label}>{rightLabel} <span className={styles.general}>T · Yᶜ mod p</span></div>
      <div className={styles.result}>{right}</div>
    </div>
  </div>
);

export const STEPS: Step[] = [
  {
    title: 'Герои',
    voice: 'Алиса знает секретное число. Боб хочет убедиться, что оно у неё есть. Ева слышит каждое слово.',
    board: () => <Board general="секрет Алисы" worked={<span className="x">x = 7</span>} note="Его не увидит никто, даже Боб." />,
    cue: d => d.gesture('alice', 'curious', 0, 1.2).mark('bob', '?', 0, 2.4).effect('bob.squint', 0, 2.4),
  },
  {
    title: 'Отпечаток',
    voice: 'У секрета есть отпечаток: посчитать легко, обратно практически невозможно. Его знают все.',
    board: r => <Board general="Y = gˣ mod p" worked={<>{r.Y} = 2<span className="x">{sup(7)}</span> mod 23</>} note="По 13 найти 7 на больших числах не получится." />,
    cue: (d, r) =>
      d.gesture('alice', 'transfer', 0.2, 1.4)
        .fly(`Y = ${r.Y}`, 'alice', 'bob', 0.4, 1.4)
        .gesture('bob', 'receive', 1.6, 1)
        .gesture('eve', 'write', 2, 1.2),
  },
  {
    title: 'Маска',
    voice: 'Алиса берёт случайную маску и кладёт на стол её отпечаток. Передумать уже нельзя.',
    board: r => (
      <Board
        general="T = gʳ mod p"
        worked={<>{r.T} = 2<span className="r">{sup(r.mask)}</span> mod 23 <span className={styles.locked}>🔒 закреплено</span></>}
        note={<>Маска <span className="r">r = {r.mask}</span> случайная и новая в каждом раунде.{r.remasked && ' Новый вопрос после ответа значит новый раунд, поэтому маска новая.'}</>}
      />
    ),
    cue: (d, r) =>
      d.pose('alice', 'curious')
        .gesture('alice', 'transfer', 0.6, 1.4)
        .fly(`T = ${r.T}`, 'alice', 'bob', 0.8, 1.4, { lock: true })
        .gesture('bob', 'receive', 2, 0.8)
        .gesture('eve', 'write', 2.4, 1),
  },
  {
    title: 'Вопрос',
    voice: 'Только теперь Боб называет случайное число. Это его вопрос.',
    board: r => <Board general="c = случайное число от 1 до 10" worked={<span className="c">c = {r.question}</span>} note="Брось кубик сам: числа дальше пересчитаются." />,
    cue: cueQuestion,
  },
  {
    title: 'Ответ',
    voice: 'Алиса смешивает маску, вопрос и секрет. Отправляет только результат.',
    board: r => (
      <Board
        general="z = (r + c · x) mod q"
        worked={<>(<span className="r">{r.mask}</span> + <span className="c">{r.question}</span> · <span className="x">7</span>) mod 11 = {r.z}</>}
        note="Маска и секрет остаются у Алисы. По линии уходит одно число."
      />
    ),
    cue: (d, r) =>
      d.pose('alice', 'curious')
        .gesture('alice', 'transfer', 0.6, 1.4)
        .fly(`z = ${r.z}`, 'alice', 'bob', 0.8, 1.3)
        .pose('bob', 'receive', 1.9)
        .pose('bob', 'curious', 2.6)
        .gesture('eve', 'write', 2.2, 1.1),
  },
  {
    title: 'Проверка',
    voice: 'Отпечаток суммы собирается из отпечатков частей. Боб считает его двумя путями, и они сходятся.',
    board: r => (
      <>
        <TwoWays
          leftLabel="из ответа"
          rightLabel="из того, что на столе"
          left={<>2{sup(r.z)} mod 23 = {r.check.left}</>}
          right={<><span className="r">{r.T}</span> · <span className="x">13</span><span className="c">{sup(r.question)}</span> mod 23 = {r.check.right}</>}
          sign={<span className="c">=</span>}
        />
        <div className={`${styles.note} ${styles.verdict} c`}>Совпало: ответ связан и с маской, и с секретом. Принято.</div>
      </>
    ),
    cue: d =>
      d.effect('bob.squint', 0, 1.4)
        .pose('bob', 'curious')
        .gesture('bob', 'acknowledge', 1.5, 1.5)
        .effect('bob.nod', 1.6, 0.5)
        .effect('line.accepted', 1.4, 2.4)
        .effect('alice.joy', 1.6, 1.8)
        .effect('alice.hop', 1.7, 0.7)
        .gesture('alice', 'greet', 1.7, 1.5),
  },
  {
    title: 'Ева пробует',
    voice: 'Ева повторяет записанный разговор слово в слово. Но Боб задаёт новый вопрос, и старый ответ не сходится.',
    board: r => (
      <>
        <TwoWays
          leftLabel="старый ответ Евы"
          rightLabel={<>новый вопрос <span className="c">c = {r.replayQuestion}</span></>}
          left={<>2{sup(r.z)} mod 23 = {r.replay.left}</>}
          right={<>{r.T} · 13<span className="c">{sup(r.replayQuestion)}</span> mod 23 = <span className="bad">{r.replay.right}</span></>}
          sign={<span className="bad">≠</span>}
        />
        <div className={`${styles.note} ${styles.verdict} bad`}>Отклонено. Настоящая Алиса в новом раунде с новой маской ответила бы верно.</div>
      </>
    ),
    cue: (d, r) =>
      d.effect('alice.watchesEve', 0, 4)
        .effect('bob.watchesEve', 0, 4)
        .fly(`T = ${r.T}`, 'eve', 'bob', 0.2, 1.2, { ghost: false })
        .roll(r.replayQuestion, 1.4, 1.4)
        .fly(`c = ${r.replayQuestion}`, 'bob', 'eve', 2.6, 1, { ghost: false })
        .mark('eve', '!', 2.9, 1.3)
        .effect('eve.panic', 2.9, 1.3)
        .fly(`z = ${r.z}`, 'eve', 'bob', 3.8, 1, { ghost: false })
        .effect('line.rejected', 4.8, 2.2)
        .effect('bob.shake', 4.9, 1.1)
        .effect('eve.flinch', 5, 1.6),
  },
  {
    title: 'Итог',
    voice: 'Ева записала каждое слово. Секрета там нет. Страница первая. Секреты.',
    board: r => (
      <Board
        general="в блокноте Евы"
        worked={<span className="ev">Y = 13 · T = {r.T} · c = {r.question} · z = {r.z}</span>}
        note={<>А <span className="x">x = ?</span> Из этих чисел секрет не достать.</>}
      />
    ),
    cue: d =>
      d.gesture('eve', 'write', 0, 2.4)
        .effect('eve.squint', 0, 2.4)
        .mark('eve', '?', 0.8, 2.2)
        .effect('alice.watchesEve', 0, 3)
        .effect('bob.watchesEve', 0, 3),
  },
];

/** The knowledge strip: who knows which number, and from which step on. */
export const KNOWLEDGE: { side: 'alice' | 'line'; tone: string; text: (r: Round) => string; from: number }[] = [
  { side: 'alice', tone: 'x', text: () => 'x = 7', from: 0 },
  { side: 'alice', tone: 'r', text: r => `r = ${r.mask}`, from: 2 },
  { side: 'line', tone: '', text: r => `Y = ${r.Y}`, from: 1 },
  { side: 'line', tone: '', text: r => `T = ${r.T}`, from: 2 },
  { side: 'line', tone: 'c', text: r => `c = ${r.question}`, from: 3 },
  { side: 'line', tone: '', text: r => `z = ${r.z}`, from: 4 },
];

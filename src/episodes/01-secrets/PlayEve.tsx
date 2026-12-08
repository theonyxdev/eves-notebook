import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { forgeCommitment, randomInt, verify } from '../../crypto/schnorr';
import { sup } from '../../lib/sup';
import { Page } from '../../ui/Page';
import { Stage } from '../../ui/Stage';
import type { Director } from '../../world/director';
import { useDirector } from '../../world/World';
import styles from './PlayEve.module.css';

const QUESTIONS = Array.from({ length: 10 }, (_, i) => i + 1);

interface Attempt {
  guess: number;
  z: number;
  T: number;
  question: number;
  left: number;
  right: number;
  ok: boolean;
}

/** One forgery: Eve picks z, bends T to her guess, then Bob rolls honestly. */
function forge(guess: number): Attempt {
  const z = randomInt(0, 10);
  const T = forgeCommitment(z, guess);
  const question = randomInt(1, 10);
  return { guess, z, T, question, ...verify(T, question, z) };
}

function stage(d: Director, a: Attempt): void {
  d.fly(`T = ${a.T}`, 'eve', 'bob', 0, 1, { ghost: false })
    .roll(a.question, 1, 1.3)
    .fly(`z = ${a.z}`, 'eve', 'bob', 2.2, 0.9, { ghost: false });
  if (a.ok) d.effect('line.accepted', 3.1, 1.8).mark('eve', '!', 3.1, 1.4).gesture('bob', 'acknowledge', 3.1, 1.3);
  else d.effect('line.rejected', 3.1, 1.8).effect('bob.shake', 3.2, 1).effect('eve.flinch', 3.3, 1.2);
}

export default function PlayEve() {
  const director = useDirector();
  const [guess, setGuess] = useState(3);
  const [tally, setTally] = useState({ tries: 0, wins: 0 });
  const [log, setLog] = useState<ReactNode>(<span className="dim">Здесь появится раунд Евы.</span>);

  const once = () => {
    const a = forge(guess);
    setTally(s => ({ tries: s.tries + 1, wins: s.wins + Number(a.ok) }));
    setLog(
      <>
        Ева угадывает <span className="c">c = {a.guess}</span><br />
        выбирает z = {a.z}<br />
        подгоняет T = 2{sup(a.z)} · 13⁻{sup(a.guess)} mod 23 = {a.T}<br />
        Боб бросает кубик: <span className="c">c = {a.question}</span><br />
        {a.left} {a.ok ? '=' : '≠'} {a.right} · <b className={a.ok ? 'c' : 'bad'}>{a.ok ? 'принято: Ева угадала вопрос' : 'отклонено'}</b>
      </>,
    );
    stage(director, a);
  };

  const thousand = () => {
    const wins = Array.from({ length: 1000 }, () => forge(guess)).filter(a => a.ok).length;
    setTally(s => ({ tries: s.tries + 1000, wins: s.wins + wins }));
    setLog(
      <>
        1000 подделок с угадыванием <span className="c">c = {guess}</span>.<br />
        Прошло: <b className="ev">{wins}</b>, примерно каждая десятая.<br /><br />
        <span className="dim">На настоящих числах вариантов ≈ 2³⁰⁷¹, и шанс угадать ничтожен.</span>
      </>,
    );
  };

  const rate = tally.tries ? (100 * tally.wins) / tally.tries : 0;
  return (
    <Page
      crumbs={[{ label: 'Блокнот Евы', to: '/' }, { label: 'страница 1', to: '/01' }, { label: 'игра' }]}
      title={<>Сыграй за <span className="ev">Еву</span></>}
      lead={<>Секрета у Евы нет. Но если заранее угадать вопрос Боба, раунд можно собрать задом наперёд: выбрать ответ z, а отпечаток маски подогнать, <span className="mono">T = gᶻ · Y⁻ᶜ mod p</span>.</>}
    >
      <main className="wrap">
        <div className={styles.scene}><Stage director={director} label="Ева пытается обмануть Боба" /></div>
        <div className={styles.game}>
          <div>
            <p><b>Угадай вопрос Боба.</b> Он бросает кубик честно, от 1 до 10.</p>
            <div className={styles.guess} role="group" aria-label="Вопрос, который угадывает Ева">
              {QUESTIONS.map(q => (
                <button key={q} type="button" aria-pressed={q === guess} onClick={() => setGuess(q)}>{q}</button>
              ))}
            </div>
            <div className={styles.actions}>
              <button type="button" className="eve" onClick={once}>Отправить подделку</button>
              <button type="button" onClick={thousand}>Попробовать 1000 раз</button>
            </div>
          </div>
          <div className={styles.panel}>
            <div className={styles.log} aria-live="polite">{log}</div>
            <div className={styles.meter}><i style={{ width: `${rate}%` }} /></div>
            <div className="dim">
              {tally.tries ? `Попыток: ${tally.tries}, прошло: ${tally.wins} (${Math.round(rate)}%). Ожидание при 10 вариантах: 10%.` : 'Попыток пока нет.'}
            </div>
          </div>
        </div>
        <p className={styles.after}>
          В учебном примере вопросов 10, и подделка проходит примерно в одном случае из десяти. В настоящем обмене вопрос выбирается из ≈ 2³⁰⁷¹ вариантов. Поэтому маска закрепляется до вопроса: тогда подогнать ответ заранее нельзя. <Link to="/01/theory">Подробнее в теории</Link>.
        </p>
        <p><Link to="/01">← К раунду</Link></p>
      </main>
    </Page>
  );
}

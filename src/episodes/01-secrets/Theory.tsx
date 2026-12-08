import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { randomInt, simulate } from '../../crypto/schnorr';
import { sup } from '../../lib/sup';
import { Page } from '../../ui/Page';
import styles from './Theory.module.css';

function Section({ n, title, open, children }: { n: string; title: string; open?: boolean; children: ReactNode }) {
  return (
    <details className={styles.section} open={open}>
      <summary><span className={styles.n}>{n}</span>{title}</summary>
      <div className={styles.body}>{children}</div>
    </details>
  );
}

/** A transcript that passes Bob's check, made without the secret: pick c and z first, then T. */
function Simulator() {
  const [run, setRun] = useState<ReturnType<typeof simulate> | null>(null);
  return (
    <>
      <div className="calc">
        {run ? (
          <>
            сначала <span className="c">c = {run.question}</span> и z = {run.z}, потом T = 2{sup(run.z)} · 13⁻{sup(run.question)} mod 23 = {run.T}
            <br />
            проверка: 2{sup(run.z)} mod 23 = {run.check.left}, {run.T} · 13{sup(run.question)} mod 23 = {run.check.right} ·{' '}
            <b className="c">сходится</b>, а x = 7 не понадобился
          </>
        ) : <span className="dim">нажми кнопку ниже</span>}
      </div>
      <button type="button" onClick={() => setRun(simulate(randomInt(1, 10), randomInt(0, 10)))}>Сделать запись без секрета</button>
    </>
  );
}

export default function Theory() {
  return (
    <Page
      crumbs={[{ label: 'Блокнот Евы', to: '/' }, { label: 'страница 1', to: '/01' }, { label: 'теория' }]}
      title="Почему это работает"
      lead="Ролик упрощает. Здесь точные формулы на тех же учебных числах: p = 23, q = 11, g = 2, x = 7."
    >
      <main className="wrap">
        <div className={styles.list}>
          <Section n="01" title="Что такое «отпечаток»" open>
            <p>Отпечаток числа x здесь значит <span className="mono">Y = gˣ mod p</span>: возвести g в степень и взять остаток от деления на p. Вперёд это быстро даже для огромных чисел. Обратно, по Y найти x, это задача дискретного логарифма. Для хорошо выбранной группы на 3072 битах её не решают за разумное время.</p>
            <div className="calc"><span className="x">x = 7</span> → 2⁷ mod 23 = <b>13</b> = Y<br /><span className="dim">обратно на учебных числах: перебрать 0…10 и найти, где получится 13</span></div>
            <p className="dim">Это не хеш. У этого «отпечатка» есть свойство, которого у хеша нет, и на нём держится вся проверка.</p>
          </Section>

          <Section n="02" title="Почему проверка работает">
            <p>Отпечаток суммы собирается из отпечатков частей:</p>
            <div className="calc">g^(<span className="r">r</span> + <span className="c">c</span>·<span className="x">x</span>) = g^<span className="r">r</span> · (g^<span className="x">x</span>)^<span className="c">c</span> = <span className="r">T</span> · <span className="x">Y</span>^<span className="c">c</span> (mod p)</div>
            <p>Ответ Алисы z = r + c·x. Боб считает отпечаток ответа gᶻ сам. А потом собирает его же из того, что уже лежит на столе: T и Y. Если оба пути дают одно число, ответ связан и с маской, и с секретом. Сам x Боб при этом не видит.</p>
            <p className="dim">Почему «mod 11» в ответе: g = 2 по модулю 23 повторяется каждые 11 шагов (2¹¹ mod 23 = 1), поэтому показатель можно считать по модулю q = 11.</p>
          </Section>

          <Section n="03" title="Почему важен порядок">
            <p>Маска закреплена до вопроса. Если бы Алиса узнала вопрос раньше, ей не понадобился бы секрет: подделка из игры <Link to="/01/eve">«Сыграй за Еву»</Link> работает ровно тогда, когда вопрос известен заранее.</p>
            <p>А если вопрос не известен, верно ответить на любой вопрос может только тот, кто знает x. Строго это так: два верных ответа на разные вопросы при одной маске выдают x (раздел 05). Значит, тот, кто умеет отвечать на любой вопрос, секрет знает.</p>
          </Section>

          <Section n="04" title="Почему Ева ничего не узнаёт">
            <p>Ответ z = r + c·x прикрыт свежей случайной маской r, поэтому сам по себе выглядит случайным числом. Сильнее: запись «T, c, z», которая проходит проверку, можно сделать вообще без секрета, задом наперёд. Выбрать c и z, затем посчитать T.</p>
            <Simulator />
            <p className={styles.after}>Такие записи выглядят точно как настоящие. Значит, в настоящей записи секрета тоже нет: всё, что видела Ева, можно было нарисовать, не зная x. Это свойство называется нулевым разглашением. Для этой схемы оно доказано при честном проверяющем, который выбирает вопрос случайно (HVZK).</p>
          </Section>

          <Section n="05" title="Почему маску нельзя повторять">
            <p>Если Алиса ответит на два разных вопроса с одной и той же маской r = 5, секрет вычисляется из двух ответов:</p>
            <div className="calc">c₁ = 3 → z₁ = (5 + 3·7) mod 11 = 4<br />c₂ = 8 → z₂ = (5 + 8·7) mod 11 = 6<br />x = (z₁ − z₂) · (c₁ − c₂)⁻¹ mod 11 = (−2) · (−5)⁻¹ mod 11 = <span className="x">7</span></div>
            <p>Поэтому в каждом раунде маска новая. В <Link to="/01">раунде на странице</Link> тоже: бросишь кубик после ответа, и Алиса начнёт новый раунд с новой маской.</p>
          </Section>

          <Section n="06" title="Настоящие числа">
            <p>В окне лаборатории обмен идёт на группе 15 из RFC 3526: p длиной 3072 бита, q = (p − 1)/2, g = 2. Секрет, маска и вопрос берутся из криптографического генератора браузера. Вопрос выбирается из ≈ 2³⁰⁷¹ вариантов.</p>
            <p>Число вариантов вопроса означает шанс угадать вопрос, это не стойкость. Стойкость держится на трудности дискретного логарифма: RFC 3526 оценивает эту группу в 130–210 бит. Вычислить секрет дешевле, чем угадать вопрос, но и то и другое недоступно.</p>
            <p className="dim">Это учебная реализация. Она не проверяет личность человека и не годится для паролей или кошельков.</p>
          </Section>
        </div>

        <p className={styles.after}><Link to="/01">← К раунду</Link> · <Link to="/01/eve">Сыграй за Еву</Link> · <Link to="/01/lab">Настоящий обмен</Link></p>
      </main>
    </Page>
  );
}

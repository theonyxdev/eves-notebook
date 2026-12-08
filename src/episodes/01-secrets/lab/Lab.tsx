import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Hex, Packet } from '../../../crypto/modp3072';
import { GROUP } from '../../../crypto/modp3072';
import { Page } from '../../../ui/Page';
import { Stage } from '../../../ui/Stage';
import type { Director } from '../../../world/director';
import { useDirector } from '../../../world/World';
import { useExchange, type LineEntry } from './useExchange';
import styles from './Lab.module.css';

const NAME: Record<Packet['type'], string> = {
  public: 'Y · отпечаток секрета',
  commitment: 'T · отпечаток маски',
  challenge: 'c · случайный вопрос',
  response: 'z · ответ',
};
const SYMBOL: Record<Packet['type'], string> = { public: 'Y', commitment: 'T', challenge: 'c', response: 'z' };
const valueOf = (p: Packet): Hex => (p.type === 'public' ? p.y : p.type === 'commitment' ? p.t : p.type === 'challenge' ? p.c : p.z);

/** 3072-bit numbers do not fit on a screen: head … tail, leading zeros dropped. */
const short = (hex: Hex, n = 12) => {
  const h = hex.replace(/^0+(?=.)/, '');
  return h.length <= 2 * n + 3 ? h : `${h.slice(0, n)}…${h.slice(-n)}`;
};

/** The scene follows the real exchange: every packet flies along the line, Eve copies it into her notebook. */
function stagePacket(d: Director, { from, packet }: LineEntry): void {
  const label = `${SYMBOL[packet.type]} = ${short(valueOf(packet), 2)}`;
  if (from === 'alice') {
    d.gesture('alice', 'transfer', 0, 1.2).fly(label, 'alice', 'bob', 0.2, 1.2, { lock: packet.type === 'commitment' }).gesture('bob', 'receive', 1.3, 0.8);
  } else {
    d.gesture('bob', 'greet', 0, 1).fly(label, 'bob', 'alice', 0.2, 1.2).gesture('alice', 'receive', 1.3, 0.8);
  }
  d.gesture('eve', 'write', 1.4, 1);
}

const download = (data: unknown) => {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: 'schnorr-transcript.json' });
  a.click();
  URL.revokeObjectURL(url);
};

/** One pair of threads with one secret. Remounted for a new secret. */
function Exchange({ director, onNewSecret }: { director: Director; onNewSecret: () => void }) {
  const { state, toAlice, toBob, hideSecret } = useExchange(entry => stagePacket(director, entry));
  const [corrupt, setCorrupt] = useState(false);
  const { alice, bob, line } = state;
  const rounds = line.filter(e => e.packet.type === 'commitment').length;
  const y = line.find(e => e.packet.type === 'public')?.packet;

  useEffect(() => {
    if (!bob.verdict) return;
    if (bob.verdict.accepted) {
      director.effect('line.accepted', 0, 2.4).effect('bob.nod', 0.1, 0.5).gesture('bob', 'acknowledge', 0, 1.4).effect('alice.joy', 0.2, 1.6).effect('alice.hop', 0.3, 0.7);
    } else {
      director.effect('line.rejected', 0, 2.4).effect('bob.shake', 0.1, 1.1).effect('alice.surprise', 0.3, 1.2);
    }
  }, [bob.verdict, director]);

  return (
    <>
      <div className={styles.sides}>
        <section className={`${styles.side} ${styles.alice}`} aria-label="Алиса">
          <div className={styles.who}><b>Алиса</b> · доказывает · свой поток</div>
          <div className={styles.label}>секрет x · только здесь</div>
          <div className={styles.value}>{alice.secret ? short(alice.secret) : '•••• •••• •••• ••••'}</div>
          <div className={styles.buttons}>
            <button type="button" className="primary" disabled={alice.phase !== 'ready' && alice.phase !== 'responded'} onClick={() => toAlice({ cmd: 'commit' })}>
              {rounds ? 'Новый раунд' : 'Начать раунд'}
            </button>
            <button type="button" disabled={alice.phase !== 'challenged'} onClick={() => toAlice({ cmd: 'respond', corrupt })}>Ответить</button>
            <button type="button" onClick={() => (alice.secret ? hideSecret() : toAlice({ cmd: 'reveal' }))}>{alice.secret ? 'Скрыть' : 'Показать секрет'}</button>
          </div>
          <label className={styles.check}><input type="checkbox" checked={corrupt} onChange={e => setCorrupt(e.target.checked)} /> Испортить ответ, чтобы увидеть отказ</label>
          <p className={styles.note} aria-live="polite">{alice.note}</p>
        </section>

        <section className={`${styles.side} ${styles.bob}`} aria-label="Боб">
          <div className={styles.who}><b>Боб</b> · проверяет · свой поток</div>
          <div className={styles.label}>отпечаток Y · закреплён</div>
          <div className={styles.value}>{y ? short(valueOf(y)) : 'жду Y'}</div>
          <div className={styles.buttons}>
            <button type="button" className={styles.bobPrimary} disabled={bob.phase !== 'committed'} onClick={() => toBob({ cmd: 'ask' })}>Задать вопрос</button>
            <button type="button" disabled={bob.phase !== 'answered'} onClick={() => toBob({ cmd: 'check' })}>Проверить</button>
          </div>
          <div className={styles.equation}>gᶻ ≟ T · Yᶜ (mod p)</div>
          {bob.verdict ? (
            <div className={bob.verdict.accepted ? styles.accepted : styles.rejected}>
              <b>{bob.verdict.accepted ? 'Принято: обе стороны сошлись' : 'Отклонено: стороны не сошлись'}</b>
              <div className={styles.sides2}>
                <span>gᶻ mod p</span><code>{short(bob.verdict.left, 10)}</code>
                <span>T · Yᶜ mod p</span><code>{short(bob.verdict.right, 10)}</code>
              </div>
            </div>
          ) : (
            <p className={styles.note} aria-live="polite">{bob.note}</p>
          )}
        </section>
      </div>

      <section className={styles.line} aria-label="Линия">
        <div className={styles.lineHead}>
          <span>линия · видят все, и Ева</span>
          <span>{rounds ? `раунд ${rounds}` : ''}</span>
        </div>
        {line.length === 0 && <p className={styles.note}>Потоки запускаются. Первым по линии пойдёт Y.</p>}
        <ol className={styles.packets}>
          {line.map(({ from, packet }, i) => (
            <li key={i} className={from === 'alice' ? styles.fromAlice : styles.fromBob}>
              <span className={styles.dir}>{from === 'alice' ? 'Алиса → Боб' : 'Боб → Алиса'}</span>
              <span className={styles.what}>{NAME[packet.type]}</span>
              <code>{short(valueOf(packet), 20)}</code>
            </li>
          ))}
        </ol>
        <p className={styles.note}>Числа сокращены, в каждом 768 шестнадцатеричных знаков. На линии нет ни x, ни r.</p>
        <details className={styles.json}>
          <summary>Полные числа в JSON</summary>
          <pre>{JSON.stringify({ group: GROUP, messages: line.map(e => e.packet) }, null, 2)}</pre>
        </details>
        <div className={styles.buttons}>
          <button type="button" disabled={!line.length} onClick={() => download({ group: GROUP, messages: line.map(e => e.packet) })}>Скачать обмен JSON</button>
          <button type="button" onClick={onNewSecret}>Новый секрет</button>
        </div>
      </section>
    </>
  );
}

/** Page 1, the lab: the same round as in the video, on a real 3072-bit group. */
export default function Lab() {
  const director = useDirector();
  const [secretNo, setSecretNo] = useState(0);
  const code = __REPO_URL__ && `${__REPO_URL__}/blob/main/src/crypto/modp3072.ts`;

  return (
    <Page
      crumbs={[{ label: 'Блокнот Евы', to: '/' }, { label: 'страница 1', to: '/01' }, { label: 'лаборатория' }]}
      title="Настоящий обмен"
      lead="Те же четыре сообщения, что в раунде, только числа по 3072 бита. Алиса и Боб работают в отдельных потоках браузера, а страница лишь передаёт сообщения между ними, как линия."
    >
      <main className="wrap">
        <div className={styles.scene}>
          <Stage director={director} label="Алиса и Боб обмениваются настоящими числами, Ева записывает" />
        </div>
        <ol className={styles.howto}>
          <li><b className="x">Алиса</b>: начать раунд, по линии уйдёт T</li>
          <li><b className="c">Боб</b>: задать случайный вопрос c</li>
          <li><b className="x">Алиса</b>: ответить числом z</li>
          <li><b className="c">Боб</b>: проверить</li>
        </ol>
        <Exchange key={secretNo} director={director} onNewSecret={() => setSecretNo(n => n + 1)} />

        <section className={styles.facts}>
          <h2>Что здесь настоящее</h2>
          <ul>
            <li>Группа 15 из RFC 3526: p длиной 3072 бита, q = (p − 1)/2, g = 2. Секрет, маска и вопрос берутся из криптографического генератора браузера.</li>
            <li>Вопрос выбирается из ≈ 2³⁰⁷¹ вариантов. Это шанс угадать вопрос, а не стойкость. Стойкость держится на трудности дискретного логарифма: RFC 3526 оценивает группу в 130–210 бит.</li>
            <li>Секрет x создаётся в потоке Алисы и не уходит на линию. Кнопка «Показать секрет» только выводит его в панель Алисы.</li>
            <li>Проверяется знание секрета для закреплённого Y, а не личность человека. Учебный код: не для паролей, кошельков и входа на сайты.</li>
          </ul>
          <p>
            <Link to="/01">← К раунду</Link> · <Link to="/01/theory">Почему это работает</Link>
            {code && <> · <a href={code}>Код протокола</a></>}
          </p>
        </section>
      </main>
    </Page>
  );
}

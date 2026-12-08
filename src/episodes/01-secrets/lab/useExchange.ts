import { useEffect, useReducer, useRef } from 'react';
import type { Hex, Packet, ProverPhase, Verdict, VerifierPhase } from '../../../crypto/modp3072';
import type { FromProver, FromVerifier, ToProver, ToVerifier } from './messages';

/** One message as it crossed the line, in order. */
export interface LineEntry {
  from: 'alice' | 'bob';
  packet: Packet;
}

export interface Exchange {
  line: LineEntry[];
  alice: { phase: ProverPhase | null; note: string; secret: Hex | null };
  bob: { phase: VerifierPhase | null; note: string; verdict: Verdict | null };
}

type Event =
  | { from: 'alice'; msg: FromProver }
  | { from: 'bob'; msg: FromVerifier }
  | { from: 'page'; hideSecret: true };

const START: Exchange = {
  line: [],
  alice: { phase: null, note: 'Запускаю поток Алисы…', secret: null },
  bob: { phase: null, note: 'Запускаю поток Боба…', verdict: null },
};

const ALICE_NOTE: Record<ProverPhase, string> = {
  ready: 'Готова. Секрет случайный, он не передаётся.',
  committed: 'T отправлено. Одноразовая маска r осталась здесь.',
  challenged: 'Вопрос получен. Могу ответить, не отправляя x.',
  responded: 'Ответ отправлен. Маска стёрта и больше не используется.',
};

const BOB_NOTE: Record<VerifierPhase, string> = {
  unregistered: 'Жду открытое значение Y.',
  ready: 'Y закреплено. Жду доказательство.',
  committed: 'T получено. Теперь мой случайный вопрос.',
  challenged: 'Вопрос c отправлен. Жду ответ.',
  answered: 'Ответ z получен. Можно проверять.',
  verified: 'Проверено. Можно начать новый раунд.',
};

function fromAlice(state: Exchange, msg: FromProver): Exchange {
  const a = state.alice;
  switch (msg.kind) {
    case 'packet': return { ...state, line: [...state.line, { from: 'alice', packet: msg.packet }] };
    case 'phase': return { ...state, alice: { ...a, phase: msg.phase, note: ALICE_NOTE[msg.phase] } };
    case 'secret': return { ...state, alice: { ...a, secret: msg.hex } };
    case 'error': return { ...state, alice: { ...a, note: 'Отклонено: ' + msg.message } };
  }
}

function fromBob(state: Exchange, msg: FromVerifier): Exchange {
  const b = state.bob;
  switch (msg.kind) {
    case 'packet': return { ...state, line: [...state.line, { from: 'bob', packet: msg.packet }] };
    case 'phase': return { ...state, bob: { ...b, phase: msg.phase, note: BOB_NOTE[msg.phase], verdict: msg.phase === 'verified' ? b.verdict : null } };
    case 'verdict': return { ...state, bob: { ...b, verdict: msg.verdict } };
    case 'error': return { ...state, bob: { ...b, note: 'Отклонено: ' + msg.message } };
  }
}

function reduce(state: Exchange, e: Event): Exchange {
  if (e.from === 'alice') return fromAlice(state, e.msg);
  if (e.from === 'bob') return fromBob(state, e.msg);
  return { ...state, alice: { ...state.alice, secret: null } };
}

/**
 * Alice and Bob each run in their own Web Worker. The page is the line: it carries every packet from one
 * thread to the other and sees all of them, like Eve. It never holds x or r.
 * For a new secret, remount the component that uses this hook: both threads are replaced.
 */
export function useExchange(onPacket?: (entry: LineEntry) => void) {
  const [state, dispatch] = useReducer(reduce, START);
  const alice = useRef<Worker>(null);
  const bob = useRef<Worker>(null);
  const onPacketRef = useRef(onPacket);
  onPacketRef.current = onPacket;

  useEffect(() => {
    const a = new Worker(new URL('./prover.worker.ts', import.meta.url), { type: 'module' });
    const b = new Worker(new URL('./verifier.worker.ts', import.meta.url), { type: 'module' });
    alice.current = a;
    bob.current = b;

    // Under StrictMode the effect runs twice; ignore anything a replaced thread still had in flight.
    const live = () => alice.current === a;
    a.onmessage = ({ data }: MessageEvent<FromProver>) => {
      if (!live()) return;
      dispatch({ from: 'alice', msg: data });
      if (data.kind === 'packet') {
        b.postMessage({ cmd: 'receive', packet: data.packet } satisfies ToVerifier);
        onPacketRef.current?.({ from: 'alice', packet: data.packet });
      }
    };
    b.onmessage = ({ data }: MessageEvent<FromVerifier>) => {
      if (!live()) return;
      dispatch({ from: 'bob', msg: data });
      if (data.kind === 'packet') {
        a.postMessage({ cmd: 'challenge', packet: data.packet } satisfies ToProver);
        onPacketRef.current?.({ from: 'bob', packet: data.packet });
      }
    };
    return () => {
      a.terminate();
      b.terminate();
    };
  }, []);

  return {
    state,
    toAlice: (m: ToProver) => alice.current?.postMessage(m),
    toBob: (m: ToVerifier) => bob.current?.postMessage(m),
    hideSecret: () => dispatch({ from: 'page', hideSecret: true }),
  };
}

/// <reference lib="webworker" />
// Alice's thread. The secret x is created here and never leaves: the page only receives Y, T and z.
import { Prover } from '../../../crypto/modp3072';
import type { FromProver, ToProver } from './messages';

const alice = new Prover();
const post = (m: FromProver) => postMessage(m);
const phase = () => post({ kind: 'phase', phase: alice.phase });

post({ kind: 'packet', packet: alice.publicMessage() });
phase();

onmessage = ({ data }: MessageEvent<ToProver>) => {
  try {
    if (data.cmd === 'commit') post({ kind: 'packet', packet: alice.commit() });
    if (data.cmd === 'challenge') alice.acceptChallenge(data.packet);
    if (data.cmd === 'respond') post({ kind: 'packet', packet: alice.respond(data.corrupt) });
    if (data.cmd === 'reveal') post({ kind: 'secret', hex: alice.reveal() });
    phase();
  } catch (e) {
    post({ kind: 'error', message: (e as Error).message });
  }
};

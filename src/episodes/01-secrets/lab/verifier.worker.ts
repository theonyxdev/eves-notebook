/// <reference lib="webworker" />
// Bob's thread. It knows only what came over the line, and decides by arithmetic alone.
import { Verifier, type Packet } from '../../../crypto/modp3072';
import type { FromVerifier, ToVerifier } from './messages';

const bob = new Verifier();
const post = (m: FromVerifier) => postMessage(m);

function receive(packet: Packet): void {
  if (packet.type === 'public') bob.enroll(packet);
  else if (packet.type === 'commitment') bob.acceptCommitment(packet);
  else if (packet.type === 'response') bob.acceptResponse(packet);
  else throw new Error('Неожиданное сообщение');
}

post({ kind: 'phase', phase: bob.phase });

onmessage = ({ data }: MessageEvent<ToVerifier>) => {
  try {
    if (data.cmd === 'receive') receive(data.packet);
    if (data.cmd === 'ask') post({ kind: 'packet', packet: bob.challenge() });
    if (data.cmd === 'check') post({ kind: 'verdict', verdict: bob.verify() });
    post({ kind: 'phase', phase: bob.phase });
  } catch (e) {
    post({ kind: 'error', message: (e as Error).message });
  }
};

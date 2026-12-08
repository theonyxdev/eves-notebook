import type { Hex, Packet, ProverPhase, Verdict, VerifierPhase } from '../../../crypto/modp3072';

/** What the page may ask of Alice's thread. None of these returns x except `reveal`, which only shows it in her panel. */
export type ToProver =
  | { cmd: 'commit' }
  | { cmd: 'challenge'; packet: Packet }
  | { cmd: 'respond'; corrupt: boolean }
  | { cmd: 'reveal' };

export type ToVerifier =
  | { cmd: 'receive'; packet: Packet }
  | { cmd: 'ask' }
  | { cmd: 'check' };

/** What a thread reports back: a packet to put on the line, its new phase, a verdict, or a refusal. */
export type FromProver =
  | { kind: 'packet'; packet: Packet }
  | { kind: 'phase'; phase: ProverPhase }
  | { kind: 'secret'; hex: Hex }
  | { kind: 'error'; message: string };

export type FromVerifier =
  | { kind: 'packet'; packet: Packet }
  | { kind: 'phase'; phase: VerifierPhase }
  | { kind: 'verdict'; verdict: Verdict }
  | { kind: 'error'; message: string };

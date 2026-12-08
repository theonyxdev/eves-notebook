import { describe, expect, it } from 'vitest';
import { G, P, Q, Prover, Verifier, encode, parseElement, parsePacket, powMod, randomScalar, verifyTranscript, type Packet } from './modp3072';

/** One honest round between fresh parties; returns the transcript as it went over the line. */
function round(corrupt = false) {
  const alice = new Prover(), bob = new Verifier();
  const pub = alice.publicMessage();
  bob.enroll(pub);
  const t = alice.commit();
  bob.acceptCommitment(t);
  const c = bob.challenge();
  alice.acceptChallenge(c);
  const z = alice.respond(corrupt);
  bob.acceptResponse(z);
  return { alice, bob, transcript: [pub, t, c, z] as Packet[], verdict: bob.verify() };
}

describe('the group', () => {
  it('is RFC 3526 group 15: 3072-bit p, q = (p − 1)/2, g = 2 of order q', () => {
    expect(P.toString(2)).toHaveLength(3072);
    expect(P % 2n).toBe(1n);
    expect(powMod(G, Q)).toBe(1n);
  });

  it('draws questions from 1…q−1, about 2³⁰⁷¹ values', () => {
    expect(Q.toString(2)).toHaveLength(3071);
    for (let i = 0; i < 5; i++) {
      const c = randomScalar();
      expect(c > 0n && c < Q).toBe(true);
    }
  });
});

describe('a round', () => {
  it('an honest answer is accepted', () => {
    const { verdict, transcript } = round();
    expect(verdict.accepted).toBe(true);
    expect(verdict.left).toBe(verdict.right);
    expect(verifyTranscript(transcript)).toBe(true);
  });

  it('a corrupted answer is rejected', () => {
    const { verdict, transcript } = round(true);
    expect(verdict.accepted).toBe(false);
    expect(verifyTranscript(transcript)).toBe(false);
  });

  it('neither x nor r ever appears on the line', () => {
    const { alice, transcript } = round();
    const line = JSON.stringify(transcript);
    expect(line).not.toContain(alice.reveal());
    expect(transcript.map(p => p.type)).toEqual(['public', 'commitment', 'challenge', 'response']);
  });

  it('a recorded answer does not pass a new question', () => {
    const { transcript } = round();
    const [pub, t, c, z] = transcript as [Packet, Packet, Packet, Packet];
    const replay = { ...c, c: encode(randomScalar()) };
    expect(verifyTranscript([pub, t, replay, z])).toBe(false);
  });
});

describe('the rules of the exchange', () => {
  it('answers only once per mask', () => {
    const { alice } = round();
    expect(() => alice.respond()).toThrow();
  });

  it('rejects a question from another round', () => {
    const alice = new Prover(), bob = new Verifier();
    bob.enroll(alice.publicMessage());
    bob.acceptCommitment(alice.commit());
    const c = bob.challenge();
    expect(() => alice.acceptChallenge({ ...c, round: '0'.repeat(32) })).toThrow('открытому раунду');
  });

  it('pins Y once', () => {
    const alice = new Prover(), bob = new Verifier();
    bob.enroll(alice.publicMessage());
    expect(() => bob.enroll(alice.publicMessage())).toThrow('уже закреплено');
  });

  it('rejects elements outside the subgroup and malformed packets', () => {
    expect(() => parseElement(encode(1n))).toThrow();
    expect(() => parseElement(encode(P - 1n))).toThrow();
    expect(() => parseElement('abc')).toThrow();
    expect(() => parsePacket({ v: 1, type: 'challenge', round: 'x', c: encode(1n) }, 'challenge')).toThrow();
    expect(() => parsePacket({ v: 1, type: 'response', round: '0'.repeat(32), z: encode(1n), extra: 1 }, 'response')).toThrow();
  });
});

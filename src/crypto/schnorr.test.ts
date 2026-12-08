import { describe, expect, it } from 'vitest';
import {
  PUBLIC, SECRET, TEACHING, VIDEO_ROUND, fingerprint, forgeCommitment, powMod, randomInt, respond, secretFromReuse, simulate, verify,
} from './schnorr';

const { mask, question, replayQuestion } = VIDEO_ROUND;

describe('teaching group', () => {
  it('g = 2 has order q = 11 modulo 23', () => {
    expect(powMod(2, 11, 23)).toBe(1);
    for (let k = 1; k < 11; k++) expect(powMod(2, k, 23)).not.toBe(1);
  });

  it('inverts through a negative exponent', () => {
    expect((13 * powMod(13, -1, 23)) % 23).toBe(1);
  });
});

describe('the round in the video', () => {
  it('fingerprint of x = 7 is Y = 13', () => expect(fingerprint(SECRET)).toBe(PUBLIC));
  it('mask r = 5 commits to T = 9', () => expect(fingerprint(mask)).toBe(9));
  it('answer to c = 3 is z = 4', () => expect(respond(mask, question)).toBe(4));

  it('Bob gets 16 on both paths', () => {
    expect(verify(9, question, 4)).toEqual({ left: 16, right: 16, ok: true });
  });

  it('Eve replaying the old answer to c = 8 gets 16 ≠ 18', () => {
    expect(verify(9, replayQuestion, 4)).toEqual({ left: 16, right: 18, ok: false });
  });

  it('real Alice answers c = 8 in a new round with r = 2: 8 = 8', () => {
    const T = fingerprint(2);
    const z = respond(2, replayQuestion);
    expect([T, z]).toEqual([4, 3]);
    expect(verify(T, replayQuestion, z).ok).toBe(true);
  });
});

describe('honest rounds always pass', () => {
  it('for every mask and question', () => {
    for (let r = 0; r < TEACHING.q; r++)
      for (let c = 1; c <= 10; c++) expect(verify(fingerprint(r), c, respond(r, c)).ok).toBe(true);
  });
});

describe('Eve without the secret', () => {
  it('a forged commitment passes only for the guessed question', () => {
    for (let guess = 1; guess <= 10; guess++) {
      const T = forgeCommitment(4, guess);
      for (let c = 1; c <= 10; c++) expect(verify(T, c, 4).ok).toBe(c === guess);
    }
  });

  it('simulated transcripts verify without x', () => {
    for (let c = 1; c <= 10; c++) for (let z = 0; z < 11; z++) expect(simulate(c, z).check.ok).toBe(true);
  });
});

describe('mask reuse', () => {
  it('two answers to r = 5 reveal x = 7', () => {
    const z1 = respond(5, 3), z2 = respond(5, 8);
    expect([z1, z2]).toEqual([4, 6]);
    expect(secretFromReuse(3, z1, 8, z2)).toBe(SECRET);
  });
});

describe('randomInt', () => {
  it('stays in range and covers it', () => {
    const seen = new Set<number>();
    for (let i = 0; i < 2000; i++) {
      const v = randomInt(1, 10);
      expect(v).toBeGreaterThanOrEqual(1);
      expect(v).toBeLessThanOrEqual(10);
      seen.add(v);
    }
    expect(seen.size).toBe(10);
  });
});

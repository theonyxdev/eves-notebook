/**
 * Schnorr identification on the teaching group from the video.
 * p = 23, q = 11, g = 2 (g has order 11). On numbers this small the secret falls to brute force:
 * this is an illustration. The real exchange on a 3072-bit group lives in the lab.
 */

export interface Group {
  p: number;
  q: number;
  g: number;
}

export const TEACHING: Group = { p: 23, q: 11, g: 2 };

/** Alice's secret and its public fingerprint Y = gˣ mod p. */
export const SECRET = 7;
export const PUBLIC = 13;

/** The round shown in the video. */
export const VIDEO_ROUND = { mask: 5, question: 3, replayQuestion: 8 } as const;

const mod = (a: number, m: number) => ((a % m) + m) % m;

/** bᵉ mod p. A negative exponent means the inverse, through Fermat: b⁻¹ = bᵖ⁻² mod p. */
export function powMod(base: number, exp: number, p: number): number {
  let e = mod(exp, p - 1);
  let b = mod(base, p);
  let r = 1;
  while (e > 0) {
    if (e & 1) r = (r * b) % p;
    b = (b * b) % p;
    e >>= 1;
  }
  return r;
}

/** gᵛ mod p: the "fingerprint" of v. Easy forwards, a discrete logarithm backwards. */
export const fingerprint = (v: number, G: Group = TEACHING): number => powMod(G.g, v, G.p);

/** Alice's answer z = (r + c·x) mod q. Mask, question and secret mixed into one number. */
export const respond = (mask: number, question: number, secret = SECRET, G: Group = TEACHING): number =>
  mod(mask + question * secret, G.q);

/** Bob's first path: the fingerprint of the answer, gᶻ mod p. */
export const fromAnswer = (z: number, G: Group = TEACHING): number => fingerprint(z, G);

/** Bob's second path: the same fingerprint from what is already on the table, T · Yᶜ mod p. */
export const fromTable = (T: number, question: number, Y = PUBLIC, G: Group = TEACHING): number =>
  (T * powMod(Y, question, G.p)) % G.p;

export interface Check {
  left: number;
  right: number;
  ok: boolean;
}

/** gᶻ = T · Yᶜ (mod p)? */
export function verify(T: number, question: number, z: number, Y = PUBLIC, G: Group = TEACHING): Check {
  const left = fromAnswer(z, G);
  const right = fromTable(T, question, Y, G);
  return { left, right, ok: left === right };
}

/**
 * Eve's forgery: with no secret, pick z and bend the commitment to a guessed question,
 * T = gᶻ · Y⁻ᶜ mod p. It passes only if Bob asks exactly that question.
 */
export const forgeCommitment = (z: number, guess: number, Y = PUBLIC, G: Group = TEACHING): number =>
  (fingerprint(z, G) * powMod(Y, -guess, G.p)) % G.p;

/** A transcript that verifies, made backwards without the secret: choose c and z, then compute T. */
export function simulate(question: number, z: number, Y = PUBLIC, G: Group = TEACHING) {
  const T = forgeCommitment(z, question, Y, G);
  return { T, question, z, check: verify(T, question, z, Y, G) };
}

/** Why a mask must never repeat: two answers to one mask give away x = (z₁ − z₂)·(c₁ − c₂)⁻¹ mod q. */
export function secretFromReuse(c1: number, z1: number, c2: number, z2: number, G: Group = TEACHING): number {
  return mod((z1 - z2) * powMod(mod(c1 - c2, G.q), -1, G.q), G.q);
}

/** A uniform integer in [lo, hi] from the browser's crypto source. */
export function randomInt(lo: number, hi: number): number {
  const span = hi - lo + 1;
  const limit = Math.floor(0x1_0000_0000 / span) * span;
  const buf = new Uint32Array(1);
  do crypto.getRandomValues(buf);
  while (buf[0]! >= limit);
  return lo + (buf[0]! % span);
}

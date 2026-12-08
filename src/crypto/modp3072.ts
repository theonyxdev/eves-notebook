/**
 * Schnorr identification on a real group: RFC 3526 group 15 (3072-bit p), the prime-order subgroup
 * q = (p − 1)/2, generator g = 2. Ported from the lab in the video (tools/schnorr_lab/protocol.js).
 *
 * Educational: BigInt arithmetic, not constant-time, not audited. Not for passwords, wallets or logins.
 */

const P_HEX = [
  'ffffffffffffffffc90fdaa22168c234c4c6628b80dc1cd129024e088a67cc74020bbea63b139b22514a08798e3404dd',
  'ef9519b3cd3a431b302b0a6df25f14374fe1356d6d51c245e485b576625e7ec6f44c42e9a637ed6b0bff5cb6f406b7ed',
  'ee386bfb5a899fa5ae9f24117c4b1fe649286651ece45b3dc2007cb8a163bf0598da48361c55d39a69163fa8fd24cf5f',
  '83655d23dca3ad961c62f356208552bb9ed529077096966d670c354e4abc9804f1746c08ca18217c32905e462e36ce3b',
  'e39e772c180e86039b2783a2ec07a28fb5c55df06f4c52c9de2bcbf6955817183995497cea956ae515d2261898fa0510',
  '15728e5a8aaac42dad33170d04507a33a85521abdf1cba64ecfb850458dbef0a8aea71575d060c7db3970f85a6e1e4c7',
  'abf5ae8cdb0933d71e8c94e04a25619dcee3d2261ad2ee6bf12ffa06d98a0864d87602733ec86a64521f2b18177b200c',
  'bbe117577a615d6c770988c0bad946e208e24fa074e5ab3143db5bfce0fd108e4b82d120a93ad2caffffffffffffffff',
].join('');

export const P = BigInt('0x' + P_HEX);
export const Q = (P - 1n) / 2n;
export const G = 2n;
export const GROUP = 'rfc3526-modp15-q';
/** Hex digits in every encoded number: all values travel at the full width of p. */
export const WIDTH = P_HEX.length;

export type Hex = string;

/** The four messages on the line. Nothing else is ever sent, and neither x nor r is in any of them. */
export type Packet =
  | { v: 1; type: 'public'; group: typeof GROUP; y: Hex }
  | { v: 1; type: 'commitment'; round: string; t: Hex }
  | { v: 1; type: 'challenge'; round: string; c: Hex }
  | { v: 1; type: 'response'; round: string; z: Hex };

export type PacketType = Packet['type'];
export type PacketOf<T extends PacketType> = Extract<Packet, { type: T }>;

const FIELDS: Record<PacketType, readonly string[]> = {
  public: ['group', 'type', 'v', 'y'],
  commitment: ['round', 't', 'type', 'v'],
  challenge: ['c', 'round', 'type', 'v'],
  response: ['round', 'type', 'v', 'z'],
};

/** bᵉ mod p by square-and-multiply. */
export function powMod(base: bigint, exponent: bigint, modulus = P): bigint {
  let result = 1n;
  base %= modulus;
  while (exponent > 0n) {
    if (exponent & 1n) result = (result * base) % modulus;
    base = (base * base) % modulus;
    exponent >>= 1n;
  }
  return result;
}

export const encode = (n: bigint): Hex => n.toString(16).padStart(WIDTH, '0');

const isHex = (value: unknown): value is string => typeof value === 'string' && value.length === WIDTH && /^[0-9a-f]+$/.test(value);

/** A number in 0…q−1 from the line. */
export function parseScalar(value: unknown): bigint {
  if (!isHex(value)) throw new Error('Некорректная запись числа');
  const n = BigInt('0x' + value);
  if (n >= Q) throw new Error('Число вне диапазона');
  return n;
}

/** A group element from the line: must lie in the subgroup of order q, so 1 < n < p−1 and nᵠ = 1. */
export function parseElement(value: unknown): bigint {
  if (!isHex(value)) throw new Error('Некорректная запись элемента');
  const n = BigInt('0x' + value);
  if (n <= 1n || n >= P - 1n || powMod(n, Q) !== 1n) throw new Error('Элемент вне рабочей группы');
  return n;
}

const hexOf = (bytes: Uint8Array) => Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');

/** Uniform in 1…q−1 from the platform's cryptographic generator, by rejection. */
export function randomScalar(): bigint {
  const bytes = new Uint8Array(WIDTH / 2);
  for (;;) {
    crypto.getRandomValues(bytes);
    const n = BigInt('0x' + hexOf(bytes));
    if (n > 0n && n < Q) return n;
  }
}

const roundId = () => hexOf(crypto.getRandomValues(new Uint8Array(16)));

/** Alice's answer: fresh randomness plus question times secret, in the exponent group. */
export function computeResponse(r: bigint, c: bigint, x: bigint): bigint {
  return (r + c * x) % Q;
}

/** Accept a message only in its exact shape: right type, exactly its fields, a known group, a well-formed round. */
export function parsePacket<T extends PacketType>(packet: unknown, type: T): PacketOf<T> {
  if (!packet || typeof packet !== 'object' || Array.isArray(packet)) throw new Error('Неожиданное сообщение');
  const p = packet as Record<string, unknown>;
  if (p.v !== 1 || p.type !== type) throw new Error('Неожиданное сообщение');
  if (Object.keys(p).sort().join('|') !== FIELDS[type].join('|')) throw new Error('Лишние или отсутствующие поля');
  if (type === 'public' ? p.group !== GROUP : !/^[a-f0-9]{32}$/.test(String(p.round))) {
    throw new Error(type === 'public' ? 'Неизвестная группа' : 'Некорректный номер раунда');
  }
  return packet as PacketOf<T>;
}

export type ProverPhase = 'ready' | 'committed' | 'challenged' | 'responded';

/** Alice. Holds x for good and r for one round; only ever emits Y, T and z. */
export class Prover {
  #x: bigint;
  #y: bigint;
  #r: bigint | null = null;
  #c: bigint | null = null;
  #round: string | null = null;
  phase: ProverPhase = 'ready';

  constructor(secret: bigint = randomScalar()) {
    if (secret <= 0n || secret >= Q) throw new Error('Нужен секрет из диапазона 1…q−1');
    this.#x = secret;
    this.#y = powMod(G, secret);
  }

  publicMessage(): PacketOf<'public'> {
    return { v: 1, type: 'public', group: GROUP, y: encode(this.#y) };
  }

  /** For Alice's own eyes only. */
  reveal(): Hex {
    return encode(this.#x);
  }

  commit(): PacketOf<'commitment'> {
    if (this.phase !== 'ready' && this.phase !== 'responded') throw new Error('Предыдущий раунд ещё открыт');
    this.#round = roundId();
    this.#r = randomScalar();
    this.#c = null;
    this.phase = 'committed';
    return { v: 1, type: 'commitment', round: this.#round, t: encode(powMod(G, this.#r)) };
  }

  acceptChallenge(packet: unknown): void {
    const p = parsePacket(packet, 'challenge');
    if (this.phase !== 'committed' || p.round !== this.#round) throw new Error('Вопрос не относится к открытому раунду');
    const c = parseScalar(p.c);
    if (c === 0n) throw new Error('Нужен ненулевой случайный вопрос');
    this.#c = c;
    this.phase = 'challenged';
  }

  /** Answer once, then forget r: a second answer with the same r would give x away. `corrupt` flips z for the demo. */
  respond(corrupt = false): PacketOf<'response'> {
    if (this.phase !== 'challenged' || this.#r === null || this.#c === null) throw new Error('Сначала нужен вопрос проверяющего');
    let z = computeResponse(this.#r, this.#c, this.#x);
    this.#r = null;
    this.#c = null;
    this.phase = 'responded';
    if (corrupt) z = (z + 1n) % Q;
    return { v: 1, type: 'response', round: this.#round!, z: encode(z) };
  }
}

export type VerifierPhase = 'unregistered' | 'ready' | 'committed' | 'challenged' | 'answered' | 'verified';

export interface Verdict {
  accepted: boolean;
  left: Hex;
  right: Hex;
}

/** Bob. Pins Y once, then for every round: takes T, asks a random c, takes z, checks gᶻ = T · Yᶜ (mod p). */
export class Verifier {
  #y: bigint | null = null;
  #t: bigint | null = null;
  #c: bigint | null = null;
  #z: bigint | null = null;
  #round: string | null = null;
  phase: VerifierPhase = 'unregistered';

  enroll(packet: unknown): void {
    const p = parsePacket(packet, 'public');
    if (this.phase !== 'unregistered') throw new Error('Открытое значение уже закреплено');
    this.#y = parseElement(p.y);
    this.phase = 'ready';
  }

  acceptCommitment(packet: unknown): void {
    const p = parsePacket(packet, 'commitment');
    if (this.phase !== 'ready' && this.phase !== 'verified') throw new Error('Предыдущий раунд ещё открыт');
    this.#t = parseElement(p.t);
    this.#round = p.round;
    this.#c = null;
    this.#z = null;
    this.phase = 'committed';
  }

  challenge(): PacketOf<'challenge'> {
    if (this.phase !== 'committed') throw new Error('Сначала нужно обязательство');
    this.#c = randomScalar();
    this.phase = 'challenged';
    return { v: 1, type: 'challenge', round: this.#round!, c: encode(this.#c) };
  }

  acceptResponse(packet: unknown): void {
    const p = parsePacket(packet, 'response');
    if (this.phase !== 'challenged' || p.round !== this.#round) throw new Error('Ответ не относится к открытому вопросу');
    this.#z = parseScalar(p.z);
    this.phase = 'answered';
  }

  verify(): Verdict {
    if (this.phase !== 'answered') throw new Error('Нет полного ответа');
    const left = powMod(G, this.#z!);
    const right = (this.#t! * powMod(this.#y!, this.#c!)) % P;
    this.phase = 'verified';
    return { accepted: left === right, left: encode(left), right: encode(right) };
  }
}

/** Check a saved round [Y, T, c, z] from the outside, without the secret. */
export function verifyTranscript(messages: unknown): boolean {
  try {
    if (!Array.isArray(messages) || messages.length !== 4) return false;
    const [pub, t, c, z] = [
      parsePacket(messages[0], 'public'),
      parsePacket(messages[1], 'commitment'),
      parsePacket(messages[2], 'challenge'),
      parsePacket(messages[3], 'response'),
    ];
    if (t.round !== c.round || t.round !== z.round) return false;
    const challenge = parseScalar(c.c);
    if (challenge === 0n) return false;
    return powMod(G, parseScalar(z.z)) === (parseElement(t.t) * powMod(parseElement(pub.y), challenge)) % P;
  } catch {
    return false;
  }
}

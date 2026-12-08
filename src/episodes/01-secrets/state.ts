import { PUBLIC, VIDEO_ROUND, fingerprint, randomInt, respond, verify, type Check } from '../../crypto/schnorr';

/** What the reader controls in the round: Bob's questions, and the mask that a new round brings. */
export interface RoundInput {
  mask: number;
  question: number;
  /** The new question Bob asks when Eve replays the recording. Never equal to `question`. */
  replayQuestion: number;
  /** Alice has already answered; a new question now means a new round with a new mask. */
  answered: boolean;
  remasked: boolean;
}

/** Everything derived from the input that the steps show. */
export interface Round extends RoundInput {
  Y: number;
  T: number;
  z: number;
  check: Check;
  replay: Check;
}

export const START: RoundInput = { ...VIDEO_ROUND, answered: false, remasked: false };

export function deriveRound(input: RoundInput): Round {
  const T = fingerprint(input.mask);
  const z = respond(input.mask, input.question);
  return { ...input, Y: PUBLIC, T, z, check: verify(T, input.question, z), replay: verify(T, input.replayQuestion, z) };
}

/** Bob rolls again. After Alice has answered, a new question is a new round, so the mask is new too. */
export function reroll(input: RoundInput): RoundInput {
  const question = randomInt(1, 10);
  let replayQuestion = randomInt(1, 10);
  while (replayQuestion === question) replayQuestion = randomInt(1, 10);
  return input.answered
    ? { mask: randomInt(1, 10), question, replayQuestion, answered: false, remasked: true }
    : { ...input, question, replayQuestion };
}

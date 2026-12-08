import type { Point, Who } from './rig';

/** The stage, in SVG units: Alice and Bob on the two ends of the line, Eve up on the right. */
export const VIEW = { width: 1200, height: 660 } as const;

export const STAGE = {
  alice: { x: 290, base: 610, scale: 410 / 5.03 },
  bob: { x: 770, base: 610, scale: 410 / 4.74 },
  eve: { x: 1075, base: 420, scale: 300 / 4.54 },
} as const satisfies Record<Who, { x: number; base: number; scale: number }>;

/** Height of the line between Alice and Bob. */
export const LINE_Y = 520;

/** Where values leave from and arrive at. */
export const SPOT: Record<Who, Point> = {
  alice: [STAGE.alice.x + 80, LINE_Y],
  bob: [STAGE.bob.x - 80, LINE_Y],
  eve: [STAGE.eve.x - 70, STAGE.eve.base - 20],
};

export const DICE_AT: Point = [600, 300];

/** Tap targets around each character. */
export const HIT: Record<Who, { x: number; y: number; w: number; h: number }> = {
  alice: { x: STAGE.alice.x - 110, y: STAGE.alice.base - 430, w: 220, h: 470 },
  bob: { x: STAGE.bob.x - 110, y: STAGE.bob.base - 430, w: 220, h: 470 },
  eve: { x: STAGE.eve.x - 100, y: STAGE.eve.base - 330, w: 200, h: 370 },
};

/** Small timing helpers shared by the scene. Times are seconds, results are 0…1. */

export const clamp = (x: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, x));

/** Where t sits between a and b, clamped to 0…1. */
export const progress = (t: number, a: number, b: number): number => clamp((t - a) / (b - a), 0, 1);

export const smooth = (x: number): number => x * x * (3 - 2 * x);
export const easeSine = (x: number): number => 0.5 - 0.5 * Math.cos(Math.PI * x);
export const easeQuad = (x: number): number => (x < 0.5 ? 2 * x * x : 1 - 2 * (1 - x) * (1 - x));
export const easeInOutCubic = (x: number): number => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);

/** Fades in over `fade` seconds after a, holds, fades out over `fade` before b. */
export const envelope = (t: number, a: number, b: number, fade = 0.8): number =>
  smooth(Math.min(progress(t, a, a + fade), 1 - progress(t, b - fade, b)));

/** One soft bump 0 → 1 → 0 that starts at a and lasts d. */
export const pulse = (t: number, a: number, d = 0.35): number => Math.sin(Math.PI * progress(t, a, a + d));

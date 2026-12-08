import type { Who } from './rig';

/** The night palette of the series. Each character owns one colour; numbers wear the colour of who made them. */
export const COLOR = {
  alice: '#a18cb8',
  mask: '#cdbde2',
  bob: '#83a5bf',
  eve: '#d6a24e',
  refusal: '#c26465',
  ink: '#e6e3ee',
  dim: '#b3b1c3',
  night: '#0b0d13',
  wire: '#3a4054',
} as const;

export const colorOf = (who: Who): string => COLOR[who];

export const FONT = {
  sans: "'Manrope Variable', Manrope, system-ui, sans-serif",
  mono: "'JetBrains Mono', Consolas, monospace",
} as const;

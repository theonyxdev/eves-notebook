const DIGITS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** 13 → ¹³, for exponents written inline: 2⁴ mod 23. */
export const sup = (n: number): string => String(n).replace(/\d/g, d => DIGITS[Number(d)]!);

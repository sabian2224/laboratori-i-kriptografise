/**
 * Formatting helpers for mathematical traces.
 * Traces follow the notebook notation: "·" for products, "≡" for congruence,
 * "−" (U+2212) for subtraction and negative numbers, "mod" spelled out.
 */

export type Int = number | bigint;

/** Integer to string, using the typographic minus sign. */
export function fmt(n: Int): string {
  const s = n.toString();
  return s.startsWith('-') ? `−${s.slice(1)}` : s;
}

/** Wraps negative numbers in parentheses, for use inside products. */
export function fmtP(n: Int): string {
  return (typeof n === 'bigint' ? n < 0n : n < 0) ? `(${fmt(n)})` : fmt(n);
}

/** "a + b" or "a − b" depending on the sign of b. */
export function plusTerm(b: Int): string {
  const neg = typeof b === 'bigint' ? b < 0n : b < 0;
  const abs = typeof b === 'bigint' ? (b < 0n ? -b : b) : Math.abs(b);
  return neg ? ` − ${abs.toString()}` : ` + ${abs.toString()}`;
}

export function congruent(lhs: string, rhs: Int, m: Int): string {
  return `${lhs} ≡ ${fmt(rhs)} (mod ${fmt(m)})`;
}

const SUP: Record<string, string> = {
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻',
};

/** Superscript digits, e.g. sup(13) → "¹³". */
export function sup(n: Int): string {
  return n
    .toString()
    .split('')
    .map((c) => SUP[c] ?? c)
    .join('');
}

const SUB: Record<string, string> = {
  '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
};

export function sub(n: Int): string {
  return n
    .toString()
    .split('')
    .map((c) => SUB[c] ?? c)
    .join('');
}

/** Groups a string in blocks (e.g. bits in fives) separated by a space. */
export function groupString(s: string, size: number): string {
  if (size <= 0) return s;
  const out: string[] = [];
  for (let i = 0; i < s.length; i += size) out.push(s.slice(i, i + size));
  return out.join(' ');
}

/**
 * Caesar cipher (P01–P02, P07).
 *   Eₖ(x) ≡ x + k (mod 26)    Dₖ(y) ≡ y − k (mod 26)
 */
import { LATIN, letterIndex, normalizeLatin, toLatinLetter } from './alphabet';
import { mod } from '../mathematics/modular';
import { fmt } from '../mathematics/format';
import { MathInputError } from '../mathematics/trace';
import type { Direction, Outcome } from './types';

export interface CaesarKey {
  k: number;
}

export function validateCaesarKey(key: CaesarKey): number {
  if (!Number.isInteger(key.k)) throw new MathInputError('Çelësi k duhet të jetë numër i plotë.', { field: 'k' });
  return mod(key.k, 26);
}

/** Core on indices (used by experiments). */
export function caesarCore(xs: ArrayLike<number>, k: number, direction: Direction): number[] {
  const s = direction === 'encrypt' ? mod(k, 26) : mod(-k, 26);
  const out = new Array<number>(xs.length);
  for (let i = 0; i < xs.length; i++) out[i] = (xs[i] + s) % 26;
  return out;
}

export interface CaesarRow {
  input: string;
  x: number;
  raw: number;
  reduced: number;
  output: string;
}

export function caesar(
  text: string,
  key: CaesarKey,
  direction: Direction,
  opts: { preserveFormatting?: boolean } = {},
): Outcome & { rows: CaesarRow[]; k: number } {
  const k = validateCaesarKey(key);
  const preserve = opts.preserveFormatting ?? true;
  const norm = normalizeLatin(text);
  const rows: CaesarRow[] = [];
  let output = '';
  for (const ch of preserve ? text : norm.letters) {
    const l = toLatinLetter(ch);
    if (l === null) {
      output += ch;
      continue;
    }
    const x = letterIndex(l);
    const raw = direction === 'encrypt' ? x + k : x - k;
    const reduced = mod(raw, 26);
    const o = LATIN[reduced];
    rows.push({ input: l, x, raw, reduced, output: o });
    output += o;
  }
  const notes = [...norm.notes.filter((n) => !preserve || !n.startsWith('U hoqën'))];
  if (preserve && norm.removed) notes.push('Hapësirat dhe pikësimi kalojnë të pandryshuara si shenja formatimi.');
  if (mod(key.k, 26) !== key.k) notes.push(`Çelësi u normalizua: ${key.k} mod 26 = ${k}.`);
  const op = direction === 'encrypt' ? '+' : '−';
  return {
    output,
    rows,
    k,
    notes,
    prepared: norm.letters,
    steps: [
      {
        title: 'Formula',
        lines: [direction === 'encrypt' ? `E(x) ≡ x + ${k} (mod 26)` : `D(y) ≡ y − ${k} (mod 26)`],
        source: 'P02',
      },
      {
        title: 'Shkronjë pas shkronje',
        detail: 'Çdo shkronjë kthehet në indeks, zhvendoset dhe reduktohet modulo 26.',
        table: {
          head: ['Shkronja', direction === 'encrypt' ? 'x' : 'y', `${direction === 'encrypt' ? 'x' : 'y'} ${op} ${k}`, 'mod 26', 'Dalja'],
          rows: rows.map((r) => [r.input, r.x, fmt(r.raw), r.reduced, r.output]),
        },
        source: 'P01',
      },
    ],
  };
}

/** All 26 shifts (educational brute force). */
export function caesarAllShifts(letters: string): { k: number; text: string }[] {
  const xs = [...letters].map((c) => letterIndex(c));
  return Array.from({ length: 26 }, (_, k) => ({
    k,
    text: caesarCore(xs, k, 'decrypt')
      .map((i) => LATIN[i])
      .join(''),
  }));
}

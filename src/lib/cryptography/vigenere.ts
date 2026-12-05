/**
 * Vigenère (P24, E2.1).
 *   Cᵢ = (mᵢ + kᵢ) mod 26    mᵢ = (Cᵢ − kᵢ) mod 26    kᵢ = K[i mod L]
 * Grouping spaces do not advance the key (KB p.26).
 */
import { LATIN, letterIndex, normalizeLatin, toLatinLetter } from './alphabet';
import { mod } from '../mathematics/modular';
import { fmt } from '../mathematics/format';
import { MathInputError } from '../mathematics/trace';
import type { Direction, Outcome } from './types';

export interface VigenereKey {
  keyword: string;
}

export function validateVigenereKey(key: VigenereKey): number[] {
  const letters = normalizeLatin(key.keyword).letters;
  if (letters.length === 0) {
    throw new MathInputError('Çelësi duhet të ketë të paktën një shkronjë.', { field: 'keyword', evidence: 'L = 0' });
  }
  return [...letters].map((c) => letterIndex(c));
}

export function vigenereCore(xs: ArrayLike<number>, ks: ArrayLike<number>, direction: Direction): number[] {
  const out = new Array<number>(xs.length);
  const L = ks.length;
  if (direction === 'encrypt') for (let i = 0; i < xs.length; i++) out[i] = (xs[i] + ks[i % L]) % 26;
  else for (let i = 0; i < xs.length; i++) out[i] = (xs[i] - ks[i % L] + 26) % 26;
  return out;
}

export interface VigenereRow {
  j: number;
  input: string;
  m: number;
  keyLetter: string;
  k: number;
  raw: number;
  reduced: number;
  output: string;
}

export function vigenere(
  text: string,
  key: VigenereKey,
  direction: Direction,
  opts: { preserveFormatting?: boolean } = {},
): Outcome & { rows: VigenereRow[]; keyStream: string } {
  const ks = validateVigenereKey(key);
  const keyLetters = ks.map((k) => LATIN[k]).join('');
  const preserve = opts.preserveFormatting ?? true;
  const norm = normalizeLatin(text);
  const rows: VigenereRow[] = [];
  let output = '';
  let keyStream = '';
  let j = 0;
  for (const ch of preserve ? text : norm.letters) {
    const l = toLatinLetter(ch);
    if (l === null) {
      output += ch;
      keyStream += ch === ' ' ? ' ' : '';
      continue;
    }
    const m = letterIndex(l);
    const k = ks[j % ks.length];
    const raw = direction === 'encrypt' ? m + k : m - k;
    const reduced = mod(raw, 26);
    rows.push({ j, input: l, m, keyLetter: LATIN[k], k, raw, reduced, output: LATIN[reduced] });
    output += LATIN[reduced];
    keyStream += LATIN[k];
    j++;
  }
  const notes = [...norm.notes.filter((n) => !preserve || !n.startsWith('U hoqën'))];
  if (preserve && norm.removed) notes.push('Hapësirat kalojnë si formatim dhe nuk e avancojnë çelësin.');
  if (keyLetters.length > rows.length && rows.length > 0) notes.push('Çelësi është më i gjatë se mesazhi: përdoret vetëm prefiksi.');
  if (keyLetters.length === 1) notes.push('Një çelës me një shkronjë sillet si shifra e Cezarit.');
  return {
    output,
    rows,
    keyStream,
    notes,
    prepared: norm.letters,
    steps: [
      {
        title: 'Formula',
        lines: [
          direction === 'encrypt' ? 'Cᵢ = (mᵢ + kᵢ) mod 26' : 'mᵢ = (Cᵢ − kᵢ) mod 26',
          `K = ${keyLetters} (L = ${keyLetters.length}), kᵢ = K[i mod ${keyLetters.length}]`,
        ],
        source: 'P24',
      },
      {
        title: 'Rreshtimi i çelësit',
        detail: 'Çelësi përsëritet sipas indeksit të shkronjës; hapësirat nuk e avancojnë.',
        lines: [`Teksti: ${preserve ? text.toUpperCase() : norm.letters}`, `Çelësi: ${keyStream}`],
      },
      {
        title: 'Shkronjë pas shkronje',
        table: {
          head: ['i', direction === 'encrypt' ? 'm' : 'C', 'k', direction === 'encrypt' ? 'm + k' : 'C − k', 'mod 26', 'Dalja'],
          rows: rows.map((r) => [r.j, `${r.input} = ${r.m}`, `${r.keyLetter} = ${r.k}`, fmt(r.raw), r.reduced, r.output]),
        },
        source: 'P24',
      },
    ],
  };
}

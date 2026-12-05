/**
 * Vernam / XOR (P24; recovered practice of 12–13 November).
 *   C = m ⊕ k    m = C ⊕ k
 * Text mode encodes each letter as 5 bits with A = 0 (B: 01110 = O, 01101 = N).
 * A true One-Time Pad additionally needs a uniform, independent, secret key of
 * sufficient length that is used only once (Shannon, KB p.16).
 */
import { LATIN, letterIndex, normalizeLatin } from './alphabet';
import { assertBits, cleanBits, fromBits, toBits, xorBits } from '../mathematics/bits';
import { groupString } from '../mathematics/format';
import { secureRandomBits } from '../mathematics/random';
import { MathInputError } from '../mathematics/trace';
import type { Outcome } from './types';

export const VERNAM_SYMBOL_BITS = 5;

export interface VernamRow {
  i: number;
  a: string;
  b: string;
  out: string;
}

export function lettersToBits(letters: string): string {
  return [...letters].map((c) => toBits(letterIndex(c), VERNAM_SYMBOL_BITS)).join('');
}

/** 5-bit groups to letters; values 26–31 have no letter in A–Z and are shown as #n. */
export function bitsToSymbols(bits: string): string[] {
  const out: string[] = [];
  for (let i = 0; i + VERNAM_SYMBOL_BITS <= bits.length; i += VERNAM_SYMBOL_BITS) {
    const v = fromBits(bits.slice(i, i + VERNAM_SYMBOL_BITS));
    out.push(v < 26 ? LATIN[v] : `#${v}`);
  }
  return out;
}

export function generateVernamKey(length: number): string {
  return secureRandomBits(length);
}

/** XOR with full trace; direction only changes the labels (XOR is its own inverse). */
export function vernam(
  inputBits: string,
  keyBits: string,
  direction: 'encrypt' | 'decrypt',
): Outcome & { rows: VernamRow[]; input: string; key: string } {
  const a = cleanBits(inputBits);
  const k = cleanBits(keyBits);
  assertBits(a, direction === 'encrypt' ? 'Mesazhi' : 'Teksti i shifruar');
  assertBits(k, 'Çelësi');
  if (a.length === 0) throw new MathInputError('Vargu i bitëve është bosh.');
  const out = xorBits(a, k);
  const rows: VernamRow[] = [...a].map((bit, i) => ({ i, a: bit, b: k[i], out: out[i] }));
  const [la, lo] = direction === 'encrypt' ? ['m', 'C'] : ['C', 'm'];
  return {
    output: out,
    input: a,
    key: k,
    rows,
    notes: [],
    steps: [
      {
        title: 'Formula',
        lines: [direction === 'encrypt' ? 'C = m ⊕ k' : 'm = C ⊕ k', 'XOR jep 1 kur bitët ndryshojnë dhe 0 kur janë të barabartë.'],
        source: 'P24',
      },
      {
        title: 'Bit pas biti',
        lines: [
          `${la} = ${groupString(a, 5)}`,
          `k = ${groupString(k, 5)}`,
          `${lo} = ${groupString(out, 5)}`,
        ],
        source: 'B',
      },
      {
        title: 'Kontroll i kthimit',
        lines: [`${lo} ⊕ k = ${groupString(xorBits(out, k), 5)} = ${la}`, '(m ⊕ k) ⊕ k = m sepse k ⊕ k = 0.'],
        tone: 'check',
      },
    ],
  };
}

/** Text helper: letters → 5-bit stream, with normalisation notes. */
export function vernamEncodeText(text: string): { bits: string; letters: string; notes: string[] } {
  const norm = normalizeLatin(text);
  return { bits: lettersToBits(norm.letters), letters: norm.letters, notes: norm.notes };
}

/** Core on bit arrays for experiments. */
export function xorCore(a: Uint8Array, k: Uint8Array): Uint8Array {
  const out = new Uint8Array(a.length);
  for (let i = 0; i < a.length; i++) out[i] = a[i] ^ k[i];
  return out;
}

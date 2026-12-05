/**
 * Alphabets and normalisation.
 *
 * Course convention (P02, P07, exam tables): A–Z ↔ 0–25.
 * KB p.26: Ç and Ë must not be silently replaced; every normalisation is reported.
 */

export const LATIN = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/** 32-symbol exam alphabet for the knapsack questions (KB p.20). */
export const KNAPSACK_ALPHABET = LATIN + " ?!.'$";
export const KNAPSACK_SYMBOL_NAMES: Record<string, string> = {
  ' ': 'bosh',
  '?': 'pikëpyetje',
  '!': 'pikëçuditje',
  '.': 'pikë',
  "'": 'apostrof',
  $: 'dollar',
};

export type IndexBase = 0 | 1;

export function letterIndex(ch: string, base: IndexBase = 0): number {
  const i = LATIN.indexOf(ch);
  return i < 0 ? -1 : i + base;
}

export function indexLetter(i: number, base: IndexBase = 0): string {
  return LATIN[i - base] ?? '?';
}

export interface Normalization {
  /** Letters A–Z only. */
  letters: string;
  /** Number of characters removed (spaces, digits, punctuation). */
  removed: number;
  /** Letters converted by convention, e.g. Ç→C. */
  replacements: { from: string; to: string; count: number }[];
  notes: string[];
}

const SPECIAL: Record<string, string> = { Ç: 'C', Ë: 'E', ç: 'C', ë: 'E' };

/** Maps a single character to A–Z, or null when it is not a letter. */
export function toLatinLetter(ch: string): string | null {
  if (SPECIAL[ch]) return SPECIAL[ch];
  const up = ch.toUpperCase();
  if (up.length === 1 && up >= 'A' && up <= 'Z') return up;
  const base = up.normalize('NFD').replace(/[̀-ͯ]/g, '');
  if (base.length === 1 && base >= 'A' && base <= 'Z') return base;
  return null;
}

export function normalizeLatin(text: string): Normalization {
  let letters = '';
  let removed = 0;
  const rep = new Map<string, { to: string; count: number }>();
  for (const ch of text) {
    const l = toLatinLetter(ch);
    if (l === null) {
      removed++;
      continue;
    }
    const up = ch.toUpperCase();
    if (up !== l) {
      const r = rep.get(up) ?? { to: l, count: 0 };
      r.count++;
      rep.set(up, r);
    }
    letters += l;
  }
  const replacements = [...rep.entries()].map(([from, v]) => ({ from, to: v.to, count: v.count }));
  const notes: string[] = [];
  if (replacements.length) {
    notes.push(
      `Sipas alfabetit A–Z: ${replacements.map((r) => `${r.from}→${r.to} (${r.count}×)`).join(', ')}.`,
    );
  }
  if (removed) notes.push(`U hoqën ${removed} simbole që nuk janë shkronja (hapësira, shifra, pikësim).`);
  return { letters, removed, replacements, notes };
}

/** Letters → indices with the chosen base. */
export function toIndices(letters: string, base: IndexBase = 0): number[] {
  return [...letters].map((c) => letterIndex(c, base));
}

export function fromIndices(nums: number[], base: IndexBase = 0): string {
  return nums.map((n) => indexLetter(n, base)).join('');
}

/** Normalisation onto the 32-symbol knapsack alphabet. */
export function normalizeKnapsack(text: string): Normalization & { symbols: string } {
  let symbols = '';
  let removed = 0;
  const rep = new Map<string, { to: string; count: number }>();
  for (const ch of text) {
    if (KNAPSACK_ALPHABET.includes(ch)) {
      symbols += ch;
      continue;
    }
    if (/\s/.test(ch)) {
      symbols += ' ';
      continue;
    }
    const l = toLatinLetter(ch);
    if (l === null) {
      removed++;
      continue;
    }
    const up = ch.toUpperCase();
    if (up !== l) {
      const r = rep.get(up) ?? { to: l, count: 0 };
      r.count++;
      rep.set(up, r);
    }
    symbols += l;
  }
  const replacements = [...rep.entries()].map(([from, v]) => ({ from, to: v.to, count: v.count }));
  const notes: string[] = [];
  if (replacements.length) notes.push(`Sipas alfabetit me 32 simbole: ${replacements.map((r) => `${r.from}→${r.to}`).join(', ')}.`);
  if (removed) notes.push(`U hoqën ${removed} simbole jashtë alfabetit me 32 simbole.`);
  return { letters: symbols, symbols, removed, replacements, notes };
}

/**
 * Parses a list of integers such as "5, 96, 70, 25, 34" or "(1579,2172)".
 * Returns BigInt values so public-key schemes keep full precision.
 */
export function parseNumberList(input: string): bigint[] {
  const tokens = input.match(/-?\d+/g);
  if (!tokens) return [];
  return tokens.map((t) => BigInt(t));
}

/** Groups letters in blocks for display, e.g. "WOODS SXQSX". */
export function groupLetters(s: string, size = 5): string {
  const out: string[] = [];
  for (let i = 0; i < s.length; i += size) out.push(s.slice(i, i + size));
  return out.join(' ');
}

/**
 * Playfair (P01, P06–P07; E1.1, E3.2).
 * 5×5 keyed square with I/J combined. Pair preparation: discard spaces; for a doubled
 * letter pair the first letter with X and keep the second for the next pair; pad a final
 * single letter with X. P06 does not define a filler distinct from X, so for XX or a
 * final X this laboratory uses the explicit alternative filler Q (KB p.14).
 */
import { normalizeLatin } from './alphabet';
import { MathInputError, type TraceStep } from '../mathematics/trace';
import type { Direction, Outcome } from './types';

export interface PlayfairKey {
  keyword: string;
}

export const PLAYFAIR_FILLER = 'X';
export const PLAYFAIR_ALT_FILLER = 'Q';
const SQUARE_ALPHABET = 'ABCDEFGHIKLMNOPQRSTUVWXYZ'; // no J

export interface PlayfairSquare {
  grid: string[][];
  order: string;
  pos: Map<string, [number, number]>;
  keyLetters: string;
}

export function buildSquare(keyword: string): PlayfairSquare {
  const keyLetters = normalizeLatin(keyword).letters.replace(/J/g, 'I');
  let order = '';
  for (const ch of keyLetters + SQUARE_ALPHABET) if (!order.includes(ch)) order += ch;
  const grid: string[][] = [];
  const pos = new Map<string, [number, number]>();
  for (let r = 0; r < 5; r++) {
    grid.push([]);
    for (let c = 0; c < 5; c++) {
      const ch = order[r * 5 + c];
      grid[r].push(ch);
      pos.set(ch, [r, c]);
    }
  }
  return { grid, order, pos, keyLetters };
}

export type PlayfairRule = 'rresht' | 'kolonë' | 'drejtkëndësh';

export interface PlayfairPair {
  pair: string;
  p1: [number, number];
  p2: [number, number];
  rule: PlayfairRule;
  q1: [number, number];
  q2: [number, number];
  output: string;
}

export interface PreparedPairs {
  pairs: string[];
  /** Positions in the prepared string where a filler was inserted. */
  insertions: { index: number; filler: string; reason: string }[];
}

/** Pair preparation for encryption (P06). Input must already be A–Z without J. */
export function preparePairs(letters: string): PreparedPairs {
  const pairs: string[] = [];
  const insertions: PreparedPairs['insertions'] = [];
  let i = 0;
  let outLen = 0;
  while (i < letters.length) {
    const a = letters[i];
    const b = letters[i + 1];
    if (b === undefined) {
      const filler = a === PLAYFAIR_FILLER ? PLAYFAIR_ALT_FILLER : PLAYFAIR_FILLER;
      pairs.push(a + filler);
      insertions.push({ index: outLen + 1, filler, reason: 'shkronjë e mbetur në fund' });
      i += 1;
    } else if (a === b) {
      const filler = a === PLAYFAIR_FILLER ? PLAYFAIR_ALT_FILLER : PLAYFAIR_FILLER;
      pairs.push(a + filler);
      insertions.push({ index: outLen + 1, filler, reason: `dy ${a} njëra pas tjetrës` });
      i += 1;
    } else {
      pairs.push(a + b);
      i += 2;
    }
    outLen += 2;
  }
  return { pairs, insertions };
}

export function playfairPair(sq: PlayfairSquare, pair: string, direction: Direction): PlayfairPair {
  const p1 = sq.pos.get(pair[0]);
  const p2 = sq.pos.get(pair[1]);
  if (!p1 || !p2) throw new MathInputError(`Çifti ${pair} ka simbol jashtë katrorit.`);
  const s = direction === 'encrypt' ? 1 : 4; // +1 or −1 mod 5
  let q1: [number, number];
  let q2: [number, number];
  let rule: PlayfairRule;
  if (p1[0] === p2[0]) {
    rule = 'rresht';
    q1 = [p1[0], (p1[1] + s) % 5];
    q2 = [p2[0], (p2[1] + s) % 5];
  } else if (p1[1] === p2[1]) {
    rule = 'kolonë';
    q1 = [(p1[0] + s) % 5, p1[1]];
    q2 = [(p2[0] + s) % 5, p2[1]];
  } else {
    rule = 'drejtkëndësh';
    q1 = [p1[0], p2[1]];
    q2 = [p2[0], p1[1]];
  }
  return { pair, p1, p2, rule, q1, q2, output: sq.grid[q1[0]][q1[1]] + sq.grid[q2[0]][q2[1]] };
}

export function playfair(text: string, key: PlayfairKey, direction: Direction): Outcome & {
  square: PlayfairSquare;
  pairs: PlayfairPair[];
  insertions: PreparedPairs['insertions'];
} {
  const keyNorm = normalizeLatin(key.keyword).letters;
  if (keyNorm.length === 0) throw new MathInputError('Fjala-çelës duhet të ketë të paktën një shkronjë.', { field: 'keyword' });
  const sq = buildSquare(key.keyword);
  const norm = normalizeLatin(text);
  const notes = [...norm.notes];
  const hadJ = norm.letters.includes('J');
  const letters = norm.letters.replace(/J/g, 'I');
  if (hadJ) notes.push('J u zëvendësua me I (I/J ndajnë një qelizë).');
  const steps: TraceStep[] = [];
  steps.push({
    title: 'Ndërtimi i katrorit 5×5',
    detail: 'Fjala-çelës nga e majta në të djathtë, pa përsëritje; pastaj shkronjat e mbetura alfabetikisht (I/J në një vend).',
    lines: [`Çelësi pa përsëritje: ${[...new Set(sq.keyLetters)].join('')}`, ...sq.grid.map((r) => r.join(' '))],
    source: 'P06',
  });
  let pairStrings: string[];
  let insertions: PreparedPairs['insertions'] = [];
  if (direction === 'encrypt') {
    const prep = preparePairs(letters);
    pairStrings = prep.pairs;
    insertions = prep.insertions;
    steps.push({
      title: 'Përgatitja e çifteve',
      detail: 'Dy shkronja të njëjta ndahen me X; shkronja e vetme në fund merr X.',
      lines: [pairStrings.join(' '), ...insertions.map((ins) => `+${ins.filler} te pozicioni ${ins.index + 1}: ${ins.reason}`)],
      source: 'P06',
    });
    if (insertions.some((i) => i.filler === PLAYFAIR_ALT_FILLER)) {
      notes.push('P06 nuk cakton mbushës për XX ose X të vetmuar; u përdor Q si mbushës alternativ i deklaruar.');
    }
    if (insertions.length) notes.push(`U shtuan ${insertions.length} mbushës. Në kthim ato mbeten në tekst; vetëm konteksti tregon cilat X janë mbushje.`);
  } else {
    if (letters.length % 2 === 1) {
      throw new MathInputError('Teksti i shifruar Playfair duhet të ketë gjatësi çift.', {
        evidence: `gjatësia = ${letters.length}`,
        field: 'text',
      });
    }
    pairStrings = [];
    for (let i = 0; i < letters.length; i += 2) {
      const p = letters.slice(i, i + 2);
      if (p[0] === p[1]) {
        throw new MathInputError(`Çifti ${p} nuk mund të jetë tekst i shifruar Playfair: dy shkronja të njëjta.`, {
          evidence: `pozicioni ${i + 1}`,
        });
      }
      pairStrings.push(p);
    }
    steps.push({ title: 'Çiftet e tekstit të shifruar', lines: [pairStrings.join(' ')], detail: 'Kthimi fillon me çiftet siç janë.' });
  }
  const pairs = pairStrings.map((p) => playfairPair(sq, p, direction));
  const ruleText: Record<PlayfairRule, string> =
    direction === 'encrypt'
      ? { rresht: 'rresht: një djathtas', kolonë: 'kolonë: një poshtë', drejtkëndësh: 'drejtkëndësh: ndërro kolonat' }
      : { rresht: 'rresht: një majtas', kolonë: 'kolonë: një lart', drejtkëndësh: 'drejtkëndësh: ndërro kolonat' };
  steps.push({
    title: direction === 'encrypt' ? 'Shifrimi i çifteve' : 'Deshifrimi i çifteve',
    detail: 'Pozicionet jepen si (rresht, kolonë), duke filluar nga 1.',
    table: {
      head: ['Çifti', 'Pozicionet', 'Rregulli', 'Dalja'],
      rows: pairs.map((p) => [
        p.pair,
        `${p.pair[0]}(${p.p1[0] + 1},${p.p1[1] + 1}) ${p.pair[1]}(${p.p2[0] + 1},${p.p2[1] + 1})`,
        ruleText[p.rule],
        p.output,
      ]),
    },
    source: 'P06',
  });
  const output = pairs.map((p) => p.output).join('');
  if (direction === 'decrypt' && output.includes('X')) {
    notes.push('Rezultati teknik ruan çdo X. Disa mund të jenë mbushje, por X mund të jetë edhe pjesë e fjalës.');
  }
  return { output, square: sq, pairs, insertions, notes, steps, prepared: pairStrings.join('') };
}

/** Core for experiments: prepared pair string → output string. */
export function playfairCore(prepared: string, sq: PlayfairSquare, direction: Direction): string {
  let out = '';
  const s = direction === 'encrypt' ? 1 : 4;
  for (let i = 0; i < prepared.length; i += 2) {
    const p1 = sq.pos.get(prepared[i]) as [number, number];
    const p2 = sq.pos.get(prepared[i + 1]) as [number, number];
    if (p1[0] === p2[0]) out += sq.grid[p1[0]][(p1[1] + s) % 5] + sq.grid[p2[0]][(p2[1] + s) % 5];
    else if (p1[1] === p2[1]) out += sq.grid[(p1[0] + s) % 5][p1[1]] + sq.grid[(p2[0] + s) % 5][p2[1]];
    else out += sq.grid[p1[0]][p2[1]] + sq.grid[p2[0]][p1[1]];
  }
  return out;
}

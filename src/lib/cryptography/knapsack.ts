/**
 * Knapsack / Merkle–Hellman — supplementary procedure [A/T] for E1.6, E2.6, E3.6, E4.6.
 * Private superincreasing W, q > ΣW, PMP(k, q) = 1, public Yᵢ = k·Wᵢ mod q.
 * Exam profile: 32-symbol alphabet, two symbols per block, 5 bits each (high bit first),
 * ten weights per block; the ciphertext is kept as C mod q.
 *   h = k⁻¹ mod q,  Wᵢ = h·Yᵢ mod q,  T = h·C mod q = Σ bᵢ·Wᵢ
 */
import { KNAPSACK_ALPHABET, normalizeKnapsack } from './alphabet';
import { gcdB, modB, modInverseTraced } from '../mathematics/modular';
import { randomPrimeBetween, secureRandomBigInt } from '../mathematics/random';
import { MathInputError, type TraceStep } from '../mathematics/trace';
import { TRACE_BLOCK_LIMIT } from './blocks';
import type { Direction, Outcome } from './types';

export const KNAPSACK_BITS_PER_SYMBOL = 5;
export const KNAPSACK_SYMBOLS_PER_BLOCK = 2;
export const KNAPSACK_PAD = ' ';

export interface KnapsackKey {
  Y: bigint[];
  q: bigint;
  k: bigint;
}

export interface KnapsackPrivate {
  Y: bigint[];
  q: bigint;
  k: bigint;
  h: bigint;
  W: bigint[];
  steps: TraceStep[];
}

export function isSuperincreasing(W: bigint[]): { ok: boolean; at?: number } {
  let sum = 0n;
  for (let i = 0; i < W.length; i++) {
    if (W[i] <= sum) return { ok: false, at: i };
    sum += W[i];
  }
  return { ok: true };
}

export function knapsackPrivate(key: KnapsackKey): KnapsackPrivate {
  const { Y, q, k } = key;
  if (Y.length !== KNAPSACK_BITS_PER_SYMBOL * KNAPSACK_SYMBOLS_PER_BLOCK) {
    throw new MathInputError(`Profili i tezës përdor 10 pesha (u dhanë ${Y.length}).`, { field: 'Y' });
  }
  const g = gcdB(k, q);
  if (g !== 1n) throw new MathInputError(`k nuk ka invers modulo q.`, { evidence: `PMP(${k}, ${q}) = ${g}`, field: 'k' });
  const inv = modInverseTraced(k, q, 'k');
  const h = inv.inverse;
  const W = Y.map((y) => modB(h * y, q));
  const steps: TraceStep[] = [
    ...inv.steps.map((s) => ({ ...s, title: `h = k⁻¹ mod q: ${s.title}` })),
    {
      title: 'Rindërtimi i vargut privat W',
      detail: 'Wᵢ = h·Yᵢ mod q',
      table: {
        head: ['i', 'Yᵢ', `h·Yᵢ`, 'Wᵢ'],
        rows: Y.map((y, i) => [i + 1, y.toString(), (h * y).toString(), W[i].toString()]),
      },
    },
  ];
  const si = isSuperincreasing(W);
  const sum = W.reduce((a, b) => a + b, 0n);
  steps.push({
    title: 'Kontrolli i vargut W',
    lines: [
      si.ok ? 'W është superrritës: çdo peshë tejkalon shumën e të mëparshmeve.' : `W nuk është superrritës te pozicioni ${(si.at ?? 0) + 1}.`,
      `ΣW = ${sum} ${sum < q ? '<' : '≥'} q = ${q}`,
    ],
    tone: si.ok && sum < q ? 'check' : 'error',
  });
  if (!si.ok) throw new MathInputError('Vargu W i rindërtuar nuk është superrritës; kontrollo Y, q dhe k.', { evidence: `W = (${W.join(', ')})` });
  if (sum >= q) throw new MathInputError('Duhet q > ΣW.', { evidence: `ΣW = ${sum} ≥ ${q}` });
  return { Y, q, k, h, W, steps };
}

export function symbolsToBlocks(symbols: string): { blocks: number[][]; padded: number } {
  let s = symbols;
  let padded = 0;
  if (s.length % 2 === 1) {
    s += KNAPSACK_PAD;
    padded = 1;
  }
  const blocks: number[][] = [];
  for (let i = 0; i < s.length; i += 2) blocks.push([KNAPSACK_ALPHABET.indexOf(s[i]), KNAPSACK_ALPHABET.indexOf(s[i + 1])]);
  return { blocks, padded };
}

export function blockBits(pair: number[]): number[] {
  const bits: number[] = [];
  for (const v of pair) for (let b = KNAPSACK_BITS_PER_SYMBOL - 1; b >= 0; b--) bits.push((v >> b) & 1);
  return bits;
}

export function knapsackEncryptCore(pairs: number[][], Y: bigint[], q: bigint): bigint[] {
  return pairs.map((pair) => {
    const bits = blockBits(pair);
    let s = 0n;
    for (let i = 0; i < bits.length; i++) if (bits[i]) s += Y[i];
    return s % q;
  });
}

export function knapsackDecryptCore(C: bigint[], W: bigint[], h: bigint, q: bigint): number[][] {
  return C.map((c) => {
    let T = (h * c) % q;
    const bits = new Array<number>(W.length).fill(0);
    for (let i = W.length - 1; i >= 0; i--) {
      if (W[i] <= T) {
        bits[i] = 1;
        T -= W[i];
      }
    }
    let a = 0;
    let b = 0;
    for (let i = 0; i < 5; i++) a = (a << 1) | bits[i];
    for (let i = 5; i < 10; i++) b = (b << 1) | bits[i];
    return [a, b];
  });
}

export function knapsack(
  input: string,
  key: KnapsackKey,
  direction: Direction,
): Outcome<string> & { numbers: bigint[]; priv?: KnapsackPrivate } {
  const steps: TraceStep[] = [
    {
      title: 'Formulat',
      lines: ['Yᵢ = k·Wᵢ mod q, C = Σ bᵢ·Yᵢ (ruhet C mod q)', 'h = k⁻¹ mod q, Wᵢ = h·Yᵢ mod q, T = h·C mod q = Σ bᵢ·Wᵢ'],
      source: 'A',
    },
    {
      title: 'Alfabeti i provimit (32 simbole)',
      lines: ["A–Z = 0–25, bosh = 26, ? = 27, ! = 28, . = 29, ' = 30, $ = 31"],
      source: 'E1.6',
    },
  ];
  const notes: string[] = [];
  if (direction === 'encrypt') {
    const norm = normalizeKnapsack(input);
    notes.push(...norm.notes);
    if (!norm.symbols.length) throw new MathInputError('Mesazhi nuk ka simbole të alfabetit.', { field: 'text' });
    const { blocks, padded } = symbolsToBlocks(norm.symbols);
    if (padded) notes.push('Numri i simboleve ishte tek: u shtua një hapësirë (kodi 26) si mbushje e deklaruar.');
    const C = knapsackEncryptCore(blocks, key.Y, key.q);
    steps.push({
      title: 'Shifrimi i blloqeve',
      detail: 'Dy simbole → 10 bitë (5 secili, biti i lartë i pari). C = shuma e Yᵢ ku bitët janë 1.',
      table: {
        head: ['Blloku', 'Bitët', 'Σ bᵢYᵢ', 'C mod q'],
        rows: blocks.map((pr, i) => {
          const bits = blockBits(pr);
          const raw = bits.reduce((acc, b, j) => acc + (b ? key.Y[j] : 0n), 0n);
          return [
            `${KNAPSACK_ALPHABET[pr[0]]}${KNAPSACK_ALPHABET[pr[1]]} = (${pr[0]}, ${pr[1]})`,
            `${bits.slice(0, 5).join('')} ${bits.slice(5).join('')}`,
            raw.toString(),
            C[i].toString(),
          ];
        }),
      },
    });
    return { output: C.join(', '), numbers: C, notes, steps };
  }
  const nums = (input.match(/\d+/g) ?? []).map((t) => BigInt(t));
  if (!nums.length) throw new MathInputError('Shkruaj numrat e tekstit të shifruar, p.sh. 1579, 2172.', { field: 'text' });
  const priv = knapsackPrivate(key);
  steps.push(...priv.steps);
  const pairs = knapsackDecryptCore(nums, priv.W, priv.h, key.q);
  nums.slice(0, TRACE_BLOCK_LIMIT).forEach((c, idx) => {
    const T = modB(priv.h * c, key.q);
    let rest = T;
    const rows: (string | number)[][] = [];
    const bits = new Array<number>(priv.W.length).fill(0);
    for (let i = priv.W.length - 1; i >= 0; i--) {
      const take = priv.W[i] <= rest;
      if (take) bits[i] = 1;
      rows.push([i + 1, priv.W[i].toString(), take ? `${rest} − ${priv.W[i]} = ${rest - priv.W[i]}` : `${priv.W[i]} > ${rest}`, take ? 1 : 0]);
      if (take) rest -= priv.W[i];
    }
    steps.push({
      title: `Blloku ${idx + 1}: C = ${c}`,
      detail: `T = h·C mod q = ${priv.h}·${c} mod ${key.q} = ${T}. Skano W mbrapsht dhe zbrit peshën kur Wᵢ ≤ mbetja.`,
      table: { head: ['i', 'Wᵢ', 'Mbetja', 'bᵢ'], rows },
      tone: rest === 0n ? 'check' : 'error',
    });
    steps.push({
      title: `Blloku ${idx + 1}: bitët dhe simbolet`,
      lines: [
        `Bitët në rendin fillestar: ${bits.slice(0, 5).join('')} ${bits.slice(5).join('')}`,
        `${pairs[idx][0]} = ${KNAPSACK_ALPHABET[pairs[idx][0]] === ' ' ? 'bosh' : KNAPSACK_ALPHABET[pairs[idx][0]]}, ${pairs[idx][1]} = ${KNAPSACK_ALPHABET[pairs[idx][1]] === ' ' ? 'bosh' : KNAPSACK_ALPHABET[pairs[idx][1]]}`,
      ],
    });
    if (rest !== 0n) {
      throw new MathInputError(`Mbetja finale për C = ${c} nuk është 0; teksti i shifruar ose çelësi nuk përputhen.`, { evidence: `mbetja = ${rest}` });
    }
  });
  const output = pairs.map(([a, b]) => KNAPSACK_ALPHABET[a] + KNAPSACK_ALPHABET[b]).join('');
  // re-encryption check
  const again = knapsackEncryptCore(pairs, key.Y, key.q);
  steps.push({
    title: 'Rishifrim për provë',
    lines: again.map((c, i) => `${output.slice(i * 2, i * 2 + 2).replace(/ /g, '␣')} → ${c} ${c === modB(nums[i], key.q) ? '=' : '≠'} ${modB(nums[i], key.q)}`),
    tone: again.every((c, i) => c === modB(nums[i], key.q)) ? 'check' : 'error',
  });
  const bad = again.findIndex((c, i) => c !== modB(nums[i], key.q));
  if (bad >= 0) {
    throw new MathInputError(`Blloku ${bad + 1} (C = ${nums[bad]}) nuk deshifrohet: mbetja finale nuk është 0.`, {
      evidence: `rishifrimi jep ${again[bad]} ≠ ${modB(nums[bad], key.q)}`,
    });
  }
  return { output, numbers: nums, priv, notes, steps };
}

/** Random exam-profile key: 10 superincreasing weights, prime q > ΣW, unit k. */
export function generateKnapsackKey(): KnapsackKey & { W: bigint[] } {
  const W: bigint[] = [];
  let sum = 0n;
  for (let i = 0; i < 10; i++) {
    const w = sum + secureRandomBigInt(1n, 4n + BigInt(i) * 3n);
    W.push(w);
    sum += w;
  }
  const q = randomPrimeBetween(sum + 1n, sum * 2n + 10n);
  let k = 0n;
  do k = secureRandomBigInt(2n, q - 2n);
  while (gcdB(k, q) !== 1n);
  const Y = W.map((w) => (k * w) % q);
  return { Y, q, k, W };
}

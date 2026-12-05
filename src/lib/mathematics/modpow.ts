/**
 * Modular exponentiation by Square-and-Multiply, scanning the exponent from the
 * most significant bit (P17, KB p.9):
 *   z ← 1; for each bit b of c from the left: z ← z² mod n; if b = 1: z ← z·x mod n.
 */
import { modB } from './modular';
import { MathInputError, type TraceStep } from './trace';

/** Fast modular power (no trace). Requires n > 0 and c ≥ 0. */
export function modPow(x: bigint, c: bigint, n: bigint): bigint {
  if (n <= 0n) throw new MathInputError('Moduli duhet të jetë pozitiv.');
  if (c < 0n) throw new MathInputError('Eksponenti duhet të jetë jonegativ.');
  if (n === 1n) return 0n;
  let base = modB(x, n);
  let e = c;
  let z = 1n;
  while (e > 0n) {
    if (e & 1n) z = (z * base) % n;
    base = (base * base) % n;
    e >>= 1n;
  }
  return z;
}

export function modPowN(x: number, c: number, n: number): number {
  return Number(modPow(BigInt(x), BigInt(c), BigInt(n)));
}

export interface SquareMultiplyRow {
  bit: 0 | 1;
  before: bigint;
  squared: bigint;
  after: bigint;
  multiplied: boolean;
}

export interface ModPowTrace {
  x: bigint;
  c: bigint;
  n: bigint;
  /** Repeated halving of c, from least significant bit (P17 "binarizimi"). */
  halvings: { value: bigint; quotient: bigint; bit: 0 | 1 }[];
  /** Binary representation, most significant bit first. */
  binary: string;
  rows: SquareMultiplyRow[];
  result: bigint;
}

export function modPowTrace(xIn: bigint | number, cIn: bigint | number, nIn: bigint | number): ModPowTrace {
  const x = BigInt(xIn);
  const c = BigInt(cIn);
  const n = BigInt(nIn);
  if (n <= 1n) throw new MathInputError(`Moduli duhet të jetë n > 1 (u dha ${n}).`);
  if (c < 0n) throw new MathInputError(`Eksponenti duhet të jetë c ≥ 0 (u dha ${c}).`);
  const halvings: ModPowTrace['halvings'] = [];
  let v = c;
  while (v > 0n) {
    const bit = (v & 1n) === 1n ? 1 : 0;
    halvings.push({ value: v, quotient: v >> 1n, bit });
    v >>= 1n;
  }
  const binary = c === 0n ? '0' : c.toString(2);
  const xr = modB(x, n);
  const rows: SquareMultiplyRow[] = [];
  let z = 1n;
  if (c > 0n) {
    for (const ch of binary) {
      const bit = ch === '1' ? 1 : 0;
      const before = z;
      const squared = (z * z) % n;
      const after = bit ? (squared * xr) % n : squared;
      rows.push({ bit, before, squared, after, multiplied: bit === 1 });
      z = after;
    }
  }
  return { x: xr, c, n, halvings, binary, rows, result: c === 0n ? 1n % n : z };
}

/** Steps for a traced power; `label` names the operation, e.g. "C = m^e mod p". */
export function modPowSteps(t: ModPowTrace, label?: string): TraceStep[] {
  const steps: TraceStep[] = [];
  if (t.c === 0n) {
    steps.push({ title: label ?? 'Fuqizimi', lines: [`c = 0: prodhimi bosh jep 1 mod ${t.n} = ${t.result}`] });
    return steps;
  }
  steps.push({
    title: `Binarizimi i eksponentit ${t.c}`,
    detail: 'Pjesëtimet me 2 japin bitët nga më pak domethënësi; lexohen në kahun e kundërt.',
    lines: [
      ...t.halvings.map((h) => `${h.value} = 2·${h.quotient} + ${h.bit}`),
      `${t.c} = (${t.binary})₂`,
    ],
  });
  steps.push({
    title: label ? `Square-and-Multiply · ${label}` : 'Square-and-Multiply',
    detail: 'Për çdo bit nga e majta: ngri z në katror; kur biti është 1 shumëzo edhe me bazën.',
    table: {
      head: ['Biti', 'z para hapit', `z² mod ${t.n}`, 'Veprimi tjetër', 'z pas hapit'],
      rows: t.rows.map((r) => [
        r.bit,
        r.before.toString(),
        r.squared.toString(),
        r.multiplied ? `${r.squared}·${t.x} mod ${t.n}` : `Ruaj ${r.squared}`,
        r.after.toString(),
      ]),
    },
  });
  steps.push({
    title: 'Rezultati',
    lines: [`${t.x}^${t.c} mod ${t.n} = ${t.result}`],
    tone: 'check',
  });
  return steps;
}

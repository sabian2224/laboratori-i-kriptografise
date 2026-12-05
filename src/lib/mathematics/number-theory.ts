/**
 * Supplementary number theory for the exam schemes [A]:
 * - Fermat factorisation (E3.4): difference of squares.
 * - CRT combination for two coprime moduli (Rabin, KB p.19).
 * - Square roots modulo primes p ≡ 3 (mod 4).
 * - Lagrange interpolation at 0 (Shamir, KB p.21).
 */
import { modB, modInverseB } from './modular';
import { modPow } from './modpow';
import { isPerfectSquare, isqrt } from './primes';
import { MathInputError, type TraceStep } from './trace';

/* ------------------------------------------------------------------ */
/* Fermat factorisation                                                */
/* ------------------------------------------------------------------ */

export interface FermatRow {
  a: bigint;
  diff: bigint;
  square: boolean;
  b?: bigint;
}

export interface FermatResult {
  p: bigint;
  q: bigint;
  a: bigint;
  b: bigint;
  rows: FermatRow[];
}

/** Factor odd n = (a−b)(a+b) with a starting at ⌈√n⌉, incrementing until a²−n is a square. */
export function fermatFactor(nIn: bigint | number, maxIterations = 1_000_000): FermatResult {
  const n = BigInt(nIn);
  if (n < 3n) throw new MathInputError('Faktorizimi i Fermat-it kërkon n ≥ 3.');
  if (n % 2n === 0n) {
    throw new MathInputError('Metoda e Fermat-it zbatohet për n tek.', { evidence: `${n} = 2·${n / 2n}` });
  }
  let a = isqrt(n);
  if (a * a < n) a += 1n;
  const rows: FermatRow[] = [];
  for (let i = 0; i < maxIterations; i++, a++) {
    const diff = a * a - n;
    const square = isPerfectSquare(diff);
    const row: FermatRow = { a, diff, square };
    if (square) {
      const b = isqrt(diff);
      row.b = b;
      rows.push(row);
      return { p: a - b, q: a + b, a, b, rows };
    }
    if (rows.length < 200) rows.push(row);
  }
  throw new MathInputError('Faktorizimi i Fermat-it nuk përfundoi brenda kufirit të përsëritjeve.');
}

export function fermatSteps(r: FermatResult, n: bigint): TraceStep[] {
  return [
    {
      title: 'Faktorizimi i Fermat-it',
      detail: `Nis me a = ⌈√${n}⌉ dhe rrit a deri sa a² − n të jetë katror i plotë b².`,
      table: {
        head: ['a', 'a² − n', 'Katror i plotë?'],
        rows: r.rows.map((row) => [
          row.a.toString(),
          row.diff.toString(),
          row.square ? `Po: ${row.b}²` : 'Jo',
        ]),
      },
    },
    {
      title: 'Faktorët',
      lines: [`n = a² − b² = (a − b)(a + b) = (${r.a} − ${r.b})(${r.a} + ${r.b}) = ${r.p}·${r.q}`],
      tone: 'check',
    },
  ];
}

/* ------------------------------------------------------------------ */
/* CRT for two moduli                                                  */
/* ------------------------------------------------------------------ */

/** r = u + p·((v − u)·p⁻¹ mod q) mod pq (KB p.19). */
export function crtPair(u: bigint, p: bigint, v: bigint, q: bigint): bigint {
  const pInv = modInverseB(p, q);
  if (pInv === null) throw new MathInputError(`p dhe q duhet të jenë relativisht të thjeshtë.`);
  const t = modB((v - u) * pInv, q);
  return modB(u + p * t, p * q);
}

/** Square roots of c modulo a prime p ≡ 3 (mod 4): ±c^((p+1)/4), verified. */
export function sqrtModPrime3mod4(c: bigint, p: bigint): { roots: bigint[]; candidate: bigint; valid: boolean } {
  if (p % 4n !== 3n) throw new MathInputError(`Formula c^((p+1)/4) kërkon p ≡ 3 (mod 4); ${p} mod 4 = ${p % 4n}.`);
  const cr = modB(c, p);
  const candidate = modPow(cr, (p + 1n) / 4n, p);
  const valid = (candidate * candidate) % p === cr;
  if (!valid) return { roots: [], candidate, valid };
  const neg = modB(-candidate, p);
  const roots = candidate === neg ? [candidate] : [candidate, neg].sort((a, b) => (a < b ? -1 : 1));
  return { roots, candidate, valid };
}

/* ------------------------------------------------------------------ */
/* Lagrange interpolation at x = 0                                     */
/* ------------------------------------------------------------------ */

export interface LagrangeTerm {
  x: bigint;
  y: bigint;
  numerator: bigint;
  denominator: bigint;
  denominatorInverse: bigint;
  lambda: bigint;
  contribution: bigint;
}

/** s = f(0) = Σ yᵢ·λᵢ(0) mod p, λᵢ(0) = ∏_{j≠i} (−xⱼ)·(xᵢ − xⱼ)⁻¹. */
export function lagrangeAtZero(points: { x: bigint; y: bigint }[], p: bigint): { secret: bigint; terms: LagrangeTerm[] } {
  const xs = new Set<string>();
  for (const pt of points) {
    const k = modB(pt.x, p).toString();
    if (modB(pt.x, p) === 0n) throw new MathInputError('Koordinata x = 0 nuk lejohet: ajo është vetë sekreti.');
    if (xs.has(k)) throw new MathInputError(`Dy pjesë kanë të njëjtën koordinatë x = ${k}.`, { evidence: `x = ${k} përsëritet` });
    xs.add(k);
  }
  const terms: LagrangeTerm[] = points.map((pi, i) => {
    let num = 1n;
    let den = 1n;
    points.forEach((pj, j) => {
      if (j === i) return;
      num *= -pj.x;
      den *= pi.x - pj.x;
    });
    const denMod = modB(den, p);
    const inv = modInverseB(denMod, p);
    if (inv === null) throw new MathInputError(`Emëruesi ${den} nuk ka invers modulo ${p}.`);
    const lambda = modB(modB(num, p) * inv, p);
    const contribution = modB(pi.y * lambda, p);
    return { x: pi.x, y: modB(pi.y, p), numerator: num, denominator: den, denominatorInverse: inv, lambda, contribution };
  });
  const secret = modB(
    terms.reduce((acc, t) => acc + t.contribution, 0n),
    p,
  );
  return { secret, terms };
}

/** Evaluates f(x) = Σ aᵢ xⁱ mod p with Horner's rule. */
export function evalPolyMod(coeffs: bigint[], x: bigint, p: bigint): bigint {
  let acc = 0n;
  for (let i = coeffs.length - 1; i >= 0; i--) acc = modB(acc * x + coeffs[i], p);
  return acc;
}

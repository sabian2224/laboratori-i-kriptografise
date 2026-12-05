/**
 * Shamir threshold secret sharing — supplementary procedure [A/T] for E1.7, E2.7, E4.7.
 *   f(x) = s + a₁x + … + a_{t−1}x^{t−1} mod p, share i = (xᵢ, f(xᵢ))
 *   s = f(0) = Σ yᵢ·λᵢ(0), λᵢ(0) = ∏_{j≠i} (−xⱼ)·(xᵢ − xⱼ)⁻¹ mod p
 */
import { modB } from '../mathematics/modular';
import { evalPolyMod, lagrangeAtZero, type LagrangeTerm } from '../mathematics/number-theory';
import { isPrime } from '../mathematics/primes';
import { secureRandomBigInt } from '../mathematics/random';
import { MathInputError, type TraceStep } from '../mathematics/trace';

export interface ShamirShare {
  x: bigint;
  y: bigint;
}

export interface ShamirCreation {
  shares: ShamirShare[];
  coefficients: bigint[];
  steps: TraceStep[];
}

export function validateShamirParams(p: bigint, t: number, n: number): void {
  if (!isPrime(p)) throw new MathInputError(`p = ${p} duhet të jetë numër i thjeshtë.`, { field: 'p' });
  if (!Number.isInteger(t) || t < 1) throw new MathInputError('Pragu t duhet të jetë ≥ 1.', { field: 't' });
  if (t > n) throw new MathInputError(`Pragu t = ${t} nuk mund të kalojë numrin e pjesëve n = ${n}.`, { field: 't' });
  if (BigInt(n) > p - 1n) throw new MathInputError(`Numri i pjesëve duhet të jetë ≤ p − 1 = ${p - 1n}.`, { field: 'n' });
}

/**
 * Creates n shares at x = 1…n (or the given xs). Coefficients a₁…a_{t−1} are drawn
 * uniformly with the CSPRNG unless declared manually for a reproducible example.
 */
export function shamirCreate(
  secret: bigint,
  p: bigint,
  t: number,
  xs: bigint[],
  manualCoefficients?: bigint[],
): ShamirCreation {
  validateShamirParams(p, t, xs.length);
  const seen = new Set<string>();
  for (const x of xs) {
    const k = modB(x, p);
    if (k === 0n) throw new MathInputError('Koordinata x = 0 nuk lejohet.');
    if (seen.has(k.toString())) throw new MathInputError(`Koordinata x = ${k} përsëritet.`);
    seen.add(k.toString());
  }
  const s = modB(secret, p);
  let rest: bigint[];
  if (manualCoefficients) {
    if (manualCoefficients.length !== t - 1) {
      throw new MathInputError(`Duhen ${t - 1} koeficientë (a₁…a_${t - 1}).`, { evidence: `u dhanë ${manualCoefficients.length}` });
    }
    rest = manualCoefficients.map((c) => modB(c, p));
  } else {
    rest = Array.from({ length: t - 1 }, () => secureRandomBigInt(0n, p - 1n));
  }
  const coefficients = [s, ...rest];
  const shares = xs.map((x) => ({ x: modB(x, p), y: evalPolyMod(coefficients, x, p) }));
  const poly = coefficients
    .map((c, i) => (i === 0 ? `${c}` : `${c}·x${i > 1 ? `^${i}` : ''}`))
    .join(' + ');
  const steps: TraceStep[] = [
    {
      title: 'Polinomi',
      lines: [
        `f(x) = ${poly} (mod ${p})`,
        manualCoefficients ? 'Koeficientët u deklaruan manualisht (shembull i riprodhueshëm).' : 'Koeficientët u zgjodhën uniformisht me crypto.getRandomValues.',
      ],
      source: 'A',
    },
    {
      title: 'Pjesët',
      table: { head: ['x', `f(x) mod ${p}`], rows: shares.map((sh) => [sh.x.toString(), sh.y.toString()]) },
      tone: 'check',
    },
  ];
  return { shares, coefficients, steps };
}

export interface ShamirReconstruction {
  secret: bigint;
  terms: LagrangeTerm[];
  used: ShamirShare[];
  /** Extra shares checked against the interpolated polynomial. */
  consistency: { share: ShamirShare; expected: bigint; ok: boolean }[];
  steps: TraceStep[];
}

/** Lagrange value at an arbitrary x through the given points. */
export function lagrangeAt(points: ShamirShare[], x: bigint, p: bigint): bigint {
  const shifted = points.map((pt) => ({ x: pt.x - x, y: pt.y }));
  return lagrangeAtZero(shifted, p).secret;
}

export function shamirReconstruct(shares: ShamirShare[], p: bigint, t: number, label = 'Grupi'): ShamirReconstruction {
  if (!isPrime(p)) throw new MathInputError(`p = ${p} duhet të jetë numër i thjeshtë.`, { field: 'p' });
  if (shares.length < t) {
    throw new MathInputError(`Me më pak se t = ${t} pjesë sekreti mbetet i papërcaktuar.`, { evidence: `u dhanë ${shares.length} pjesë` });
  }
  const used = shares.slice(0, t);
  const { secret, terms } = lagrangeAtZero(used, p);
  const consistency = shares.slice(t).map((sh) => {
    const expected = lagrangeAt(used, sh.x, p);
    return { share: sh, expected, ok: expected === modB(sh.y, p) };
  });
  const steps: TraceStep[] = [
    {
      title: `${label}: peshat e Lagranzhit në x = 0`,
      detail: 'λᵢ(0) = ∏ (−xⱼ)·(xᵢ − xⱼ)⁻¹ mod p; kontributi = yᵢ·λᵢ(0).',
      table: {
        head: ['xᵢ', 'yᵢ', '∏(−xⱼ)', '∏(xᵢ − xⱼ)', 'invers', 'λᵢ(0)', 'kontributi'],
        rows: terms.map((tm) => [
          tm.x.toString(),
          tm.y.toString(),
          tm.numerator.toString(),
          tm.denominator.toString(),
          tm.denominatorInverse.toString(),
          tm.lambda.toString(),
          tm.contribution.toString(),
        ]),
      },
    },
    {
      title: `${label}: sekreti`,
      lines: [`s = Σ yᵢ·λᵢ(0) mod ${p} = ${terms.map((tm) => tm.contribution).join(' + ')} mod ${p} = ${secret}`],
      tone: 'check',
    },
  ];
  if (consistency.length) {
    steps.push({
      title: `${label}: kontrolli i pjesëve shtesë`,
      lines: consistency.map((c) => `f(${c.share.x}) = ${c.expected} ${c.ok ? '=' : '≠'} ${c.share.y} → ${c.ok ? 'përputhet' : 'mospërputhje'}`),
      tone: consistency.every((c) => c.ok) ? 'check' : 'error',
    });
  }
  return { secret, terms, used, consistency, steps };
}

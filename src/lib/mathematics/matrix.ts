/**
 * Matrices over Z_m (P19–P22). Hill uses 2×2 matrices acting on column vectors:
 *   A·(x, y)ᵀ = (a·x + b·y, c·x + d·y)ᵀ.
 */
import { gcd, mod, modInverse } from './modular';
import { MathInputError, type TraceStep } from './trace';

export type Matrix2 = [[number, number], [number, number]];
export type Matrix3 = [[number, number, number], [number, number, number], [number, number, number]];

export function isMatrix2(m: unknown): m is Matrix2 {
  return (
    Array.isArray(m) &&
    m.length === 2 &&
    m.every((r) => Array.isArray(r) && r.length === 2 && r.every((v) => Number.isInteger(v)))
  );
}

export function det2(A: Matrix2): number {
  return A[0][0] * A[1][1] - A[0][1] * A[1][0];
}

/** Sarrus / diagonals rule used in P19: aei + bfg + cdh − ceg − bdi − afh. */
export function det3(M: Matrix3): number {
  const [[a, b, c], [d, e, f], [g, h, i]] = M;
  return a * e * i + b * f * g + c * d * h - c * e * g - b * d * i - a * f * h;
}

export function adj2(A: Matrix2): Matrix2 {
  return [
    [A[1][1], -A[0][1]],
    [-A[1][0], A[0][0]],
  ];
}

export function reduceMatrix2(A: Matrix2, m: number): Matrix2 {
  return [
    [mod(A[0][0], m), mod(A[0][1], m)],
    [mod(A[1][0], m), mod(A[1][1], m)],
  ];
}

export function mulMatrix2(A: Matrix2, B: Matrix2, m?: number): Matrix2 {
  const r: Matrix2 = [
    [A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]],
    [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]],
  ];
  return m ? reduceMatrix2(r, m) : r;
}

/** A·(x,y)ᵀ before and after reduction. */
export function mulVector2(A: Matrix2, x: number, y: number, m: number) {
  const raw: [number, number] = [A[0][0] * x + A[0][1] * y, A[1][0] * x + A[1][1] * y];
  return { raw, reduced: [mod(raw[0], m), mod(raw[1], m)] as [number, number] };
}

export function matrixToString(A: Matrix2): string {
  return `[[${A[0][0]}, ${A[0][1]}], [${A[1][0]}, ${A[1][1]}]]`;
}

export interface Inverse2Result {
  det: number;
  detMod: number;
  detInverse: number;
  adjugate: Matrix2;
  inverse: Matrix2;
  steps: TraceStep[];
}

/** A⁻¹ = |A|⁻¹·adj(A) mod m, requiring PMP(|A|, m) = 1 (P20, P22). */
export function inverse2(A: Matrix2, m = 26): Inverse2Result {
  const det = det2(A);
  const detMod = mod(det, m);
  const g = gcd(detMod, m);
  const steps: TraceStep[] = [];
  steps.push({
    title: 'Përcaktori',
    lines: [
      `|A| = a·d − b·c = ${A[0][0]}·${A[1][1]} − ${A[0][1]}·${A[1][0]} = ${det}`,
      `${det} mod ${m} = ${detMod}`,
      `PMP(${detMod}, ${m}) = ${g}`,
    ],
    tone: g === 1 ? 'neutral' : 'error',
  });
  if (g !== 1) {
    throw new MathInputError(`Matrica nuk ka invers modulo ${m}: përcaktori ${detMod} nuk është njësi.`, {
      evidence: `PMP(${detMod}, ${m}) = ${g}`,
      field: 'matrix',
    });
  }
  const detInverse = modInverse(detMod, m) as number;
  steps.push({
    title: 'Inversi i përcaktorit',
    lines: [`|A|⁻¹ ≡ ${detMod}⁻¹ ≡ ${detInverse} (mod ${m}) sepse ${detMod}·${detInverse} = ${detMod * detInverse} ≡ 1`],
  });
  const adjugate = adj2(A);
  const inverse = reduceMatrix2(
    [
      [detInverse * adjugate[0][0], detInverse * adjugate[0][1]],
      [detInverse * adjugate[1][0], detInverse * adjugate[1][1]],
    ],
    m,
  );
  steps.push({
    title: 'Adjugata dhe matrica e anasjelltë',
    lines: [
      `adj(A) = [[d, −b], [−c, a]] = ${matrixToString(adjugate)}`,
      `A⁻¹ = ${detInverse}·adj(A) mod ${m} = ${matrixToString(inverse)}`,
    ],
  });
  const check = mulMatrix2(A, inverse);
  steps.push({
    title: 'Kontroll',
    lines: [`A·A⁻¹ = ${matrixToString(check)} ≡ [[1, 0], [0, 1]] (mod ${m})`],
    tone: 'check',
  });
  return { det, detMod, detInverse, adjugate, inverse, steps };
}

export function isInvertibleMod(A: Matrix2, m = 26): boolean {
  return gcd(mod(det2(A), m), m) === 1;
}

/**
 * Hill 2×2 (P19–P22; E1.2, E2.2, E3.3, E4.2).
 *   C = A·P, P = A⁻¹·C, with 2×1 column vectors and PMP(|A|, 26) = 1.
 * Encryption pads an odd-length message with X and records it (P21).
 */
import { LATIN, letterIndex, normalizeLatin } from './alphabet';
import {
  det2,
  inverse2,
  isMatrix2,
  matrixToString,
  mulVector2,
  reduceMatrix2,
  type Matrix2,
} from '../mathematics/matrix';
import { gcd, mod, modInverse } from '../mathematics/modular';
import { MathInputError, type TraceStep } from '../mathematics/trace';
import type { Direction, Outcome } from './types';

export interface HillKey {
  matrix: Matrix2;
}

export const HILL_PAD = 'X';

export function validateHillKey(key: HillKey): { A: Matrix2; Ainv: Matrix2 } {
  if (!isMatrix2(key.matrix)) throw new MathInputError('Matrica duhet të ketë katër numra të plotë.', { field: 'matrix' });
  const A = reduceMatrix2(key.matrix, 26);
  const d = mod(det2(A), 26);
  const g = gcd(d, 26);
  if (g !== 1) {
    throw new MathInputError(`Matrica nuk është e kthyeshme modulo 26: përcaktori ${d} nuk është njësi.`, {
      evidence: `|A| ≡ ${d}, PMP(${d}, 26) = ${g}`,
      field: 'matrix',
    });
  }
  const di = modInverse(d, 26) as number;
  const Ainv = reduceMatrix2(
    [
      [di * A[1][1], -di * A[0][1]],
      [-di * A[1][0], di * A[0][0]],
    ],
    26,
  );
  return { A, Ainv };
}

/** Core on indices; length must be even. */
export function hillCore(xs: ArrayLike<number>, M: Matrix2): number[] {
  const out = new Array<number>(xs.length);
  const [[a, b], [c, d]] = M;
  for (let i = 0; i + 1 < xs.length; i += 2) {
    const x = xs[i];
    const y = xs[i + 1];
    out[i] = (a * x + b * y) % 26;
    out[i + 1] = (c * x + d * y) % 26;
  }
  return out;
}

export function prepareHill(letters: string): { prepared: string; padded: number } {
  if (letters.length % 2 === 1) return { prepared: letters + HILL_PAD, padded: 1 };
  return { prepared: letters, padded: 0 };
}

export interface HillRow {
  pair: string;
  column: [number, number];
  raw: [number, number];
  reduced: [number, number];
  output: string;
}

export function hill(text: string, key: HillKey, direction: Direction): Outcome & {
  rows: HillRow[];
  A: Matrix2;
  active: Matrix2;
  padded: number;
} {
  const steps: TraceStep[] = [];
  if (!isMatrix2(key.matrix)) throw new MathInputError('Matrica duhet të ketë katër numra të plotë.', { field: 'matrix' });
  const A = reduceMatrix2(key.matrix, 26);
  const norm = normalizeLatin(text);
  let letters = norm.letters;
  const notes = [...norm.notes];
  let padded = 0;
  let active: Matrix2;
  if (direction === 'encrypt') {
    const d = mod(det2(A), 26);
    steps.push({
      title: 'Kontrolli i matricës',
      lines: [`A = ${matrixToString(A)}`, `|A| = ${det2(A)} ≡ ${d} (mod 26), PMP(${d}, 26) = ${gcd(d, 26)}`],
      tone: gcd(d, 26) === 1 ? 'check' : 'error',
      source: 'P21',
    });
    validateHillKey({ matrix: A });
    const p = prepareHill(letters);
    letters = p.prepared;
    padded = p.padded;
    if (padded) notes.push(`U shtua një ${HILL_PAD} në fund sepse gjatësia ishte tek. Për rikthimin e saktë duhet ditur kjo shtesë.`);
    active = A;
  } else {
    if (letters.length % 2 === 1) {
      throw new MathInputError('Teksti i shifruar Hill duhet të ketë gjatësi çift.', {
        evidence: `gjatësia = ${letters.length}`,
        field: 'text',
      });
    }
    const inv = inverse2(A, 26);
    steps.push(...inv.steps.map((s) => ({ ...s, source: 'P22' })));
    active = inv.inverse;
  }
  const rows: HillRow[] = [];
  let output = '';
  const [[a, b], [c, d]] = active;
  for (let i = 0; i < letters.length; i += 2) {
    const x = letterIndex(letters[i]);
    const y = letterIndex(letters[i + 1]);
    const { raw, reduced } = mulVector2(active, x, y, 26);
    const o = LATIN[reduced[0]] + LATIN[reduced[1]];
    rows.push({ pair: letters[i] + letters[i + 1], column: [x, y], raw, reduced, output: o });
    output += o;
  }
  const M = direction === 'encrypt' ? 'A' : 'A⁻¹';
  steps.push({
    title: direction === 'encrypt' ? 'Shifrimi C = A·P' : 'Deshifrimi P = A⁻¹·C',
    detail: `Çdo çift bëhet kolonë (x, y)ᵀ. Koordinatat: (${a}x + ${b}y, ${c}x + ${d}y) mod 26.`,
    table: {
      head: ['Çifti', 'Kolona', `${M}·kolona`, 'mod 26', 'Dalja'],
      rows: rows.map((r) => [
        r.pair,
        `(${r.column[0]}, ${r.column[1]})`,
        `(${r.raw[0]}, ${r.raw[1]})`,
        `(${r.reduced[0]}, ${r.reduced[1]})`,
        r.output,
      ]),
    },
    source: direction === 'encrypt' ? 'P21' : 'P22',
  });
  if (rows.length) {
    const r = rows[0];
    steps.push({
      title: `Shembull i plotë për ${r.pair}`,
      lines: [
        `${a}·${r.column[0]} + ${b}·${r.column[1]} = ${r.raw[0]} ≡ ${r.reduced[0]} (mod 26)`,
        `${c}·${r.column[0]} + ${d}·${r.column[1]} = ${r.raw[1]} ≡ ${r.reduced[1]} (mod 26)`,
        `(${r.reduced[0]}, ${r.reduced[1]}) = ${r.output}`,
      ],
    });
  }
  return { output, rows, A, active, padded, notes, steps, prepared: letters };
}

/* ------------------------------------------------------------------ */
/* Known-plaintext recovery [A]                                        */
/* ------------------------------------------------------------------ */

/**
 * Given two plaintext columns P = [p₁ p₂] and the matching ciphertext columns C = [c₁ c₂],
 * C = A·P ⇒ A = C·P⁻¹ (mod 26), provided P is invertible.
 */
export function hillRecoverKey(plain: string, cipher: string): { A: Matrix2; steps: TraceStep[] } {
  const p = normalizeLatin(plain).letters;
  const c = normalizeLatin(cipher).letters;
  const steps: TraceStep[] = [];
  const n = Math.min(p.length, c.length) - (Math.min(p.length, c.length) % 2);
  // try every pair of plaintext columns until one forms an invertible matrix
  for (let i = 0; i + 1 < n; i += 2) {
    for (let j = i + 2; j + 1 < n; j += 2) {
      const P: Matrix2 = [
        [letterIndex(p[i]), letterIndex(p[j])],
        [letterIndex(p[i + 1]), letterIndex(p[j + 1])],
      ];
      const dP = mod(det2(P), 26);
      if (gcd(dP, 26) !== 1) {
        steps.push({
          title: `Çiftet ${p.slice(i, i + 2)} dhe ${p.slice(j, j + 2)}`,
          lines: [`P = ${matrixToString(P)}, |P| ≡ ${dP}, PMP(${dP}, 26) = ${gcd(dP, 26)}: nuk kthehet.`],
          tone: 'warn',
        });
        continue;
      }
      const C: Matrix2 = [
        [letterIndex(c[i]), letterIndex(c[j])],
        [letterIndex(c[i + 1]), letterIndex(c[j + 1])],
      ];
      const inv = inverse2(P, 26);
      const A = reduceMatrix2(
        [
          [C[0][0] * inv.inverse[0][0] + C[0][1] * inv.inverse[1][0], C[0][0] * inv.inverse[0][1] + C[0][1] * inv.inverse[1][1]],
          [C[1][0] * inv.inverse[0][0] + C[1][1] * inv.inverse[1][0], C[1][0] * inv.inverse[0][1] + C[1][1] * inv.inverse[1][1]],
        ],
        26,
      );
      steps.push({
        title: 'Matricat e kolonave',
        detail: 'Dy çifte të njohura vendosen si kolona. Nga C = A·P del A = C·P⁻¹.',
        lines: [
          `P = [${p.slice(i, i + 2)} | ${p.slice(j, j + 2)}] = ${matrixToString(P)}`,
          `C = [${c.slice(i, i + 2)} | ${c.slice(j, j + 2)}] = ${matrixToString(C)}`,
        ],
        source: 'A',
      });
      steps.push(...inv.steps.map((s) => ({ ...s, title: `P⁻¹: ${s.title}` })));
      steps.push({
        title: 'Matrica e çelësit',
        lines: [`A = C·P⁻¹ mod 26 = ${matrixToString(A)}`],
        tone: 'check',
      });
      // verify against all known pairs
      const bad: string[] = [];
      for (let k = 0; k + 1 < n; k += 2) {
        const { reduced } = mulVector2(A, letterIndex(p[k]), letterIndex(p[k + 1]), 26);
        const out = LATIN[reduced[0]] + LATIN[reduced[1]];
        if (out !== c.slice(k, k + 2)) bad.push(`${p.slice(k, k + 2)} → ${out} ≠ ${c.slice(k, k + 2)}`);
      }
      steps.push({
        title: 'Kontroll me të gjitha çiftet e njohura',
        lines: bad.length ? bad : [`Të ${n / 2} çiftet përputhen.`],
        tone: bad.length ? 'error' : 'check',
      });
      if (bad.length) throw new MathInputError('Çiftet e njohura nuk përputhen me asnjë matricë Hill 2×2.', { evidence: bad[0] });
      return { A, steps };
    }
  }
  throw new MathInputError('Nuk u gjetën dy kolona të hapura që formojnë matricë të kthyeshme modulo 26.', {
    evidence: 'Duhen më shumë çifte të njohura.',
  });
}

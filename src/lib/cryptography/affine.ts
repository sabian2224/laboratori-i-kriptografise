/**
 * Affine cipher (P03–P04, P07–P14; E2.3, E3.1, E4.1).
 *   E(x) = a·x + b mod 26, with PMP(a, 26) = 1
 *   D(y) = a⁻¹·(y − b) mod 26
 * Also: recovery of an unknown key from known plaintext pairs (P11–P14).
 */
import { LATIN, letterIndex, normalizeLatin, toLatinLetter } from './alphabet';
import { gcd, mod, modInverse, modInverseTraced, solveLinearCongruence } from '../mathematics/modular';
import { fmt } from '../mathematics/format';
import { MathInputError, type TraceStep } from '../mathematics/trace';
import type { Direction, Outcome } from './types';

export interface AffineKey {
  a: number;
  b: number;
}

export function validateAffineKey(key: AffineKey): { a: number; b: number; aInv: number } {
  if (!Number.isInteger(key.a) || !Number.isInteger(key.b)) {
    throw new MathInputError('Koeficientët a dhe b duhet të jenë numra të plotë.');
  }
  const a = mod(key.a, 26);
  const b = mod(key.b, 26);
  const g = gcd(a, 26);
  if (g !== 1) {
    throw new MathInputError(`a = ${a} nuk është njësi modulo 26, prandaj shifrimi nuk kthehet në mënyrë unike.`, {
      evidence: `PMP(${a}, 26) = ${g}`,
      field: 'a',
    });
  }
  return { a, b, aInv: modInverse(a, 26) as number };
}

export function affineCore(xs: ArrayLike<number>, key: { a: number; b: number; aInv: number }, direction: Direction): number[] {
  const out = new Array<number>(xs.length);
  if (direction === 'encrypt') {
    for (let i = 0; i < xs.length; i++) out[i] = (key.a * xs[i] + key.b) % 26;
  } else {
    for (let i = 0; i < xs.length; i++) out[i] = (key.aInv * (xs[i] - key.b + 26)) % 26;
  }
  return out;
}

export interface AffineRow {
  input: string;
  v: number;
  raw: number;
  reduced: number;
  output: string;
}

export function affine(
  text: string,
  key: AffineKey,
  direction: Direction,
  opts: { preserveFormatting?: boolean } = {},
): Outcome & { rows: AffineRow[]; a: number; b: number; aInv: number; constant: number } {
  const steps: TraceStep[] = [];
  const a = mod(key.a, 26);
  const b = mod(key.b, 26);
  steps.push({
    title: 'Kontrolli i çelësit',
    lines: [`a = ${a}, b = ${b}`, `PMP(${a}, 26) = ${gcd(a, 26)}`],
    tone: gcd(a, 26) === 1 ? 'check' : 'error',
    source: 'P03',
  });
  const k = validateAffineKey(key);
  // Inverse with the notebook's Euclid/Bézout trace (P14).
  const inv = modInverseTraced(a, 26, 'a');
  // D(y) = a⁻¹(y − b) = a⁻¹·y − a⁻¹·b ≡ a⁻¹·y + c (P10)
  const constant = mod(-k.aInv * b, 26);
  if (direction === 'encrypt') {
    steps.push({ title: 'Formula e shifrimit', lines: [`E(x) = ${a}·x + ${b} mod 26`], source: 'P03' });
  } else {
    steps.push({
      title: 'Izolimi i x',
      detail: 'Nga y ≡ a·x + b zbresim b dhe shumëzojmë me a⁻¹.',
      lines: [`y ≡ ${a}·x + ${b} (mod 26)`, `${a}·x ≡ y − ${b} (mod 26)`],
      source: 'P10',
    });
    steps.push(...inv.steps.map((s) => ({ ...s, source: s.source ?? 'P14' })));
    steps.push({
      title: 'Formula e deshifrimit',
      lines: [
        `D(y) = ${k.aInv}·(y − ${b}) = ${k.aInv}·y − ${k.aInv * b} ≡ ${k.aInv}·y + ${constant} (mod 26)`,
      ],
      source: 'P10',
    });
  }
  const preserve = opts.preserveFormatting ?? true;
  const norm = normalizeLatin(text);
  const rows: AffineRow[] = [];
  let output = '';
  for (const ch of preserve ? text : norm.letters) {
    const l = toLatinLetter(ch);
    if (l === null) {
      output += ch;
      continue;
    }
    const v = letterIndex(l);
    const raw = direction === 'encrypt' ? a * v + b : k.aInv * (v - b);
    const reduced = mod(raw, 26);
    rows.push({ input: l, v, raw, reduced, output: LATIN[reduced] });
    output += LATIN[reduced];
  }
  steps.push({
    title: 'Shkronjë pas shkronje',
    table: {
      head:
        direction === 'encrypt'
          ? ['P', 'x', `${a}·x + ${b}`, 'mod 26', 'C']
          : ['C', 'y', `${k.aInv}·(y − ${b})`, 'mod 26', 'P'],
      rows: rows.map((r) => [r.input, r.v, fmt(r.raw), r.reduced, r.output]),
    },
    source: 'P10',
  });
  const notes = [...norm.notes.filter((n) => !preserve || !n.startsWith('U hoqën'))];
  if (preserve && norm.removed) notes.push('Hapësirat dhe pikësimi kalojnë të pandryshuara si shenja formatimi.');
  return { output, rows, a, b, aInv: k.aInv, constant, notes, steps, prepared: norm.letters };
}

/* ------------------------------------------------------------------ */
/* Unknown key from known pairs (P11–P14)                              */
/* ------------------------------------------------------------------ */

export interface KnownPair {
  /** plaintext letter index */
  x: number;
  /** ciphertext letter index */
  y: number;
}

export interface AffineCandidate {
  a: number;
  b: number;
  valid: boolean;
  reason: string;
}

export interface AffineRecovery {
  candidates: AffineCandidate[];
  keys: AffineKey[];
  steps: TraceStep[];
  unique: boolean;
}

/**
 * Solves a·x₁ + b ≡ y₁, a·x₂ + b ≡ y₂ by subtraction, then tests every candidate on all pairs.
 * Returns all valid invertible keys; never declares uniqueness without evidence.
 */
export function affineRecoverKey(pairs: KnownPair[]): AffineRecovery {
  const steps: TraceStep[] = [];
  const distinct = pairs.filter((p, i) => pairs.findIndex((q) => q.x === p.x && q.y === p.y) === i);
  if (distinct.length < 2) {
    throw new MathInputError('Duhen të paktën dy çifte të ndryshme (x, y) për të gjetur a dhe b.');
  }
  steps.push({
    title: 'Ekuacionet',
    table: {
      head: ['Çifti', 'Ekuacioni në ℤ₂₆'],
      rows: distinct.map((p) => [`${LATIN[p.x]} → ${LATIN[p.y]}`, `${p.x}a + b ≡ ${p.y}`]),
    },
    source: 'P11',
  });
  // Pick the first pair of equations whose difference in x is non-zero.
  let i2 = 1;
  while (i2 < distinct.length && distinct[i2].x === distinct[0].x) i2++;
  if (i2 >= distinct.length) throw new MathInputError('Të gjitha çiftet kanë të njëjtën shkronjë të hapur; s’ka informacion të ri.');
  const p1 = distinct[0];
  const p2 = distinct[i2];
  const dx = p1.x - p2.x;
  const dy = p1.y - p2.y;
  steps.push({
    title: 'Zbresim dy ekuacionet',
    lines: [`(${p1.x} − ${p2.x})·a ≡ ${p1.y} − ${p2.y}`, `${fmt(dx)}·a ≡ ${fmt(dy)} ≡ ${mod(dy, 26)} (mod 26)`],
    source: 'P12',
  });
  const lc = solveLinearCongruence(dx, dy, 26);
  steps.push(...lc.steps.map((s) => ({ ...s, title: `a: ${s.title}` })));
  const candidates: AffineCandidate[] = [];
  for (const a of lc.solutions) {
    const b = mod(p1.y - a * p1.x, 26);
    let reason = '';
    let valid = true;
    for (const p of distinct) {
      const val = mod(a * p.x + b, 26);
      if (val !== p.y) {
        valid = false;
        reason = `${p.x}·${a} + ${b} = ${p.x * a + b} ≡ ${val} ≠ ${p.y} (${LATIN[p.x]} → ${LATIN[val]}, jo ${LATIN[p.y]})`;
        break;
      }
    }
    if (valid && gcd(a, 26) !== 1) {
      valid = false;
      reason = `PMP(${a}, 26) = ${gcd(a, 26)}: a nuk është njësi, çelësi nuk kthehet.`;
    }
    if (valid) reason = 'Plotëson të gjitha çiftet dhe a është i kthyeshëm.';
    candidates.push({ a, b, valid, reason });
  }
  steps.push({
    title: 'Provojmë kandidatët',
    detail: 'Për çdo kandidat: b ≡ y₁ − a·x₁, pastaj kontroll me të gjitha çiftet.',
    table: {
      head: ['a', 'b', 'Vendimi', 'Arsyeja'],
      rows: candidates.map((c) => [c.a, c.b, c.valid ? 'pranohet' : 'përjashtohet', c.reason]),
    },
    tone: candidates.some((c) => c.valid) ? 'check' : 'error',
    source: 'P12',
  });
  const keys = candidates.filter((c) => c.valid).map(({ a, b }) => ({ a, b }));
  if (keys.length === 1) {
    const inv = modInverse(keys[0].a, 26) as number;
    steps.push({
      title: 'Çelësi dhe funksioni i deshifrimit',
      lines: [`(a, b) = (${keys[0].a}, ${keys[0].b})`, `D(y) = ${inv}·(y − ${keys[0].b}) ≡ ${inv}·y + ${mod(-inv * keys[0].b, 26)} (mod 26)`],
      tone: 'check',
      source: 'P13',
    });
  }
  return { candidates, keys, steps, unique: keys.length === 1 };
}

/** Known pairs from two aligned strings (plaintext prefix ↔ ciphertext prefix). */
export function pairsFromStrings(plain: string, cipher: string): KnownPair[] {
  const p = normalizeLatin(plain).letters;
  const c = normalizeLatin(cipher).letters;
  const n = Math.min(p.length, c.length);
  return Array.from({ length: n }, (_, i) => ({ x: letterIndex(p[i]), y: letterIndex(c[i]) }));
}

/** All 312 affine keys (educational brute force). */
export function allAffineKeys(): AffineKey[] {
  const keys: AffineKey[] = [];
  for (let a = 1; a < 26; a++) if (gcd(a, 26) === 1) for (let b = 0; b < 26; b++) keys.push({ a, b });
  return keys;
}


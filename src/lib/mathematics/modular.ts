/**
 * Modular arithmetic: remainders, PMP (gcd), the Euclidean algorithm with the
 * notebook's backward Bézout substitution (P04, P13–P16), modular inverses and
 * linear congruences (P07–P09, P12).
 *
 * Numbers used by the classical ciphers are small, but the same routines serve
 * RSA/ElGamal, so the traced versions work on BigInt.
 */
import { fmt, fmtP } from './format';
import { MathInputError, type TraceStep } from './trace';

/* ------------------------------------------------------------------ */
/* Remainders                                                          */
/* ------------------------------------------------------------------ */

/** Least non-negative residue, ((a % m) + m) % m (KB p.6, T). */
export function mod(a: number, m: number): number {
  if (!Number.isInteger(a) || !Number.isInteger(m) || m <= 0) {
    throw new MathInputError(`Moduli duhet të jetë numër i plotë pozitiv (u dha ${m}).`);
  }
  const r = a % m;
  return r < 0 ? r + m : r;
}

export function modB(a: bigint, m: bigint): bigint {
  if (m <= 0n) throw new MathInputError(`Moduli duhet të jetë pozitiv (u dha ${m}).`);
  const r = a % m;
  return r < 0n ? r + m : r;
}

/** a = m·q + r with q = ⌊a/m⌋ and 0 ≤ r < m. */
export function divisionWithRemainder(a: number, m: number): { q: number; r: number; line: string } {
  const r = mod(a, m);
  const q = (a - r) / m;
  return { q, r, line: `${fmt(a)} = ${fmtP(q)}·${m} + ${r}` };
}

/* ------------------------------------------------------------------ */
/* PMP / gcd                                                           */
/* ------------------------------------------------------------------ */

export function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b !== 0) [a, b] = [b, a % b];
  return a;
}

export function gcdB(a: bigint, b: bigint): bigint {
  if (a < 0n) a = -a;
  if (b < 0n) b = -b;
  while (b !== 0n) [a, b] = [b, a % b];
  return a;
}

/** Fast extended Euclid: returns g, x, y with a·x + b·y = g. */
export function egcdB(a: bigint, b: bigint): { g: bigint; x: bigint; y: bigint } {
  let [oldR, r] = [a, b];
  let [oldS, s] = [1n, 0n];
  let [oldT, t] = [0n, 1n];
  while (r !== 0n) {
    const q = oldR / r;
    [oldR, r] = [r, oldR - q * r];
    [oldS, s] = [s, oldS - q * s];
    [oldT, t] = [t, oldT - q * t];
  }
  return { g: oldR, x: oldS, y: oldT };
}

/** Modular inverse without trace; null when PMP(a,m) ≠ 1. */
export function modInverse(a: number, m: number): number | null {
  const inv = modInverseB(BigInt(a), BigInt(m));
  return inv === null ? null : Number(inv);
}

export function modInverseB(a: bigint, m: bigint): bigint | null {
  if (m <= 0n) return null;
  if (m === 1n) return 0n;
  const { g, x } = egcdB(modB(a, m), m);
  if (g !== 1n) return null;
  return modB(x, m);
}

/* ------------------------------------------------------------------ */
/* Traced Euclid + Bézout (notebook style)                             */
/* ------------------------------------------------------------------ */

export interface EuclidDivision {
  /** A = q·B + r */
  A: bigint;
  B: bigint;
  q: bigint;
  r: bigint;
}

export interface EuclidTrace {
  /** The modulus m (first dividend). */
  m: bigint;
  /** a reduced modulo m. */
  a: bigint;
  divisions: EuclidDivision[];
  gcd: bigint;
  /** Bézout coefficients: gcd = xM·m + xA·a. */
  xM: bigint;
  xA: bigint;
  /** Backward substitution lines, e.g. "1 = 4 − 3", "= 2·4 − 7", … */
  substitution: string[];
  /** a⁻¹ mod m, when gcd = 1. */
  inverse: bigint | null;
}

/** Joins signed terms, writing a positive term first when possible ("2·4 − 7"). */
function joinTerms(terms: { c: bigint; body: string }[]): string {
  const nz = terms.filter((t) => t.c !== 0n);
  if (nz.length === 0) return '0';
  if (nz.length === 2 && nz[0].c < 0n && nz[1].c > 0n) nz.reverse();
  return nz
    .map((t, i) => {
      const neg = t.c < 0n;
      const abs = neg ? -t.c : t.c;
      const coef = abs === 1n ? '' : `${abs}·`;
      const text = `${coef}${t.body}`;
      if (i === 0) return neg ? `−${text}` : text;
      return neg ? ` − ${text}` : ` + ${text}`;
    })
    .join('');
}

function lin(c1: bigint, v1: bigint, c2: bigint, v2: bigint): string {
  return joinTerms([
    { c: c1, body: `${v1}` },
    { c: c2, body: `${v2}` },
  ]);
}

/**
 * Runs the Euclidean algorithm on (m, a mod m) and substitutes backwards,
 * exactly as P04/P16 do, e.g. for (18,7):
 *   18 = 2·7 + 4, 7 = 1·4 + 3, 4 = 1·3 + 1
 *   1 = 4 − 3 = 4 − (7 − 4) = 2·4 − 7 = 2·(18 − 2·7) − 7 = 2·18 − 5·7
 */
export function euclidTrace(aIn: bigint | number, mIn: bigint | number): EuclidTrace {
  const m = BigInt(mIn);
  if (m <= 1n) throw new MathInputError(`Moduli duhet të jetë m > 1 (u dha ${m}).`, { field: 'm' });
  const a = modB(BigInt(aIn), m);
  const divisions: EuclidDivision[] = [];
  let A = m;
  let B = a;
  while (B !== 0n) {
    const q = A / B;
    const r = A - q * B;
    divisions.push({ A, B, q, r });
    A = B;
    B = r;
  }
  const g = A; // last non-zero remainder (or m itself when a ≡ 0)
  const substitution: string[] = [];
  let xM = 0n;
  let xA = 0n;

  if (a === 0n) {
    // PMP(m, 0) = m. No inverse.
    xM = 1n;
    xA = 0n;
  } else if (divisions.length === 1) {
    // B divides A at once: g = a.
    xM = 0n;
    xA = 1n;
  } else {
    // remainders r0=m, r1=a, r2, ...; g = r_{n}. Division index k: r_{k} = q·r_{k+1} + r_{k+2}.
    const rem: bigint[] = [m, a, ...divisions.map((d) => d.r)];
    // g appears as remainder of division (len−2): g = r_{n−2} − q_{n−2}·r_{n−1}
    const last = divisions.length - 2;
    let iHi = last; // g = cHi·r_{iHi} + cLo·r_{iHi+1}
    let cHi = 1n;
    let cLo = -divisions[last].q;
    substitution.push(`${g} = ${lin(cHi, rem[iHi], cLo, rem[iHi + 1])}`);
    while (iHi > 0) {
      // substitute r_{iHi+1} = r_{iHi−1} − q_{iHi−1}·r_{iHi}
      const d = divisions[iHi - 1];
      const expanded = joinTerms([
        { c: cHi, body: `${rem[iHi]}` },
        { c: cLo, body: `(${rem[iHi - 1]} − ${d.q === 1n ? '' : `${d.q}·`}${rem[iHi]})` },
      ]);
      const newHi = cLo;
      const newLo = cHi - cLo * d.q;
      // now g = newHi·r_{iHi−1} + newLo·r_{iHi}
      substitution.push(`  = ${expanded}`);
      substitution.push(`  = ${lin(newHi, rem[iHi - 1], newLo, rem[iHi])}`);
      cHi = newHi;
      cLo = newLo;
      iHi -= 1;
    }
    xM = cHi;
    xA = cLo;
  }

  const inverse = g === 1n ? modB(xA, m) : null;
  return { m, a, divisions, gcd: g, xM, xA, substitution, inverse };
}

/** Converts a Euclid trace into displayable steps. */
export function euclidSteps(t: EuclidTrace, label = 'a'): TraceStep[] {
  const steps: TraceStep[] = [];
  steps.push({
    title: `Algoritmi i Euklidit për (${t.m}, ${t.a})`,
    detail: 'Pjesëtim me mbetje deri sa mbetja të bëhet 0. Mbetja e fundit jozero është PMP.',
    table: {
      head: ['Hapi', 'Pjesëtimi', 'Mbetja si kombinim'],
      rows: t.divisions.map((d, i) => [
        i + 1,
        `${d.A} = ${d.q}·${d.B} + ${d.r}`,
        d.r === 0n ? '—' : `${d.r} = ${d.A} − ${d.q === 1n ? '' : `${d.q}·`}${d.B}`,
      ]),
    },
  });
  if (t.gcd !== 1n) {
    steps.push({
      title: 'Përfundimi',
      lines: [`PMP(${t.m}, ${t.a}) = ${t.gcd} ≠ 1`, `${label} nuk ka invers modulo ${t.m}.`],
      tone: 'error',
    });
    return steps;
  }
  if (t.substitution.length > 0) {
    steps.push({
      title: 'Zëvendësimi mbrapsht (Bézout)',
      detail: 'Shprehim 1 me mbetjet, duke zëvendësuar nga rreshti i fundit drejt fillimit.',
      lines: t.substitution,
    });
  }
  steps.push({
    title: 'Inversi modular',
    lines: [
      `1 = ${fmtP(t.xM)}·${t.m} + ${fmtP(t.xA)}·${t.a}`,
      `${t.a}⁻¹ ≡ ${fmt(t.xA)} ≡ ${t.inverse} (mod ${t.m})`,
      `Kontroll: ${t.a}·${t.inverse} = ${t.a * (t.inverse as bigint)} ≡ 1 (mod ${t.m})`,
    ],
    tone: 'check',
  });
  return steps;
}

/** Traced modular inverse; throws MathInputError with the gcd as evidence. */
export function modInverseTraced(
  a: bigint | number,
  m: bigint | number,
  label = 'a',
): { inverse: bigint; trace: EuclidTrace; steps: TraceStep[] } {
  const trace = euclidTrace(a, m);
  const steps = euclidSteps(trace, label);
  if (trace.inverse === null) {
    throw new MathInputError(`${label} = ${trace.a} nuk ka invers modulo ${trace.m}.`, {
      evidence: `PMP(${trace.a}, ${trace.m}) = ${trace.gcd}`,
      field: label,
    });
  }
  return { inverse: trace.inverse, trace, steps };
}

/* ------------------------------------------------------------------ */
/* Linear congruence u·x ≡ v (mod m)                                   */
/* ------------------------------------------------------------------ */

export interface LinearCongruenceResult {
  solutions: number[];
  g: number;
  steps: TraceStep[];
}

/**
 * Solves u·x ≡ v (mod m). With g = PMP(u,m) there are g solutions modulo m when g | v,
 * otherwise none (KB p.6). For g > 1 the notebook (P12) divides u, v and m by g.
 */
export function solveLinearCongruence(u: number, v: number, m: number): LinearCongruenceResult {
  const uu = mod(u, m);
  const vv = mod(v, m);
  const g = gcd(uu, m);
  const steps: TraceStep[] = [];
  steps.push({
    title: 'Ekuacioni',
    lines: [`${uu}·x ≡ ${vv} (mod ${m})`, `PMP(${uu}, ${m}) = ${g}`],
  });
  if (uu === 0) {
    const sols = vv === 0 ? Array.from({ length: m }, (_, i) => i) : [];
    steps.push({
      title: 'Koeficienti zero',
      lines: [vv === 0 ? 'Çdo x është zgjidhje.' : `0 ≢ ${vv}: s'ka zgjidhje.`],
      tone: vv === 0 ? 'warn' : 'error',
    });
    return { solutions: sols, g: m, steps };
  }
  if (vv % g !== 0) {
    steps.push({
      title: 'Pa zgjidhje',
      lines: [`${g} nuk pjesëton ${vv}, prandaj kongruenca s'ka zgjidhje.`],
      tone: 'error',
    });
    return { solutions: [], g, steps };
  }
  const u2 = uu / g;
  const v2 = vv / g;
  const m2 = m / g;
  if (g > 1) {
    steps.push({
      title: `Pjesëtojmë me ${g}`,
      lines: [`${u2}·x ≡ ${v2} (mod ${m2})`],
    });
  }
  const inv = m2 === 1 ? 0 : (modInverse(u2, m2) as number);
  const x0 = m2 === 1 ? 0 : mod(inv * v2, m2);
  if (m2 > 1) {
    steps.push({
      title: 'Shumëzojmë me inversin',
      lines: [
        `${u2}⁻¹ ≡ ${inv} (mod ${m2}) sepse ${u2}·${inv} = ${u2 * inv} ≡ 1`,
        `x ≡ ${inv}·${v2} = ${inv * v2} ≡ ${x0} (mod ${m2})`,
      ],
    });
  }
  const solutions = Array.from({ length: g }, (_, i) => x0 + i * m2);
  if (g > 1) {
    steps.push({
      title: `Kandidatët në 0–${m - 1}`,
      lines: [`x ∈ {${solutions.join(', ')}}`],
      tone: 'warn',
    });
  }
  steps.push({
    title: 'Kontroll',
    lines: solutions.map((x) => `${uu}·${x} = ${uu * x} ≡ ${mod(uu * x, m)} (mod ${m})`),
    tone: 'check',
  });
  return { solutions, g, steps };
}

/* ------------------------------------------------------------------ */
/* Euler φ for small numbers (used for key-space statements)           */
/* ------------------------------------------------------------------ */

export function eulerPhi(n: number): number {
  let result = n;
  let x = n;
  for (let p = 2; p * p <= x; p++) {
    if (x % p === 0) {
      while (x % p === 0) x /= p;
      result -= result / p;
    }
  }
  if (x > 1) result -= result / x;
  return result;
}

/** Units of Z_m (elements with an inverse). */
export function unitsMod(m: number): number[] {
  const out: number[] = [];
  for (let a = 1; a < m; a++) if (gcd(a, m) === 1) out.push(a);
  return out;
}

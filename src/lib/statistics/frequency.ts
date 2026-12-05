/**
 * Frequency analysis (KB p.28): f(s) = count(s) / N over a fixed alphabet,
 * empirical entropy Ĥ = −Σ f log₂ f (zero terms skipped), and the index of
 * coincidence [A] used to expose Vigenère periodicity.
 */

export interface FrequencyTable {
  /** Category labels (e.g. A–Z). */
  labels: string[];
  counts: number[];
  /** Relative frequencies; NaN-free only when total > 0. */
  freqs: number[];
  total: number;
}

export function frequencyTable(symbols: Iterable<string>, labels: readonly string[]): FrequencyTable {
  const index = new Map(labels.map((l, i) => [l, i]));
  const counts = new Array<number>(labels.length).fill(0);
  let total = 0;
  for (const s of symbols) {
    const i = index.get(s);
    if (i === undefined) continue;
    counts[i]++;
    total++;
  }
  return { labels: [...labels], counts, freqs: counts.map((c) => (total ? c / total : 0)), total };
}

/** Frequencies over arbitrary values (numbers serialised as strings). */
export function valueFrequencies(values: Iterable<string>): { distinct: number; counts: Map<string, number>; total: number } {
  const counts = new Map<string, number>();
  let total = 0;
  for (const v of values) {
    counts.set(v, (counts.get(v) ?? 0) + 1);
    total++;
  }
  return { distinct: counts.size, counts, total };
}

export function entropyFromCounts(counts: Iterable<number>): number {
  const arr = [...counts];
  const total = arr.reduce((a, b) => a + b, 0);
  if (total === 0) return NaN;
  let h = 0;
  for (const c of arr) {
    if (c === 0) continue;
    const p = c / total;
    h -= p * Math.log2(p);
  }
  return h;
}

/** IC = Σ nᵢ(nᵢ − 1) / (N(N − 1)). Uniform A–Z gives ≈ 1/26 ≈ 0.0385. */
export function indexOfCoincidence(counts: readonly number[]): number {
  const N = counts.reduce((a, b) => a + b, 0);
  if (N < 2) return NaN;
  let s = 0;
  for (const c of counts) s += c * (c - 1);
  return s / (N * (N - 1));
}

/** χ² distance between observed counts and expected relative frequencies. */
export function chiSquared(counts: readonly number[], expected: readonly number[]): number {
  const N = counts.reduce((a, b) => a + b, 0);
  let s = 0;
  for (let i = 0; i < counts.length; i++) {
    const e = expected[i] * N;
    if (e > 0) s += (counts[i] - e) ** 2 / e;
  }
  return s;
}

/** Sorted (descending) counts: equal for texts related by a fixed substitution. */
export function sortedProfile(counts: readonly number[]): number[] {
  return [...counts].sort((a, b) => b - a);
}

export function sameProfile(a: readonly number[], b: readonly number[]): boolean {
  const x = sortedProfile(a);
  const y = sortedProfile(b);
  return x.length === y.length && x.every((v, i) => v === y[i]);
}

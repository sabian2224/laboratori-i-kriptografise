/**
 * Descriptive statistics for timing samples (KB p.30: median and IQR are reported,
 * alongside mean, standard deviation, minimum and maximum).
 */

export interface Summary {
  n: number;
  mean: number;
  median: number;
  min: number;
  max: number;
  /** Sample standard deviation (n − 1). */
  std: number;
  q1: number;
  q3: number;
  iqr: number;
}

export function mean(xs: readonly number[]): number {
  if (xs.length === 0) return NaN;
  let s = 0;
  for (const x of xs) s += x;
  return s / xs.length;
}

/** Quantile with linear interpolation between order statistics (type 7, as in R / NumPy). */
export function quantile(xs: readonly number[], q: number): number {
  if (xs.length === 0) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  const pos = (s.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return s[lo] + (s[hi] - s[lo]) * (pos - lo);
}

export function median(xs: readonly number[]): number {
  return quantile(xs, 0.5);
}

export function std(xs: readonly number[]): number {
  if (xs.length < 2) return 0;
  const m = mean(xs);
  let s = 0;
  for (const x of xs) s += (x - m) ** 2;
  return Math.sqrt(s / (xs.length - 1));
}

export function summarize(xs: readonly number[]): Summary {
  if (xs.length === 0) return { n: 0, mean: NaN, median: NaN, min: NaN, max: NaN, std: NaN, q1: NaN, q3: NaN, iqr: NaN };
  const q1 = quantile(xs, 0.25);
  const q3 = quantile(xs, 0.75);
  return {
    n: xs.length,
    mean: mean(xs),
    median: median(xs),
    min: Math.min(...xs),
    max: Math.max(...xs),
    std: std(xs),
    q1,
    q3,
    iqr: q3 - q1,
  };
}

/**
 * Least squares fit of log(y) = a + b·log(x). The slope b estimates how time grows with
 * input size (b ≈ 1 means linear growth). Returns null with fewer than two distinct x.
 */
export function logLogSlope(points: { x: number; y: number }[]): { slope: number; intercept: number; r2: number } | null {
  const pts = points.filter((p) => p.x > 0 && p.y > 0);
  if (new Set(pts.map((p) => p.x)).size < 2) return null;
  const X = pts.map((p) => Math.log(p.x));
  const Y = pts.map((p) => Math.log(p.y));
  const mx = mean(X);
  const my = mean(Y);
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (let i = 0; i < X.length; i++) {
    sxy += (X[i] - mx) * (Y[i] - my);
    sxx += (X[i] - mx) ** 2;
    syy += (Y[i] - my) ** 2;
  }
  const slope = sxy / sxx;
  const intercept = my - slope * mx;
  const r2 = syy === 0 ? 1 : (sxy * sxy) / (sxx * syy);
  return { slope, intercept, r2 };
}

/** True when the interquartile ranges do not overlap and a is entirely below b. */
export function clearlyLower(a: Summary, b: Summary): boolean {
  return a.q3 < b.q1;
}

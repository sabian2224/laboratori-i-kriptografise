/**
 * Measurement primitives (KB p.30, EXPERIMENTAL_METHODOLOGY.md):
 * - high-resolution timer (performance.now);
 * - calibration: an operation is repeated in a batch until one batch lasts ≥ minSampleMs,
 *   so that timer resolution does not dominate very fast operations;
 * - per-operation time = batch duration / batch size.
 */

export const now: () => number = () => performance.now();

/** Prevents the engine from treating measured calls as dead code. */
let sink = 0;
export function consume(v: unknown): void {
  if (v === null || v === undefined) return;
  if (typeof v === 'object' && 'length' in (v as object)) sink = (sink + ((v as { length: number }).length | 0)) | 0;
  else sink = (sink + 1) | 0;
}
export function sinkValue(): number {
  return sink;
}

/** Runs fn `batch` times and returns the elapsed milliseconds. */
export function timeBatch(fn: () => unknown, batch: number): number {
  const t0 = now();
  for (let i = 0; i < batch; i++) consume(fn());
  return now() - t0;
}

/** Doubles the batch size until a batch lasts at least minMs (bounded). */
export function calibrate(fn: () => unknown, minMs: number, maxBatch = 1 << 20): number {
  let batch = 1;
  for (;;) {
    const t = timeBatch(fn, batch);
    if (t >= minMs || batch >= maxBatch) return batch;
    // jump closer to the target when far below it
    const factor = t <= 0 ? 8 : Math.min(8, Math.max(2, Math.ceil(minMs / t)));
    batch = Math.min(maxBatch, batch * factor);
  }
}

/** Smallest positive difference between consecutive timer readings, in microseconds. */
export function timerResolutionUs(trials = 2000): number {
  let best = Infinity;
  for (let i = 0; i < trials; i++) {
    const a = now();
    let b = now();
    while (b === a) b = now();
    best = Math.min(best, b - a);
  }
  return Math.round(best * 1000 * 1000) / 1000;
}

/** Seeded Fisher–Yates shuffle (measurement order randomisation). */
export function shuffled<T>(items: readonly T[], rnd: () => number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

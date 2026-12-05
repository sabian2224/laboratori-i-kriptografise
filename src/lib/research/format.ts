/** Number formatting for results (Albanian conventions: decimal comma). */

const cache = new Map<string, Intl.NumberFormat>();
function nf(digits: number): Intl.NumberFormat {
  const k = String(digits);
  let f = cache.get(k);
  if (!f) {
    try {
      f = new Intl.NumberFormat('sq-AL', { maximumFractionDigits: digits, minimumFractionDigits: 0 });
    } catch {
      f = new Intl.NumberFormat('en-US', { maximumFractionDigits: digits });
    }
    cache.set(k, f);
  }
  return f;
}

export function num(x: number, digits = 2): string {
  if (!Number.isFinite(x)) return '—';
  return nf(digits).format(x);
}

/** Significant-figure formatting for small timings. */
export function sig(x: number, s = 3): string {
  if (!Number.isFinite(x)) return '—';
  if (x === 0) return '0';
  const d = Math.max(0, s - 1 - Math.floor(Math.log10(Math.abs(x))));
  return num(Number(x.toFixed(Math.min(d, 8))), Math.min(d, 8));
}

/** Microseconds with an automatic unit. */
export function duration(us: number): string {
  if (!Number.isFinite(us)) return '—';
  if (us >= 1e6) return `${sig(us / 1e6)} s`;
  if (us >= 1e3) return `${sig(us / 1e3)} ms`;
  if (us >= 1) return `${sig(us)} µs`;
  return `${sig(us * 1000)} ns`;
}

export function pct(x: number, digits = 1): string {
  return `${num(x * 100, digits)}%`;
}

export function rate(perSecond: number): string {
  if (!Number.isFinite(perSecond) || perSecond <= 0) return '—';
  if (perSecond >= 1e9) return `${sig(perSecond / 1e9)} mld/s`;
  if (perSecond >= 1e6) return `${sig(perSecond / 1e6)} mln/s`;
  if (perSecond >= 1e3) return `${sig(perSecond / 1e3)} mijë/s`;
  return `${sig(perSecond)}/s`;
}

export function dateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('sq-AL', { dateStyle: 'long', timeStyle: 'short' });
  } catch {
    return iso;
  }
}

export function dateOnly(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('sq-AL', { dateStyle: 'long' });
  } catch {
    return iso.slice(0, 10);
  }
}

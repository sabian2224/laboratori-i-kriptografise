/**
 * Randomness.
 * - Keys are generated with the browser's CSPRNG (crypto.getRandomValues).
 * - Sample messages for experiments use a seeded PRNG so that a study can be repeated
 *   exactly; the seed is stored with the study configuration.
 */
import { isPrime } from './primes';
import { gcd } from './modular';

function cryptoObj(): Crypto {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (!c?.getRandomValues) throw new Error('Shfletuesi nuk ofron crypto.getRandomValues.');
  return c;
}

/** Uniform integer in [min, max] (inclusive) using rejection sampling. */
export function secureRandomInt(min: number, max: number): number {
  if (!Number.isSafeInteger(min) || !Number.isSafeInteger(max) || max < min) {
    throw new Error('Interval i pavlefshëm për numrin e rastësishëm.');
  }
  const range = max - min + 1;
  if (range === 1) return min;
  if (range > 2 ** 32) return Number(secureRandomBigInt(BigInt(min), BigInt(max)));
  const limit = Math.floor(2 ** 32 / range) * range;
  const buf = new Uint32Array(1);
  for (;;) {
    cryptoObj().getRandomValues(buf);
    if (buf[0] < limit) return min + (buf[0] % range);
  }
}

/** Uniform BigInt in [min, max] (inclusive). */
export function secureRandomBigInt(min: bigint, max: bigint): bigint {
  if (max < min) throw new Error('Interval i pavlefshëm.');
  const range = max - min + 1n;
  const bits = range.toString(2).length;
  const bytes = Math.ceil(bits / 8);
  const mask = (1n << BigInt(bits)) - 1n;
  const buf = new Uint8Array(bytes);
  for (;;) {
    cryptoObj().getRandomValues(buf);
    let v = 0n;
    for (const b of buf) v = (v << 8n) | BigInt(b);
    v &= mask;
    if (v < range) return min + v;
  }
}

export function secureRandomBits(length: number): string {
  const buf = new Uint8Array(length);
  cryptoObj().getRandomValues(buf);
  let s = '';
  for (const b of buf) s += (b & 1).toString();
  return s;
}

export function secureChoice<T>(items: readonly T[]): T {
  return items[secureRandomInt(0, items.length - 1)];
}

/** Random prime in [lo, hi]. */
export function randomPrimeBetween(lo: bigint, hi: bigint, filter?: (p: bigint) => boolean): bigint {
  for (let i = 0; i < 100_000; i++) {
    const c = secureRandomBigInt(lo, hi) | 1n;
    if (c <= hi && isPrime(c) && (!filter || filter(c))) return c;
  }
  throw new Error('Nuk u gjet numër i thjeshtë në intervalin e kërkuar.');
}

/** Random unit modulo m (PMP(a,m)=1), in [1, m−1]. */
export function randomUnit(m: number): number {
  for (;;) {
    const a = secureRandomInt(1, m - 1);
    if (gcd(a, m) === 1) return a;
  }
}

/* ------------------------------------------------------------------ */
/* Seeded PRNG for reproducible sample messages (not for keys)         */
/* ------------------------------------------------------------------ */

/** mulberry32: small, fast, deterministic 32-bit PRNG. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

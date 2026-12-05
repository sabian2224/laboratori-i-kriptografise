/**
 * Primality and small-number factorisation for parameter validation.
 * Deterministic Miller–Rabin (first 13 prime bases) is exact for n < 3.3·10²⁴,
 * which covers every parameter the laboratory accepts.
 */
import { modPow } from './modpow';

const SMALL_PRIMES = [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n, 41n];
export const PRIMALITY_LIMIT = 3_317_044_064_679_887_385_961_981n;

export function isPrime(nIn: bigint | number): boolean {
  const n = BigInt(nIn);
  if (n < 2n) return false;
  for (const p of SMALL_PRIMES) {
    if (n === p) return true;
    if (n % p === 0n) return false;
  }
  let d = n - 1n;
  let s = 0;
  while ((d & 1n) === 0n) {
    d >>= 1n;
    s++;
  }
  outer: for (const a of SMALL_PRIMES) {
    let x = modPow(a, d, n);
    if (x === 1n || x === n - 1n) continue;
    for (let r = 1; r < s; r++) {
      x = (x * x) % n;
      if (x === n - 1n) continue outer;
    }
    return false;
  }
  return true;
}

/** Prime factorisation by trial division. Throws if the search would exceed `limit`. */
export function factorize(nIn: bigint | number, limit = 10_000_000n): Map<bigint, number> {
  let n = BigInt(nIn);
  const out = new Map<bigint, number>();
  if (n < 2n) return out;
  for (let p = 2n; p * p <= n; p += p === 2n ? 1n : 2n) {
    if (p > limit) throw new Error('Faktorizimi me pjesëtim provues kërkon numër më të vogël.');
    while (n % p === 0n) {
      out.set(p, (out.get(p) ?? 0) + 1);
      n /= p;
    }
  }
  if (n > 1n) out.set(n, (out.get(n) ?? 0) + 1);
  return out;
}

export function distinctPrimeFactors(n: bigint | number): bigint[] {
  return [...factorize(n).keys()];
}

/** Integer square root ⌊√n⌋ for BigInt (Newton). */
export function isqrt(n: bigint): bigint {
  if (n < 0n) throw new Error('isqrt: numër negativ');
  if (n < 2n) return n;
  let x = BigInt(Math.floor(Math.sqrt(Number(n))));
  // refine (Number precision is insufficient for large n)
  while (x * x > n) x = (x + n / x) / 2n;
  while ((x + 1n) * (x + 1n) <= n) x += 1n;
  return x;
}

export function isPerfectSquare(n: bigint): boolean {
  if (n < 0n) return false;
  const r = isqrt(n);
  return r * r === n;
}

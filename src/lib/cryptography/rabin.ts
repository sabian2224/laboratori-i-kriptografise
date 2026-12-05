/**
 * Rabin — supplementary procedure [A/T] for E1.4, E2.4, E3.5, E4.3.
 *   C = m² mod n, n = p·q with p ≡ q ≡ 3 (mod 4)
 *   D(C) = { r ∈ ℤₙ : r² ≡ C (mod n) } — all candidates are returned.
 * Local roots: r_p = C^((p+1)/4) mod p (verified), combined with CRT:
 *   r = u + p·((v − u)·p⁻¹ mod q) mod n.
 */
import { modB, modInverseB } from '../mathematics/modular';
import { crtPair, sqrtModPrime3mod4 } from '../mathematics/number-theory';
import { factorize, isPrime } from '../mathematics/primes';
import { MathInputError, type TraceStep } from '../mathematics/trace';
import { assertBlocksBelow, encodeBlocks, TRACE_BLOCK_LIMIT, type BlockInputMode } from './blocks';
import { LATIN } from './alphabet';
import type { Direction, Outcome } from './types';

export interface RabinKey {
  n: bigint;
  p?: bigint;
  q?: bigint;
}

export function rabinFactors(key: RabinKey): { p: bigint; q: bigint; steps: TraceStep[] } {
  const steps: TraceStep[] = [];
  let { p, q } = key;
  if (p === undefined || q === undefined) {
    const f = factorize(key.n);
    const primes = [...f.entries()];
    if (primes.length !== 2 || primes.some(([, k]) => k !== 1)) {
      throw new MathInputError(`n = ${key.n} duhet të jetë prodhim i dy numrave të thjeshtë të ndryshëm.`, {
        evidence: `${key.n} = ${primes.map(([pr, k]) => (k > 1 ? `${pr}^${k}` : `${pr}`)).join('·')}`,
      });
    }
    [p, q] = [primes[0][0], primes[1][0]];
    steps.push({ title: 'Faktorizimi i n', lines: [`n = ${key.n} = ${p}·${q}`], detail: 'Me pjesëtim provues (parametra të vegjël).' });
  }
  if (p * q !== key.n) throw new MathInputError('p·q ≠ n.', { evidence: `${p}·${q} = ${p * q}` });
  if (p === q || !isPrime(p) || !isPrime(q)) throw new MathInputError('p dhe q duhet të jenë prime të ndryshme.');
  for (const [name, v] of [['p', p], ['q', q]] as const) {
    if (v % 4n !== 3n) {
      throw new MathInputError(`Ky profil kërkon ${name} ≡ 3 (mod 4).`, { evidence: `${v} mod 4 = ${v % 4n}`, field: name });
    }
  }
  steps.push({ title: 'Kushti i profilit', lines: [`${p} mod 4 = 3, ${q} mod 4 = 3`], tone: 'check' });
  return { p, q, steps };
}

export interface RabinRootRow {
  u: bigint;
  v: bigint;
  r: bigint;
  check: bigint;
}

export interface RabinDecryption {
  C: bigint;
  rootsP: bigint[];
  rootsQ: bigint[];
  combos: RabinRootRow[];
  roots: bigint[];
}

export function rabinDecryptBlock(C: bigint, p: bigint, q: bigint): RabinDecryption {
  const n = p * q;
  const rp = sqrtModPrime3mod4(C, p);
  const rq = sqrtModPrime3mod4(C, q);
  const combos: RabinRootRow[] = [];
  for (const u of rp.roots) {
    for (const v of rq.roots) {
      const r = crtPair(u, p, v, q);
      combos.push({ u, v, r, check: (r * r) % n });
    }
  }
  // C ≡ 0 mod p gives the single local root 0 (handled by sqrt returning [0]).
  const roots = [...new Set(combos.map((c) => c.r))].sort((a, b) => (a < b ? -1 : 1));
  return { C: modB(C, n), rootsP: rp.roots, rootsQ: rq.roots, combos, roots };
}

export function rabinCoreEncrypt(blocks: bigint[], n: bigint): bigint[] {
  return blocks.map((m) => (m * m) % n);
}

export function rabin(
  input: string,
  key: RabinKey,
  direction: Direction,
  opts: { mode: BlockInputMode },
): Outcome<bigint[][]> & { p?: bigint; q?: bigint; blocks: bigint[]; decryptions?: RabinDecryption[] } {
  const enc = encodeBlocks(input, opts.mode, 0);
  const n = key.n;
  assertBlocksBelow(enc.blocks, n, direction === 'encrypt' ? 'm' : 'C');
  const steps: TraceStep[] = [
    {
      title: 'Formulat',
      lines: ['C = m² mod n', 'D(C) = { r ∈ ℤₙ : r² ≡ C (mod n) }', 'r_p = C^((p+1)/4) mod p, r_q = C^((q+1)/4) mod q'],
      source: 'A',
    },
  ];
  const notes = [...enc.notes];
  if (direction === 'encrypt') {
    const out = rabinCoreEncrypt(enc.blocks, n);
    steps.push({
      title: 'Shifrimi',
      table: { head: ['m', 'm²', `m² mod ${n}`], rows: enc.blocks.map((m, i) => [m.toString(), (m * m).toString(), out[i].toString()]) },
    });
    return { output: out.map((c) => [c]), blocks: enc.blocks, notes, steps };
  }
  const f = rabinFactors(key);
  steps.push(...f.steps);
  const pInv = modInverseB(f.p, f.q) as bigint;
  const decryptions = enc.blocks.map((C) => rabinDecryptBlock(C, f.p, f.q));
  decryptions.slice(0, TRACE_BLOCK_LIMIT).forEach((dct) => {
    const cp = modB(dct.C, f.p);
    const cq = modB(dct.C, f.q);
    steps.push({
      title: `C = ${dct.C}: rrënjët lokale`,
      lines: [
        `${dct.C} mod ${f.p} = ${cp} → ${dct.rootsP.length ? `rrënjët ${dct.rootsP.join(' dhe ')} (${dct.rootsP[0]}² ≡ ${cp})` : 'nuk ka rrënjë katrore'}`,
        `${dct.C} mod ${f.q} = ${cq} → ${dct.rootsQ.length ? `rrënjët ${dct.rootsQ.join(' dhe ')} (${dct.rootsQ[0]}² ≡ ${cq})` : 'nuk ka rrënjë katrore'}`,
        `${f.p}⁻¹ ≡ ${pInv} (mod ${f.q})`,
      ],
    });
    if (dct.combos.length) {
      steps.push({
        title: `C = ${dct.C}: kombinimi me CRT`,
        detail: 'r = u + p·((v − u)·p⁻¹ mod q) mod n',
        table: {
          head: [`u mod ${f.p}`, `v mod ${f.q}`, `r mod ${n}`, 'Kontrolli'],
          rows: dct.combos.map((c) => [c.u.toString(), c.v.toString(), c.r.toString(), `${c.r}² mod ${n} = ${c.check}`]),
        },
        tone: 'check',
      });
    } else {
      steps.push({ title: `C = ${dct.C}: bashkësi boshe`, lines: ['C nuk është mbetje kuadratike modulo n.'], tone: 'warn' });
    }
  });
  if (decryptions.some((d) => d.roots.length > 1)) {
    notes.push('Pa informacion shtesë nuk mund të zgjidhet një kandidat i vetëm; kthehen të gjitha rrënjët.');
  }
  if (decryptions.length > TRACE_BLOCK_LIMIT) notes.push(`Gjurma shfaqet për ${TRACE_BLOCK_LIMIT} blloqet e para.`);
  return { output: decryptions.map((d) => d.roots), blocks: enc.blocks, p: f.p, q: f.q, decryptions, notes, steps };
}

/** For text experiments: candidates that are valid letter indices (0–25). */
export function letterCandidates(roots: bigint[]): string[] {
  return roots.filter((r) => r < 26n).map((r) => LATIN[Number(r)]);
}

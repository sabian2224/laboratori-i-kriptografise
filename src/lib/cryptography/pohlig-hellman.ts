/**
 * Pohlig–Hellman exponent cipher (P15–P18, E1.3).
 * In this course the name denotes the exponent cipher over a prime modulus (not the
 * discrete-logarithm algorithm of the same name).
 *   C = m^e mod p,   d = e⁻¹ mod (p − 1),   m = C^d mod p,   PMP(e, p − 1) = 1.
 */
import { gcdB, modInverseTraced } from '../mathematics/modular';
import { modPow, modPowSteps, modPowTrace } from '../mathematics/modpow';
import { isPrime } from '../mathematics/primes';
import { MathInputError, type TraceStep } from '../mathematics/trace';
import { assertBlocksBelow, decodeBlocks, encodeBlocks, TRACE_BLOCK_LIMIT, type BlockInputMode } from './blocks';
import type { IndexBase } from './alphabet';
import type { Direction, Outcome } from './types';

export interface PohligHellmanKey {
  p: bigint;
  e: bigint;
}

export function validatePohligHellman(key: PohligHellmanKey): { p: bigint; e: bigint; d: bigint; steps: TraceStep[] } {
  const { p, e } = key;
  const steps: TraceStep[] = [];
  if (p < 3n || !isPrime(p)) {
    throw new MathInputError(`p = ${p} duhet të jetë numër i thjeshtë tek.`, { field: 'p', evidence: `${p} nuk është prim tek` });
  }
  if (e < 1n || e >= p) throw new MathInputError(`Eksponenti duhet të plotësojë 1 ≤ e < p (u dha e = ${e}).`, { field: 'e' });
  const g = gcdB(e, p - 1n);
  steps.push({
    title: 'Kushtet e çelësit',
    lines: [`p = ${p} është prim`, `1 ≤ e = ${e} < p`, `PMP(e, p − 1) = PMP(${e}, ${p - 1n}) = ${g}`],
    tone: g === 1n ? 'check' : 'error',
    source: 'P15',
  });
  if (g !== 1n) {
    throw new MathInputError(`e = ${e} nuk ka invers modulo p − 1 = ${p - 1n}, prandaj d mungon.`, {
      evidence: `PMP(${e}, ${p - 1n}) = ${g}`,
      field: 'e',
    });
  }
  const inv = modInverseTraced(e, p - 1n, 'e');
  steps.push(...inv.steps.map((s) => ({ ...s, title: `d = e⁻¹ mod (p − 1): ${s.title}`, source: 'P16' })));
  return { p, e, d: inv.inverse, steps };
}

export function pohligHellmanCore(blocks: bigint[], exp: bigint, p: bigint): bigint[] {
  return blocks.map((m) => modPow(m, exp, p));
}

export function pohligHellman(
  input: string,
  key: PohligHellmanKey,
  direction: Direction,
  opts: { mode: BlockInputMode; base?: IndexBase },
): Outcome<bigint[]> & { d: bigint; text: string | null } {
  const base = opts.base ?? 0;
  const v = validatePohligHellman(key);
  const enc = encodeBlocks(input, opts.mode, base);
  assertBlocksBelow(enc.blocks, v.p, direction === 'encrypt' ? 'm' : 'C');
  const exp = direction === 'encrypt' ? v.e : v.d;
  const steps: TraceStep[] = [
    {
      title: 'Formulat',
      lines: ['C = m^e mod p', 'd = e⁻¹ mod (p − 1)', 'm = C^d mod p'],
      source: 'P15',
    },
    ...v.steps,
  ];
  if (enc.letters) {
    steps.push({
      title: 'Kodimi i blloqeve',
      lines: [`${enc.letters} → (${enc.blocks.join(', ')})`],
      source: base === 0 ? 'E1.3' : 'B',
    });
  }
  const output = pohligHellmanCore(enc.blocks, exp, v.p);
  const sym = direction === 'encrypt' ? 'e' : 'd';
  steps.push({
    title: direction === 'encrypt' ? 'Shifrimi i blloqeve' : 'Deshifrimi i blloqeve',
    table: {
      head: ['Blloku', direction === 'encrypt' ? 'm' : 'C', `${direction === 'encrypt' ? 'm' : 'C'}^${sym} mod ${v.p}`],
      rows: enc.blocks.map((b, i) => [i + 1, b.toString(), output[i].toString()]),
    },
  });
  enc.blocks.slice(0, TRACE_BLOCK_LIMIT).forEach((b, i) => {
    const t = modPowTrace(b, exp, v.p);
    const s = modPowSteps(t, `blloku ${i + 1}: ${b}^${exp} mod ${v.p}`);
    steps.push(...s.slice(1).map((st) => ({ ...st, source: 'P17' })));
  });
  const notes = [...enc.notes];
  if (enc.blocks.length > TRACE_BLOCK_LIMIT) notes.push(`Gjurma e fuqizimit shfaqet për ${TRACE_BLOCK_LIMIT} blloqet e para; rezultati është i plotë.`);
  const text = direction === 'decrypt' ? decodeBlocks(output, base) : null;
  if (direction === 'decrypt' && text === null) notes.push('Disa numra nuk kanë shkronjë në profilin e zgjedhur; rezultati mbetet listë numrash.');
  return { output, d: v.d, text, notes, steps };
}

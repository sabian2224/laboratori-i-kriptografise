/**
 * Arithmetic ("textbook") RSA and signatures — supplementary procedure [A/T] for
 * E1.5, E2.5, E3.4, E4.4. No message encoding/padding is applied: this is an exercise
 * in modular arithmetic, not a secure scheme.
 *   n = p·q, φ(n) = (p − 1)(q − 1), PMP(e, φ) = 1, d = e⁻¹ mod φ
 *   C = m^e mod n, m = C^d mod n, s = m^d mod n, verify s^e mod n = m
 */
import { gcdB, modInverseTraced } from '../mathematics/modular';
import { modPow, modPowSteps, modPowTrace } from '../mathematics/modpow';
import { fermatFactor, fermatSteps } from '../mathematics/number-theory';
import { isPrime } from '../mathematics/primes';
import { MathInputError, type TraceStep } from '../mathematics/trace';
import { assertBlocksBelow, decodeBlocks, encodeBlocks, TRACE_BLOCK_LIMIT, type BlockInputMode } from './blocks';
import type { Outcome } from './types';

export type RsaOperation = 'encrypt' | 'decrypt' | 'sign' | 'verify';

export interface RsaParams {
  n: bigint;
  e: bigint;
  /** Optional factors; when absent and needed, n is factored with Fermat's method. */
  p?: bigint;
  q?: bigint;
}

export interface RsaKey {
  n: bigint;
  e: bigint;
  p: bigint;
  q: bigint;
  phi: bigint;
  d: bigint;
  steps: TraceStep[];
}

export function rsaKey(params: RsaParams): RsaKey {
  const steps: TraceStep[] = [];
  let { p, q } = params;
  const { n, e } = params;
  if (n < 6n) throw new MathInputError('n duhet të jetë prodhim i dy numrave të thjeshtë (n ≥ 6).', { field: 'n' });
  if (p === undefined || q === undefined) {
    const f = fermatFactor(n);
    steps.push(...fermatSteps(f, n).map((s) => ({ ...s, source: 'E3.4' })));
    p = f.p;
    q = f.q;
  } else {
    steps.push({ title: 'Faktorët e dhënë', lines: [`p = ${p}, q = ${q}`, `p·q = ${p * q}`], tone: p * q === n ? 'check' : 'error' });
  }
  if (p * q !== n) throw new MathInputError('Faktorët nuk japin n.', { evidence: `${p}·${q} = ${p * q} ≠ ${n}` });
  if (p === q) throw new MathInputError('p dhe q duhet të jenë të ndryshëm.', { evidence: `p = q = ${p}` });
  if (!isPrime(p) || !isPrime(q)) {
    const bad = !isPrime(p) ? p : q;
    throw new MathInputError(`${bad} nuk është numër i thjeshtë; n nuk është prodhim i dy primeve.`, { evidence: `${n} = ${p}·${q}` });
  }
  const phi = (p - 1n) * (q - 1n);
  steps.push({
    title: 'Funksioni i Euler-it',
    lines: [`φ(n) = (p − 1)(q − 1) = ${p - 1n}·${q - 1n} = ${phi}`],
  });
  if (e <= 1n || e >= phi) throw new MathInputError(`Duhet 1 < e < φ(n) = ${phi} (u dha e = ${e}).`, { field: 'e' });
  const g = gcdB(e, phi);
  if (g !== 1n) {
    throw new MathInputError(`e = ${e} nuk ka invers modulo φ(n) = ${phi}.`, { evidence: `PMP(${e}, ${phi}) = ${g}`, field: 'e' });
  }
  const inv = modInverseTraced(e, phi, 'e');
  steps.push(...inv.steps.map((s) => ({ ...s, title: `d = e⁻¹ mod φ(n): ${s.title}` })));
  return { n, e, p, q, phi, d: inv.inverse, steps };
}

export function rsaCore(blocks: bigint[], exp: bigint, n: bigint): bigint[] {
  return blocks.map((m) => modPow(m, exp, n));
}

export interface RsaOutcome extends Outcome<bigint[]> {
  key: RsaKey | null;
  text: string | null;
  /** For verify: one decision per block. */
  verified?: boolean[];
}

/**
 * encrypt: C = m^e; decrypt: m = C^d; sign: s = m^d; verify: s^e mod n compared with m.
 * For verify, `input` holds signatures and `expected` the messages.
 */
export function rsa(
  input: string,
  params: RsaParams,
  op: RsaOperation,
  opts: { mode: BlockInputMode; expected?: string },
): RsaOutcome {
  const steps: TraceStep[] = [
    {
      title: 'Formulat',
      lines: [
        'n = p·q, φ(n) = (p − 1)(q − 1), d = e⁻¹ mod φ(n)',
        'Shifrim: C = m^e mod n · Deshifrim: m = C^d mod n',
        'Nënshkrim: s = m^d mod n · Verifikim: s^e mod n = m',
      ],
      source: 'A',
    },
  ];
  const needsPrivate = op === 'decrypt' || op === 'sign';
  let key: RsaKey | null = null;
  let exp: bigint;
  if (needsPrivate) {
    key = rsaKey(params);
    steps.push(...key.steps);
    exp = key.d;
  } else {
    if (params.e <= 1n) throw new MathInputError('Eksponenti publik duhet të jetë e > 1.', { field: 'e' });
    exp = params.e;
    steps.push({ title: 'Çelësi publik', lines: [`(n, e) = (${params.n}, ${params.e})`] });
  }
  const n = params.n;
  const enc = encodeBlocks(input, opts.mode, 0);
  assertBlocksBelow(enc.blocks, n, op === 'verify' ? 's' : op === 'decrypt' ? 'C' : 'm');
  const output = rsaCore(enc.blocks, exp, n);
  const sym = needsPrivate ? 'd' : 'e';
  const label: Record<RsaOperation, string> = {
    encrypt: 'Shifrimi',
    decrypt: 'Deshifrimi',
    sign: 'Nënshkrimi',
    verify: 'Verifikimi',
  };
  steps.push({
    title: label[op],
    table: {
      head: ['Blloku', 'Hyrja', `hyrja^${sym} mod ${n}`],
      rows: enc.blocks.map((b, i) => [i + 1, b.toString(), output[i].toString()]),
    },
  });
  enc.blocks.slice(0, TRACE_BLOCK_LIMIT).forEach((b, i) => {
    steps.push(...modPowSteps(modPowTrace(b, exp, n), `blloku ${i + 1}: ${b}^${exp} mod ${n}`).slice(1));
  });
  const notes = [...enc.notes];
  if (enc.blocks.length > TRACE_BLOCK_LIMIT) notes.push(`Gjurma e fuqizimit shfaqet për ${TRACE_BLOCK_LIMIT} blloqet e para.`);
  notes.push('RSA aritmetik pa kodim të mesazhit: i përshtatshëm vetëm për ushtrime, jo për të dhëna reale.');
  let verified: boolean[] | undefined;
  if (op === 'verify') {
    const expected = encodeBlocks(opts.expected ?? '', 'numbers').blocks;
    if (expected.length !== output.length) {
      throw new MathInputError('Numri i mesazheve duhet të jetë i barabartë me numrin e nënshkrimeve.', {
        evidence: `${expected.length} ≠ ${output.length}`,
      });
    }
    verified = output.map((v, i) => v === expected[i]);
    steps.push({
      title: 'Vendimi',
      lines: output.map((v, i) => `s^e mod n = ${v} ${v === expected[i] ? '=' : '≠'} ${expected[i]} → ${v === expected[i] ? 'i vlefshëm' : 'i pavlefshëm'}`),
      tone: verified.every(Boolean) ? 'check' : 'error',
    });
  }
  const text = op === 'decrypt' ? decodeBlocks(output, 0) : null;
  if (op === 'decrypt' && text === null) notes.push('Blloku RSA është numër; fleta nuk cakton kthim të tij në tekst alfabetik.');
  return { output, key, text, notes, steps, verified };
}

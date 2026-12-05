/**
 * ElGamal — supplementary procedure [A/T] for E4.5 (transcription read with reserve:
 * q = 71, a = 45, g = 7, P = 12, k = 3).
 *   y = g^a mod q;  C₁ = g^k, S = y^k, C₂ = P·S mod q
 *   S′ = C₁^a mod q, P = C₂·(S′)⁻¹ mod q
 */
import { modB, modInverseTraced } from '../mathematics/modular';
import { modPow, modPowSteps, modPowTrace } from '../mathematics/modpow';
import { distinctPrimeFactors, isPrime } from '../mathematics/primes';
import { secureRandomBigInt } from '../mathematics/random';
import { MathInputError, type TraceStep } from '../mathematics/trace';

export interface ElGamalParams {
  q: bigint;
  g: bigint;
  a: bigint;
}

export function generatorCheck(g: bigint, q: bigint): { ok: boolean; rows: { r: bigint; value: bigint }[] } {
  const factors = distinctPrimeFactors(q - 1n);
  const rows = factors.map((r) => ({ r, value: modPow(g, (q - 1n) / r, q) }));
  return { ok: rows.every((row) => row.value !== 1n), rows };
}

export function validateElGamal(params: ElGamalParams): { y: bigint; steps: TraceStep[] } {
  const { q, g, a } = params;
  if (q < 5n || !isPrime(q)) throw new MathInputError(`q = ${q} duhet të jetë numër i thjeshtë.`, { field: 'q' });
  if (q > 10n ** 14n) throw new MathInputError('Për kontrollin e gjeneruesit në shfletues kërkohet q ≤ 10¹⁴.', { field: 'q' });
  if (g < 2n || g >= q) throw new MathInputError(`Duhet 2 ≤ g < q.`, { field: 'g' });
  if (a < 1n || a > q - 2n) throw new MathInputError(`Eksponenti privat duhet të plotësojë 1 ≤ a ≤ q − 2 = ${q - 2n}.`, { field: 'a' });
  const gc = generatorCheck(g, q);
  const steps: TraceStep[] = [
    {
      title: 'Kontrolli i gjeneruesit',
      detail: `g është gjenerues kur g^((q−1)/r) ≠ 1 për çdo faktor prim r të q − 1 = ${q - 1n}.`,
      table: { head: ['r', `g^((q−1)/r) mod ${q}`, 'Vendimi'], rows: gc.rows.map((row) => [row.r.toString(), row.value.toString(), row.value === 1n ? '= 1 ✗' : '≠ 1 ✓']) },
      tone: gc.ok ? 'check' : 'error',
    },
  ];
  if (!gc.ok) {
    const bad = gc.rows.find((r) => r.value === 1n);
    throw new MathInputError(`g = ${g} nuk është gjenerues i grupit shumëzues modulo ${q}.`, {
      evidence: `${g}^(${q - 1n}/${bad?.r}) ≡ 1 (mod ${q})`,
      field: 'g',
    });
  }
  const y = modPow(g, a, q);
  steps.push(...modPowSteps(modPowTrace(g, a, q), `y = g^a = ${g}^${a} mod ${q}`).slice(1));
  steps.push({ title: 'Çelësi publik', lines: [`(q, g, y) = (${q}, ${g}, ${y})`], tone: 'check' });
  return { y, steps };
}

export interface ElGamalCipher {
  c1: bigint;
  c2: bigint;
}

export function elgamalEncryptCore(P: bigint, q: bigint, g: bigint, y: bigint, k: bigint): ElGamalCipher {
  return { c1: modPow(g, k, q), c2: (P * modPow(y, k, q)) % q };
}

export function elgamalDecryptCore(c: ElGamalCipher, q: bigint, a: bigint): bigint {
  const S = modPow(c.c1, a, q);
  const inv = modPow(S, q - 2n, q); // Fermat inverse in Z_q*, q prime
  return (c.c2 * inv) % q;
}

export function randomEphemeral(q: bigint): bigint {
  return secureRandomBigInt(1n, q - 2n);
}

export function elgamalEncrypt(
  messages: bigint[],
  params: ElGamalParams,
  ks: bigint[],
): { ciphers: ElGamalCipher[]; y: bigint; steps: TraceStep[]; notes: string[] } {
  const { y, steps } = validateElGamal(params);
  const { q, g } = params;
  if (ks.length !== messages.length) throw new MathInputError('Duhet një k kalimtar për çdo mesazh.');
  const notes: string[] = [];
  if (new Set(ks.map(String)).size < ks.length) notes.push('Kujdes: i njëjti k u përdor për më shumë se një mesazh. Kjo zbulon raportin e mesazheve.');
  const ciphers = messages.map((P, i) => {
    const k = ks[i];
    if (P < 1n || P >= q) throw new MathInputError(`Mesazhi ${P} duhet të plotësojë 1 ≤ P < q.`, { evidence: `P = ${P}`, field: 'text' });
    if (k < 1n || k > q - 2n) throw new MathInputError(`k duhet të plotësojë 1 ≤ k ≤ q − 2.`, { field: 'k' });
    const c = elgamalEncryptCore(P, q, g, y, k);
    const S = modPow(y, k, q);
    steps.push({
      title: `Shifrimi i P = ${P} me k = ${k}`,
      table: {
        head: ['Veprimi', 'Llogaritja'],
        rows: [
          ['Komponenti i parë', `C₁ = ${g}^${k} mod ${q} = ${c.c1}`],
          ['Sekreti kalimtar', `S = ${y}^${k} mod ${q} = ${S}`],
          ['Komponenti i dytë', `C₂ = ${P}·${S} mod ${q} = ${c.c2}`],
        ],
      },
      tone: 'check',
    });
    return c;
  });
  return { ciphers, y, steps, notes };
}

export function elgamalDecrypt(
  ciphers: ElGamalCipher[],
  params: ElGamalParams,
): { messages: bigint[]; y: bigint; steps: TraceStep[] } {
  const { y, steps } = validateElGamal(params);
  const { q, a } = params;
  const messages = ciphers.map((c) => {
    if (c.c1 < 1n || c.c1 >= q || c.c2 < 1n || c.c2 >= q) {
      throw new MathInputError('Komponentët duhet të plotësojnë 1 ≤ C₁, C₂ < q.', { evidence: `(C₁, C₂) = (${c.c1}, ${c.c2})` });
    }
    const S = modPow(c.c1, a, q);
    const inv = modInverseTraced(S, q, 'S′');
    const P = modB(c.c2 * inv.inverse, q);
    steps.push({
      title: `Deshifrimi i (${c.c1}, ${c.c2})`,
      table: {
        head: ['Veprimi', 'Llogaritja'],
        rows: [
          ['Sekreti i përbashkët', `S′ = ${c.c1}^${a} mod ${q} = ${S}`],
          ['Inversi', `(S′)⁻¹ ≡ ${inv.inverse} (mod ${q})`],
          ['Mesazhi', `P = ${c.c2}·${inv.inverse} mod ${q} = ${P}`],
        ],
      },
      tone: 'check',
    });
    return P;
  });
  return { messages, y, steps };
}

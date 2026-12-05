/**
 * Educational cryptanalysis on locally generated examples.
 * Course-derived: affine key from known pairs (P11–P14), Vigenère periodicity (P24, KB p.29).
 * Supplementary [A]: brute force with χ² scoring, IC period estimate, Hill known plaintext,
 * Vernam key reuse (KB p.16: C₁ ⊕ C₂ = M₁ ⊕ M₂).
 */
import { LATIN, letterIndex, normalizeLatin } from './alphabet';
import { affineCore, allAffineKeys } from './affine';
import { caesarCore } from './caesar';
import { vigenereCore } from './vigenere';
import { modInverse } from '../mathematics/modular';
import { xorBits } from '../mathematics/bits';
import { chiSquared, entropyFromCounts, frequencyTable, indexOfCoincidence } from '../statistics/frequency';
import { referenceFrequencies } from '../research/corpus';

export interface Scored {
  label: string;
  text: string;
  chi2: number;
}

function score(text: string): number {
  return chiSquared(frequencyTable(text, [...LATIN]).counts, referenceFrequencies());
}

export function letterStats(text: string) {
  const letters = normalizeLatin(text).letters;
  const t = frequencyTable(letters, [...LATIN]);
  return { letters, table: t, ic: indexOfCoincidence(t.counts), entropy: entropyFromCounts(t.counts) };
}

export function caesarBruteForce(cipher: string): Scored[] {
  const letters = normalizeLatin(cipher).letters;
  const xs = [...letters].map((c) => letterIndex(c));
  return Array.from({ length: 26 }, (_, k) => {
    const text = caesarCore(xs, k, 'decrypt')
      .map((i) => LATIN[i])
      .join('');
    return { label: `k = ${k}`, text, chi2: score(text) };
  });
}

export function affineBruteForce(cipher: string): Scored[] {
  const letters = normalizeLatin(cipher).letters;
  const xs = [...letters].map((c) => letterIndex(c));
  return allAffineKeys().map(({ a, b }) => {
    const text = affineCore(xs, { a, b, aInv: modInverse(a, 26) as number }, 'decrypt')
      .map((i) => LATIN[i])
      .join('');
    return { label: `(a, b) = (${a}, ${b})`, text, chi2: score(text) };
  });
}

export interface PeriodRow {
  L: number;
  avgIc: number;
}

/** Average IC of the L columns for L = 1…maxL. Values near the language IC suggest the period. */
export function vigenerePeriods(cipher: string, maxL = 12): PeriodRow[] {
  const letters = normalizeLatin(cipher).letters;
  const rows: PeriodRow[] = [];
  for (let L = 1; L <= Math.min(maxL, Math.max(1, Math.floor(letters.length / 2))); L++) {
    let sum = 0;
    let used = 0;
    for (let c = 0; c < L; c++) {
      let col = '';
      for (let i = c; i < letters.length; i += L) col += letters[i];
      const ic = indexOfCoincidence(frequencyTable(col, [...LATIN]).counts);
      if (!Number.isNaN(ic)) {
        sum += ic;
        used++;
      }
    }
    rows.push({ L, avgIc: used ? sum / used : NaN });
  }
  return rows;
}

/** With the period L fixed, each column is a Caesar cipher: pick the shift with the lowest χ². */
export function vigenereKeyGuess(cipher: string, L: number): { key: string; plaintext: string } {
  const letters = normalizeLatin(cipher).letters;
  let key = '';
  for (let c = 0; c < L; c++) {
    let col = '';
    for (let i = c; i < letters.length; i += L) col += letters[i];
    const best = caesarBruteForce(col).sort((a, b) => a.chi2 - b.chi2)[0];
    key += LATIN[Number(best.label.replace(/\D/g, ''))];
  }
  const ks = [...key].map((c) => letterIndex(c));
  const plaintext = vigenereCore(
    [...letters].map((c) => letterIndex(c)),
    ks,
    'decrypt',
  )
    .map((i) => LATIN[i])
    .join('');
  return { key, plaintext };
}

/** Index of coincidence of the corpus, the "language" reference for this laboratory. */
export function corpusIc(): number {
  const f = referenceFrequencies();
  return f.reduce((s, p) => s + p * p, 0);
}

/**
 * Deliberate key reuse (vulnerability demonstration): two messages, one key.
 * An attacker who sees only C₁ and C₂ obtains M₁ ⊕ M₂; if M₁ is known, k and M₂ follow.
 */
export function vernamKeyReuseDemo(m1Bits: string, m2Bits: string, keyBits: string) {
  const c1 = xorBits(m1Bits, keyBits);
  const c2 = xorBits(m2Bits, keyBits);
  const c1c2 = xorBits(c1, c2);
  const m1m2 = xorBits(m1Bits, m2Bits);
  const recoveredKey = xorBits(c1, m1Bits);
  const recoveredM2 = xorBits(c2, recoveredKey);
  return { c1, c2, c1c2, m1m2, equal: c1c2 === m1m2, recoveredKey, recoveredM2 };
}

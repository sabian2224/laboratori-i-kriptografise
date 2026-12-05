/**
 * Number blocks for the exponent / public-key schemes.
 * Course profile (E1.3): one letter per block, a–z ↔ 0–25.
 * Recovered practice (B, 13 Nov.) also used A = 1; that profile is selectable and labelled.
 * KB p.17: return text only when every number has a symbol; never reduce mod 26 to force a letter.
 */
import { LATIN, normalizeLatin, parseNumberList, type IndexBase } from './alphabet';
import { MathInputError } from '../mathematics/trace';

export type BlockInputMode = 'text' | 'numbers';

export interface BlockEncoding {
  blocks: bigint[];
  letters: string;
  notes: string[];
}

export function encodeBlocks(input: string, mode: BlockInputMode, base: IndexBase = 0): BlockEncoding {
  if (mode === 'numbers') {
    const blocks = parseNumberList(input);
    if (blocks.length === 0) throw new MathInputError('Shkruaj të paktën një numër (p.sh. 5, 96, 70).', { field: 'text' });
    return { blocks, letters: '', notes: [] };
  }
  const norm = normalizeLatin(input);
  if (norm.letters.length === 0) throw new MathInputError('Mesazhi nuk ka shkronja A–Z.', { field: 'text' });
  const blocks = [...norm.letters].map((c) => BigInt(LATIN.indexOf(c) + base));
  return {
    blocks,
    letters: norm.letters,
    notes: [...norm.notes, `Çdo shkronjë është një bllok: ${base === 0 ? 'A = 0, …, Z = 25' : 'A = 1, …, Z = 26 (profili i praktikës B)'}.`],
  };
}

/** Text when every block maps to A–Z under the profile; otherwise null. */
export function decodeBlocks(blocks: bigint[], base: IndexBase = 0): string | null {
  let s = '';
  for (const b of blocks) {
    const i = Number(b) - base;
    if (b > 1000n || i < 0 || i > 25) return null;
    s += LATIN[i];
  }
  return s;
}

export function assertBlocksBelow(blocks: bigint[], limit: bigint, name: string, min = 0n): void {
  blocks.forEach((b, i) => {
    if (b < min || b >= limit) {
      throw new MathInputError(`Blloku ${i + 1} = ${b} është jashtë domenit ${min} ≤ ${name} < ${limit}.`, {
        evidence: `${b} ∉ [${min}, ${limit - 1n}]`,
        field: 'text',
      });
    }
  });
}

/** Maximum number of blocks traced in full in the UI (the result itself is always complete). */
export const TRACE_BLOCK_LIMIT = 12;

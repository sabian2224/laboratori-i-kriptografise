/** Binary helpers for Vernam / XOR (P24) and the 5-bit symbol blocks of the exams. */
import { MathInputError } from './trace';

export function assertBits(s: string, field = 'bitët'): void {
  if (!/^[01]*$/.test(s)) {
    const bad = s.match(/[^01]/)?.[0];
    throw new MathInputError(`${field} duhet të përmbajnë vetëm 0 dhe 1.`, {
      evidence: `Simbol i palejuar: "${bad}"`,
      field,
    });
  }
}

/** Removes spaces/grouping from a bit string. */
export function cleanBits(s: string): string {
  return s.replace(/[\s_.-]/g, '');
}

export function xorBits(a: string, b: string): string {
  if (a.length !== b.length) {
    throw new MathInputError('Vargjet e bitëve duhet të kenë të njëjtën gjatësi.', {
      evidence: `gjatësia ${a.length} ≠ ${b.length}`,
    });
  }
  let out = '';
  for (let i = 0; i < a.length; i++) out += a[i] === b[i] ? '0' : '1';
  return out;
}

/** Fixed-width binary, high bit first (keeps leading zeros). */
export function toBits(n: number, width: number): string {
  if (n < 0 || n >= 2 ** width) throw new MathInputError(`${n} nuk futet në ${width} bitë.`);
  return n.toString(2).padStart(width, '0');
}

export function fromBits(bits: string): number {
  return bits.length === 0 ? 0 : parseInt(bits, 2);
}

/** Field parsers: every invalid field becomes a MathInputError naming the field. */
import { MathInputError } from '../mathematics/trace';
import type { Matrix2 } from '../mathematics/matrix';

export function parseInt10(value: string | undefined, label: string): number {
  const v = (value ?? '').trim().replace('−', '-');
  if (!/^-?\d+$/.test(v)) throw new MathInputError(`${label} duhet të jetë numër i plotë.`, { field: label });
  const n = Number(v);
  if (!Number.isSafeInteger(n)) throw new MathInputError(`${label} është shumë i madh.`, { field: label });
  return n;
}

export function parseBig(value: string | undefined, label: string): bigint {
  const v = (value ?? '').trim().replace('−', '-').replace(/[\s_]/g, '');
  if (!/^-?\d+$/.test(v)) throw new MathInputError(`${label} duhet të jetë numër i plotë.`, { field: label });
  if (v.replace('-', '').length > 60) throw new MathInputError(`${label} ka më shumë se 60 shifra; laboratori punon me parametra mësimorë.`, { field: label });
  return BigInt(v);
}

export function parseOptionalBig(value: string | undefined, label: string): bigint | undefined {
  return (value ?? '').trim() === '' ? undefined : parseBig(value, label);
}

export function parseBigList(value: string | undefined, label: string): bigint[] {
  const tokens = (value ?? '').replace(/−/g, '-').match(/-?\d+/g) ?? [];
  if (tokens.length === 0) throw new MathInputError(`${label}: shkruaj të paktën një numër.`, { field: label });
  return tokens.map((t) => BigInt(t));
}

export function parseMatrix(value: string | undefined): Matrix2 {
  const tokens = (value ?? '').replace(/−/g, '-').match(/-?\d+/g) ?? [];
  if (tokens.length !== 4) throw new MathInputError('Matrica duhet të ketë saktësisht katër numra të plotë.', { field: 'matrix' });
  const [a, b, c, d] = tokens.map(Number);
  return [
    [a, b],
    [c, d],
  ];
}

/** Pairs such as "(2,5), (3,4)" or "2:5 3:4". */
export function parsePairs(value: string | undefined, label: string): { x: bigint; y: bigint }[] {
  const tokens = (value ?? '').replace(/−/g, '-').match(/-?\d+/g) ?? [];
  if (tokens.length === 0 || tokens.length % 2 === 1) {
    throw new MathInputError(`${label}: shkruaj çifte (x, y), p.sh. (2, 5), (3, 4).`, { field: label });
  }
  const out: { x: bigint; y: bigint }[] = [];
  for (let i = 0; i < tokens.length; i += 2) out.push({ x: BigInt(tokens[i]), y: BigInt(tokens[i + 1]) });
  return out;
}

export const joinNums = (xs: (bigint | number)[]) => xs.map(String).join(', ');
export const setString = (xs: (bigint | number)[]) => `{${joinNums(xs)}}`;

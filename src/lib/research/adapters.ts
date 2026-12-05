/**
 * Experiment adapters. Every algorithm receives the same normalised A–Z workload and
 * applies its own preparation (padding, pairs, bits, blocks). Only the core operations
 * are timed: no traces, no rendering, no normalisation inside the measured region.
 */
import { LATIN, KNAPSACK_ALPHABET, letterIndex } from '../cryptography/alphabet';
import { caesarCore } from '../cryptography/caesar';
import { affineCore, validateAffineKey } from '../cryptography/affine';
import { vigenereCore, validateVigenereKey } from '../cryptography/vigenere';
import { hillCore, validateHillKey, prepareHill } from '../cryptography/hill';
import { buildSquare, playfairCore, preparePairs } from '../cryptography/playfair';
import { xorCore } from '../cryptography/vernam';
import { pohligHellmanCore, validatePohligHellman } from '../cryptography/pohlig-hellman';
import { rsaCore, rsaKey } from '../cryptography/rsa';
import { rabinCoreEncrypt, rabinDecryptBlock } from '../cryptography/rabin';
import { generateKnapsackKey, knapsackDecryptCore, knapsackEncryptCore, knapsackPrivate } from '../cryptography/knapsack';
import { evalPolyMod, lagrangeAtZero } from '../mathematics/number-theory';
import { elgamalDecryptCore, elgamalEncryptCore, generatorCheck, validateElGamal } from '../cryptography/elgamal';
import type { AlgorithmId } from '../cryptography/registry';
import { gcd, gcdB, mod } from '../mathematics/modular';
import { randomPrimeBetween, randomUnit, secureRandomBigInt, secureRandomInt } from '../mathematics/random';
import { isPrime } from '../mathematics/primes';
import { parseMatrix } from '../workspaces/parse';
import type { SerializedKey } from './types';

export interface Prepared<P> {
  data: P;
  units: number;
  padding: number;
  notes: string[];
  keyMaterial?: string;
}

export interface Serialized {
  symbols: number;
  symbolLabel: string;
  text: string;
  /** Letters A–Z when the ciphertext is alphabetic (for letter frequencies). */
  letters?: string;
  /** Values for numeric outputs. */
  values?: string[];
  /** Raw bits (Vernam). */
  bits?: string;
}

export interface Verification {
  ok: boolean;
  detail: string;
  uniqueRecovery?: number;
}

export interface Instance<P = unknown, C = unknown, D = unknown> {
  prepare(letters: string): Prepared<P>;
  encrypt(p: P): C;
  decrypt(c: C): D;
  verify(p: Prepared<P>, d: D): Verification;
  serialize(c: C): Serialized;
}

export interface Adapter {
  id: AlgorithmId;
  unitLabel: string;
  representation: string;
  generateKey(): SerializedKey;
  describeKey(k: SerializedKey): string;
  instantiate(k: SerializedKey): Instance;
}

const idx = (s: string) => Int8Array.from([...s].map((c) => letterIndex(c)));
const letters = (xs: ArrayLike<number>) => Array.from(xs, (i) => LATIN[i]).join('');
const eqArr = (a: ArrayLike<number | bigint>, b: ArrayLike<number | bigint>) => a.length === b.length && Array.from(a).every((v, i) => v === b[i]);
const big = (s: string | undefined, name: string) => {
  if (!s || !/^-?\d+$/.test(s.trim())) throw new Error(`Çelësi: ${name} mungon ose nuk është numër.`);
  return BigInt(s.trim());
};

function letterCipher(
  enc: (xs: Int8Array) => number[],
  dec: (ys: number[]) => number[],
): Instance<Int8Array, number[], number[]> {
  return {
    prepare: (l) => ({ data: idx(l), units: l.length, padding: 0, notes: [] }),
    encrypt: enc,
    decrypt: dec,
    verify: (p, d) => ({ ok: eqArr(p.data, d), detail: eqArr(p.data, d) ? 'Rikthen saktë hyrjen.' : 'Deshifrimi ndryshon nga hyrja.' }),
    serialize: (c) => ({ symbols: c.length, symbolLabel: 'shkronja', text: letters(c), letters: letters(c) }),
  };
}

const blocksFromLetters = (l: string, base = 0) => [...l].map((c) => BigInt(letterIndex(c) + base));

export const ADAPTERS: Record<AlgorithmId, Adapter> = {
  cezar: {
    id: 'cezar',
    unitLabel: 'shkronja',
    representation: 'A–Z ↔ 0–25, një shkronjë për njësi.',
    generateKey: () => ({ k: String(secureRandomInt(1, 25)) }),
    describeKey: (k) => `k = ${k.k}`,
    instantiate: (k) => {
      const s = mod(Number(k.k), 26);
      return letterCipher(
        (xs) => caesarCore(xs, s, 'encrypt'),
        (ys) => caesarCore(ys, s, 'decrypt'),
      );
    },
  },
  afine: {
    id: 'afine',
    unitLabel: 'shkronja',
    representation: 'A–Z ↔ 0–25, një shkronjë për njësi.',
    generateKey: () => ({ a: String(randomUnit(26)), b: String(secureRandomInt(0, 25)) }),
    describeKey: (k) => `(a, b) = (${k.a}, ${k.b})`,
    instantiate: (k) => {
      const key = validateAffineKey({ a: Number(k.a), b: Number(k.b) });
      return letterCipher(
        (xs) => affineCore(xs, key, 'encrypt'),
        (ys) => affineCore(ys, key, 'decrypt'),
      );
    },
  },
  vigenere: {
    id: 'vigenere',
    unitLabel: 'shkronja',
    representation: 'A–Z ↔ 0–25; çelësi përsëritet sipas indeksit të shkronjës.',
    generateKey: () => {
      let s = '';
      const L = secureRandomInt(5, 8);
      for (let i = 0; i < L; i++) s += LATIN[secureRandomInt(0, 25)];
      return { keyword: s };
    },
    describeKey: (k) => `K = ${k.keyword} (L = ${k.keyword.length})`,
    instantiate: (k) => {
      const ks = validateVigenereKey({ keyword: k.keyword });
      return letterCipher(
        (xs) => vigenereCore(xs, ks, 'encrypt'),
        (ys) => vigenereCore(ys, ks, 'decrypt'),
      );
    },
  },
  hill: {
    id: 'hill',
    unitLabel: 'çifte',
    representation: 'Çifte shkronjash si vektorë kolonë; X shtohet kur gjatësia është tek.',
    generateKey: () => {
      for (;;) {
        const m = Array.from({ length: 4 }, () => secureRandomInt(0, 25));
        if (gcd(mod(m[0] * m[3] - m[1] * m[2], 26), 26) === 1) return { matrix: m.join(' ') };
      }
    },
    describeKey: (k) => {
      const m = k.matrix.split(/\s+/);
      return `A = [[${m[0]}, ${m[1]}], [${m[2]}, ${m[3]}]]`;
    },
    instantiate: (k) => {
      const { A, Ainv } = validateHillKey({ matrix: parseMatrix(k.matrix) });
      return {
        prepare: (l) => {
          const p = prepareHill(l);
          return {
            data: idx(p.prepared),
            units: p.prepared.length / 2,
            padding: p.padded,
            notes: p.padded ? ['U shtua X për gjatësi çift; deshifrimi rikthen tekstin e përgatitur.'] : [],
          };
        },
        encrypt: (xs: Int8Array) => hillCore(xs, A),
        decrypt: (ys: number[]) => hillCore(ys, Ainv),
        verify: (p, d) => {
          const ok = eqArr(p.data as Int8Array, d as number[]);
          return { ok, detail: ok ? (p.padding ? 'Rikthen tekstin e përgatitur (me X të shtuar).' : 'Rikthen saktë hyrjen.') : 'Deshifrimi ndryshon nga hyrja.' };
        },
        serialize: (c: number[]) => ({ symbols: c.length, symbolLabel: 'shkronja', text: letters(c), letters: letters(c) }),
      } as Instance;
    },
  },
  playfair: {
    id: 'playfair',
    unitLabel: 'çifte',
    representation: 'J → I; çifte me X midis shkronjave të njëjta dhe në fund (Q për XX).',
    generateKey: () => {
      let s = '';
      for (let i = 0; i < 8; i++) s += LATIN[secureRandomInt(0, 25)];
      return { keyword: s };
    },
    describeKey: (k) => `Fjala-çelës ${k.keyword}`,
    instantiate: (k) => {
      const sq = buildSquare(k.keyword);
      return {
        prepare: (l) => {
          const hadJ = (l.match(/J/g) ?? []).length;
          const pp = preparePairs(l.replace(/J/g, 'I'));
          const prepared = pp.pairs.join('');
          const notes: string[] = [];
          if (hadJ) notes.push(`${hadJ} J u zëvendësuan me I.`);
          if (pp.insertions.length) notes.push(`${pp.insertions.length} mbushës (X/Q) u shtuan në përgatitje.`);
          return { data: prepared, units: prepared.length / 2, padding: pp.insertions.length, notes };
        },
        encrypt: (p: string) => playfairCore(p, sq, 'encrypt'),
        decrypt: (c: string) => playfairCore(c, sq, 'decrypt'),
        verify: (p, d) => {
          const ok = p.data === d;
          return { ok, detail: ok ? (p.padding ? 'Rikthen tekstin e përgatitur (J → I dhe mbushësit mbeten).' : 'Rikthen saktë hyrjen.') : 'Deshifrimi ndryshon nga teksti i përgatitur.' };
        },
        serialize: (c: string) => ({ symbols: c.length, symbolLabel: 'shkronja', text: c, letters: c }),
      } as Instance;
    },
  },
  vernam: {
    id: 'vernam',
    unitLabel: 'bitë',
    representation: '5 bitë për shkronjë (A = 00000); për çdo mesazh gjenerohet një çelës i ri i rastësishëm me të njëjtën gjatësi.',
    generateKey: () => ({ policy: 'otp-fresh-per-message' }),
    describeKey: () => 'Çelës i ri uniform për çdo mesazh (crypto.getRandomValues), pa ripërdorim',
    instantiate: () => {
      return {
        prepare: (l) => {
          const bits = new Uint8Array(l.length * 5);
          [...l].forEach((ch, i) => {
            const v = letterIndex(ch);
            for (let b = 0; b < 5; b++) bits[i * 5 + b] = (v >> (4 - b)) & 1;
          });
          const key = new Uint8Array(bits.length);
          globalThis.crypto.getRandomValues(key);
          for (let i = 0; i < key.length; i++) key[i] &= 1;
          return { data: { bits, key }, units: bits.length, padding: 0, notes: [], keyMaterial: Array.from(key).join('') };
        },
        encrypt: (p: { bits: Uint8Array; key: Uint8Array }) => ({ c: xorCore(p.bits, p.key), key: p.key }),
        decrypt: (c: { c: Uint8Array; key: Uint8Array }) => xorCore(c.c, c.key),
        verify: (p, d) => {
          const ok = eqArr((p.data as { bits: Uint8Array }).bits, d as Uint8Array);
          return { ok, detail: ok ? 'Rikthen saktë bitët e mesazhit.' : 'Bitët ndryshojnë.' };
        },
        serialize: (c: { c: Uint8Array }) => {
          const bits = Array.from(c.c).join('');
          const values: string[] = [];
          for (let i = 0; i + 5 <= c.c.length; i += 5) values.push(String(parseInt(bits.slice(i, i + 5), 2)));
          return { symbols: c.c.length, symbolLabel: 'bitë', text: bits, values, bits };
        },
      } as Instance;
    },
  },
  'pohlig-hellman': {
    id: 'pohlig-hellman',
    unitLabel: 'blloqe',
    representation: 'Një shkronjë për bllok, A = 0 (profili i E1.3).',
    generateKey: () => {
      const p = randomPrimeBetween(101n, 997n);
      let e = 0n;
      do e = secureRandomBigInt(3n, p - 2n);
      while (gcdB(e, p - 1n) !== 1n);
      return { p: String(p), e: String(e) };
    },
    describeKey: (k) => `p = ${k.p}, e = ${k.e}`,
    instantiate: (k) => {
      const v = validatePohligHellman({ p: big(k.p, 'p'), e: big(k.e, 'e') });
      return numericInstance(
        (b) => pohligHellmanCore(b, v.e, v.p),
        (c) => pohligHellmanCore(c, v.d, v.p),
      );
    },
  },
  rsa: {
    id: 'rsa',
    unitLabel: 'blloqe',
    representation: 'Një shkronjë për bllok, A = 0; RSA aritmetik pa kodim.',
    generateKey: () => {
      const p = randomPrimeBetween(31n, 199n);
      let q = p;
      while (q === p) q = randomPrimeBetween(31n, 199n);
      const phi = (p - 1n) * (q - 1n);
      let e = 0n;
      do e = secureRandomBigInt(3n, phi - 1n);
      while (gcdB(e, phi) !== 1n);
      return { p: String(p), q: String(q), e: String(e) };
    },
    describeKey: (k) => `n = ${BigInt(k.p) * BigInt(k.q)} = ${k.p}·${k.q}, e = ${k.e}`,
    instantiate: (k) => {
      const p = big(k.p, 'p');
      const q = big(k.q, 'q');
      const key = rsaKey({ n: p * q, e: big(k.e, 'e'), p, q });
      return numericInstance(
        (b) => rsaCore(b, key.e, key.n),
        (c) => rsaCore(c, key.d, key.n),
      );
    },
  },
  rabin: {
    id: 'rabin',
    unitLabel: 'blloqe',
    representation: 'Një shkronjë për bllok, A = 0; deshifrimi kthen bashkësinë e rrënjëve.',
    generateKey: () => {
      const pick = () => randomPrimeBetween(11n, 199n, (x) => x % 4n === 3n);
      const p = pick();
      let q = p;
      while (q === p) q = pick();
      return { p: String(p), q: String(q) };
    },
    describeKey: (k) => `n = ${BigInt(k.p) * BigInt(k.q)} = ${k.p}·${k.q}`,
    instantiate: (k) => {
      const p = big(k.p, 'p');
      const q = big(k.q, 'q');
      if (!isPrime(p) || !isPrime(q) || p % 4n !== 3n || q % 4n !== 3n || p === q) throw new Error('Rabin: kërkohen dy prime të ndryshme ≡ 3 (mod 4).');
      const n = p * q;
      return {
        prepare: (l) => ({ data: blocksFromLetters(l), units: l.length, padding: 0, notes: [] }),
        encrypt: (b: bigint[]) => rabinCoreEncrypt(b, n),
        decrypt: (c: bigint[]) => c.map((x) => rabinDecryptBlock(x, p, q).roots),
        verify: (pp, d) => {
          const blocks = pp.data as bigint[];
          const roots = d as bigint[][];
          const member = blocks.every((m, i) => roots[i].includes(m));
          const unique = roots.filter((r) => r.filter((x) => x < 26n).length === 1).length / Math.max(1, roots.length);
          return {
            ok: member,
            detail: member
              ? `Çdo bllok i hapur është ndër rrënjët (anëtarësi). Kandidat i vetëm në 0–25 për ${(unique * 100).toFixed(1)}% të blloqeve.`
              : 'Disa blloqe nuk janë ndër rrënjët.',
            uniqueRecovery: unique,
          };
        },
        serialize: (c: bigint[]) => {
          const values = c.map(String);
          return { symbols: c.length, symbolLabel: 'numra', text: values.join(','), values };
        },
      } as Instance;
    },
  },
  canta: {
    id: 'canta',
    unitLabel: 'blloqe',
    representation: 'Alfabeti me 32 simbole, dy shkronja për bllok (10 bitë); hapësirë si mbushje kur gjatësia është tek.',
    generateKey: () => {
      const g = generateKnapsackKey();
      return { Y: g.Y.join(' '), q: String(g.q), k: String(g.k) };
    },
    describeKey: (k) => `q = ${k.q}, k = ${k.k}, Y = (${k.Y.split(/\s+/).join(', ')})`,
    instantiate: (k) => {
      const Y = k.Y.split(/[\s,]+/).filter(Boolean).map((t) => BigInt(t));
      const priv = knapsackPrivate({ Y, q: big(k.q, 'q'), k: big(k.k, 'k') });
      return {
        prepare: (l) => {
          const s = l.length % 2 ? `${l} ` : l;
          const pairs: number[][] = [];
          for (let i = 0; i < s.length; i += 2) pairs.push([KNAPSACK_ALPHABET.indexOf(s[i]), KNAPSACK_ALPHABET.indexOf(s[i + 1])]);
          return { data: pairs, units: pairs.length, padding: l.length % 2, notes: l.length % 2 ? ['U shtua një hapësirë (kodi 26) si mbushje.'] : [] };
        },
        encrypt: (pairs: number[][]) => knapsackEncryptCore(pairs, priv.Y, priv.q),
        decrypt: (c: bigint[]) => knapsackDecryptCore(c, priv.W, priv.h, priv.q),
        verify: (pp, d) => {
          const a = (pp.data as number[][]).flat();
          const b = (d as number[][]).flat();
          const ok = eqArr(a, b);
          return { ok, detail: ok ? 'Rikthen saktë simbolet (me mbushjen, nëse u shtua).' : 'Simbolet ndryshojnë.' };
        },
        serialize: (c: bigint[]) => {
          const values = c.map(String);
          return { symbols: c.length, symbolLabel: 'numra', text: values.join(','), values };
        },
      } as Instance;
    },
  },
  shamir: {
    id: 'shamir',
    unitLabel: 'sekrete',
    representation: 'Çdo shkronjë (0–25) është një sekret në ℤ₃₁; n = 5 pjesë, pragu t = 3; rindërtim me t pjesët e para.',
    generateKey: () => ({ p: '31', t: '3', n: '5' }),
    describeKey: (k) => `p = ${k.p}, t = ${k.t}, n = ${k.n} (koeficientë të rinj të rastësishëm për çdo sekret)`,
    instantiate: (k) => {
      const p = big(k.p, 'p');
      const t = Number(k.t);
      const n = Number(k.n);
      if (!isPrime(p) || p <= 26n || t < 1 || t > n || BigInt(n) >= p) throw new Error('Shamir: parametra të pavlefshëm.');
      const xs = Array.from({ length: n }, (_, i) => BigInt(i + 1));
      return {
        prepare: (l) => ({ data: blocksFromLetters(l), units: l.length, padding: 0, notes: [] }),
        encrypt: (secrets: bigint[]) =>
          secrets.map((s) => {
            const coeffs = [s];
            for (let i = 1; i < t; i++) coeffs.push(secureRandomBigInt(0n, p - 1n));
            return xs.map((x) => ({ x, y: evalPolyMod(coeffs, x, p) }));
          }),
        decrypt: (shares: { x: bigint; y: bigint }[][]) => shares.map((sh) => lagrangeAtZero(sh.slice(0, t), p).secret),
        verify: (pp, d) => {
          const ok = eqArr(pp.data as bigint[], d as bigint[]);
          return { ok, detail: ok ? `Çdo sekret rindërtohet nga ${t} pjesë.` : 'Disa sekrete nuk rindërtohen.' };
        },
        serialize: (c: { x: bigint; y: bigint }[][]) => {
          const values = c.flatMap((sh) => sh.map((s) => String(s.y)));
          return { symbols: values.length, symbolLabel: 'pjesë', text: c.map((sh) => sh.map((s) => `${s.x}:${s.y}`).join(' ')).join(','), values };
        },
      } as Instance;
    },
  },
  elgamal: {
    id: 'elgamal',
    unitLabel: 'blloqe',
    representation: 'Një shkronjë për bllok me P = indeksi + 1 (A = 1); k i ri i rastësishëm për çdo bllok.',
    generateKey: () => {
      const q = randomPrimeBetween(101n, 1999n);
      let g = 2n;
      for (;;) {
        g = secureRandomBigInt(2n, q - 2n);
        if (generatorCheck(g, q).ok) break;
      }
      return { q: String(q), g: String(g), a: String(secureRandomBigInt(2n, q - 2n)) };
    },
    describeKey: (k) => `q = ${k.q}, g = ${k.g}, a = ${k.a}`,
    instantiate: (k) => {
      const params = { q: big(k.q, 'q'), g: big(k.g, 'g'), a: big(k.a, 'a') };
      const { y } = validateElGamal(params);
      return {
        prepare: (l) => ({ data: blocksFromLetters(l, 1), units: l.length, padding: 0, notes: [] }),
        encrypt: (b: bigint[]) => b.map((P) => elgamalEncryptCore(P, params.q, params.g, y, secureRandomBigInt(1n, params.q - 2n))),
        decrypt: (c: { c1: bigint; c2: bigint }[]) => c.map((x) => elgamalDecryptCore(x, params.q, params.a)),
        verify: (pp, d) => {
          const ok = eqArr(pp.data as bigint[], d as bigint[]);
          return { ok, detail: ok ? 'Rikthen saktë blloqet.' : 'Blloqet ndryshojnë.' };
        },
        serialize: (c: { c1: bigint; c2: bigint }[]) => {
          const values = c.flatMap((x) => [String(x.c1), String(x.c2)]);
          return { symbols: values.length, symbolLabel: 'numra', text: c.map((x) => `${x.c1}:${x.c2}`).join(','), values };
        },
      } as Instance;
    },
  },
};

function numericInstance(enc: (b: bigint[]) => bigint[], dec: (c: bigint[]) => bigint[]): Instance {
  return {
    prepare: (l) => ({ data: blocksFromLetters(l), units: l.length, padding: 0, notes: [] }),
    encrypt: (b) => enc(b as bigint[]),
    decrypt: (c) => dec(c as bigint[]),
    verify: (p, d) => {
      const ok = eqArr(p.data as bigint[], d as bigint[]);
      return { ok, detail: ok ? 'Rikthen saktë blloqet.' : 'Blloqet ndryshojnë.' };
    },
    serialize: (c) => {
      const values = (c as bigint[]).map(String);
      return { symbols: values.length, symbolLabel: 'numra', text: values.join(','), values };
    },
  };
}

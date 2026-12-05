/** Workspace definitions for Pohlig–Hellman, RSA, Rabin, Knapsack, Shamir and ElGamal. */
import { pohligHellman } from '../../cryptography/pohlig-hellman';
import { rsa, rsaKey } from '../../cryptography/rsa';
import { rabin } from '../../cryptography/rabin';
import { generateKnapsackKey, knapsack } from '../../cryptography/knapsack';
import { shamirCreate, shamirReconstruct } from '../../cryptography/shamir';
import { elgamalDecrypt, elgamalEncrypt, generatorCheck, randomEphemeral } from '../../cryptography/elgamal';
import { decodeBlocks, encodeBlocks } from '../../cryptography/blocks';
import { gcdB, modB, modInverseB } from '../../mathematics/modular';
import { modPowTrace } from '../../mathematics/modpow';
import { randomPrimeBetween, secureRandomBigInt } from '../../mathematics/random';
import { MathInputError } from '../../mathematics/trace';
import { joinNums, parseBig, parseBigList, parseInt10, parseOptionalBig, parsePairs, setString } from '../parse';
import { NUMERIC_OPS, opposite } from '../common';
import type { WorkspaceDef, WorkspaceState } from '../types';

const MODE_FIELD = {
  name: 'mode',
  label: 'Hyrja jepet si',
  kind: 'select' as const,
  options: [
    { value: 'numbers', label: 'Numra' },
    { value: 'text', label: 'Tekst (një shkronjë për bllok)' },
  ],
};

const dir = (op: string) => (op === 'encrypt' ? 'encrypt' : 'decrypt') as 'encrypt' | 'decrypt';
const mode = (s: WorkspaceState) => (s.params.mode === 'text' && s.op === 'encrypt' ? 'text' : 'numbers');

/* ------------------------------------------------------------------ */

export const pohligHellmanDef: WorkspaceDef = {
  id: 'pohlig-hellman',
  operations: NUMERIC_OPS,
  fields: [
    { name: 'p', label: 'Moduli prim p', kind: 'int', placeholder: '31' },
    { name: 'e', label: 'Eksponenti e', kind: 'int', placeholder: '7', help: 'Kërkohet 1 ≤ e < p dhe PMP(e, p − 1) = 1.' },
    { ...MODE_FIELD, ops: ['encrypt'] },
    {
      name: 'base',
      label: 'Kodimi i shkronjave',
      kind: 'select',
      options: [
        { value: '0', label: 'A = 0, …, Z = 25 (E1.3)' },
        { value: '1', label: 'A = 1, …, Z = 26 (praktika B)' },
      ],
    },
  ],
  defaults: { op: 'encrypt', input: 'PO', params: { p: '31', e: '7', mode: 'text', base: '0' } },
  run(s) {
    const base = s.params.base === '1' ? 1 : 0;
    const p = parseBig(s.params.p, 'p');
    const e = parseBig(s.params.e, 'e');
    const r = pohligHellman(s.input, { p, e }, dir(s.op), { mode: mode(s), base });
    const blocks = encodeBlocks(s.input, mode(s), base).blocks;
    return {
      output: joinNums(r.output),
      outputLabel: s.op === 'encrypt' ? 'Teksti i shifruar C' : 'Mesazhi m',
      outputKind: 'numbers',
      facts: [
        { label: 'd = e⁻¹ mod (p − 1)', value: String(r.d) },
        ...(r.text ? [{ label: 'Teksti', value: r.text }] : []),
      ],
      steps: r.steps,
      notes: r.notes,
      viz: {
        kind: 'modpow',
        traces: blocks.slice(0, 12).map((b) => ({
          label: `${b}`,
          trace: modPowTrace(b, s.op === 'encrypt' ? e : r.d, p),
        })),
      },
      reverse: { op: opposite(s.op), input: joinNums(r.output), params: { ...s.params, mode: 'numbers' } },
    };
  },
  generate: () => {
    const p = randomPrimeBetween(101n, 997n);
    let e = 0n;
    do e = secureRandomBigInt(3n, p - 2n);
    while (gcdB(e, p - 1n) !== 1n);
    return { p: String(p), e: String(e) };
  },
  exercises: [
    {
      id: 'p16-po',
      title: 'PO me p = 31, e = 7',
      source: 'P16',
      description: 'PO → (15, 14). Nga 30 = 4·7 + 2 dhe 7 = 3·2 + 1 del d = 13.',
      state: { op: 'encrypt', input: 'PO', params: { p: '31', e: '7', mode: 'text', base: '0' } },
      expected: '23, 19',
    },
    {
      id: 'p17-po-back',
      title: 'Kthimi i PO',
      source: 'P17',
      description: '23¹³ ≡ 15 dhe 19¹³ ≡ 14 me skanimin binar 13 = (1101)₂.',
      state: { op: 'decrypt', input: '23, 19', params: { p: '31', e: '7', mode: 'numbers', base: '0' } },
      expected: '15, 14',
    },
    {
      id: 'e13',
      title: 'Provimi E1, pyetja 3',
      source: 'E1.3, B',
      description: 'p = 109, e = 97. Euklidi fillon me p − 1 = 108 (në praktikë u korrigjua zgjedhja 109).',
      state: { op: 'decrypt', input: '5, 96, 70, 25, 34', params: { p: '109', e: '97', mode: 'numbers', base: '0' } },
      expected: '3, 14, 18, 9, 4',
      note: 'A–Z ↔ 0–25 jep DOSJE.',
    },
    {
      id: 'p18',
      title: 'Simboli me indeks 38',
      source: 'P18',
      description: 'p = 67, e = 7: 66 = 9·7 + 3, 7 = 2·3 + 1, d = 19. Alfabeti i zgjeruar i P18 nuk përcaktohet plotësisht.',
      state: { op: 'decrypt', input: '38', params: { p: '67', e: '7', mode: 'numbers', base: '0' } },
      expected: '38',
    },
    {
      id: 'b-mali',
      title: 'MALI me A = 1 (13 nëntor)',
      source: 'B',
      description: 'p = 23, e = 5, d = 9. Me p = 23 alfabeti i plotë 1–26 nuk futet në ℤ₂₃; prova vlen për këto katër shkronja.',
      state: { op: 'decrypt', input: '4, 1, 18, 8', params: { p: '23', e: '5', mode: 'numbers', base: '1' } },
      expected: '13, 1, 12, 9',
    },
    {
      id: 'b-libri',
      title: 'LIBRI me A = 1',
      source: 'B',
      description: 'p = 31, e = 7, d = 13.',
      state: { op: 'decrypt', input: '24, 10, 4, 9, 10', params: { p: '31', e: '7', mode: 'numbers', base: '1' } },
      expected: '12, 9, 2, 18, 9',
    },
  ],
};

/* ------------------------------------------------------------------ */

export const rsaDef: WorkspaceDef = {
  id: 'rsa',
  operations: [
    ...NUMERIC_OPS,
    { id: 'sign', label: 'Nënshkruaj', inputLabel: 'Mesazhi m (numra)', inputKind: 'numbers', inputPlaceholder: '123' },
    { id: 'verify', label: 'Verifiko', inputLabel: 'Nënshkrimi s (numra)', inputKind: 'numbers', inputPlaceholder: '460' },
  ],
  fields: [
    { name: 'n', label: 'Moduli n', kind: 'int', placeholder: '1073' },
    { name: 'e', label: 'Eksponenti publik e', kind: 'int', placeholder: '853' },
    { name: 'p', label: 'Faktori p (opsional)', kind: 'int', optional: true, ops: ['decrypt', 'sign'], help: 'Bosh: n faktorizohet me metodën e Fermat-it.' },
    { name: 'q', label: 'Faktori q (opsional)', kind: 'int', optional: true, ops: ['decrypt', 'sign'] },
    { name: 'expected', label: 'Mesazhi i pritur m', kind: 'list', ops: ['verify'], placeholder: '123' },
    { ...MODE_FIELD, ops: ['encrypt'] },
  ],
  defaults: { op: 'decrypt', input: '83', params: { n: '1073', e: '853', p: '', q: '', mode: 'numbers', expected: '123' } },
  run(s) {
    const n = parseBig(s.params.n, 'n');
    const e = parseBig(s.params.e, 'e');
    const p = ['decrypt', 'sign'].includes(s.op) ? parseOptionalBig(s.params.p, 'p') : undefined;
    const q = ['decrypt', 'sign'].includes(s.op) ? parseOptionalBig(s.params.q, 'q') : undefined;
    const op = s.op as 'encrypt' | 'decrypt' | 'sign' | 'verify';
    const r = rsa(s.input, { n, e, p, q }, op, { mode: s.op === 'encrypt' && s.params.mode === 'text' ? 'text' : 'numbers', expected: s.params.expected });
    const label = { encrypt: 'Teksti i shifruar C', decrypt: 'Mesazhi m', sign: 'Nënshkrimi s', verify: 's^e mod n' }[op];
    const exp = r.key ? r.key.d : e;
    const blocks = encodeBlocks(s.input, s.op === 'encrypt' && s.params.mode === 'text' ? 'text' : 'numbers', 0).blocks;
    return {
      output: joinNums(r.output),
      outputLabel: label,
      outputKind: 'numbers',
      facts: [
        ...(r.key
          ? [
              { label: 'n = p·q', value: `${r.key.p}·${r.key.q}` },
              { label: 'φ(n)', value: String(r.key.phi) },
              { label: 'd', value: String(r.key.d) },
            ]
          : []),
        ...(r.verified ? [{ label: 'Vendimi', value: r.verified.every(Boolean) ? 'Nënshkrim i vlefshëm' : 'Nënshkrim i pavlefshëm' }] : []),
        ...(r.text ? [{ label: 'Teksti (A = 0)', value: r.text }] : []),
      ],
      steps: r.steps,
      notes: r.notes,
      viz: { kind: 'modpow', traces: blocks.slice(0, 12).map((b) => ({ label: String(b), trace: modPowTrace(b, exp, n) })) },
      reverse:
        op === 'encrypt' || op === 'decrypt'
          ? { op: opposite(op), input: joinNums(r.output), params: { ...s.params, mode: 'numbers' } }
          : op === 'sign'
            ? { op: 'verify', input: joinNums(r.output), params: { ...s.params, expected: s.input } }
            : undefined,
    };
  },
  generate: () => {
    const p = randomPrimeBetween(31n, 199n);
    let q = p;
    while (q === p) q = randomPrimeBetween(31n, 199n);
    const phi = (p - 1n) * (q - 1n);
    let e = 0n;
    do e = secureRandomBigInt(3n, phi - 1n);
    while (gcdB(e, phi) !== 1n);
    rsaKey({ n: p * q, e, p, q });
    return { n: String(p * q), e: String(e), p: String(p), q: String(q) };
  },
  exercises: [
    {
      id: 'e34-decrypt',
      title: 'Provimi E3, pyetja 4 (a, b)',
      source: 'E3.4, E2.5',
      description: 'Faktorizo n = 1073 me Fermat-in (a = 33, b = 4), gjej d = 13 dhe deshifro C = 83.',
      state: { op: 'decrypt', input: '83', params: { n: '1073', e: '853', p: '', q: '', mode: 'numbers', expected: '' } },
      expected: '123',
      note: 'Blloku RSA është numër; fleta nuk cakton kthimin e 123 në tekst.',
    },
    {
      id: 'e34-sign',
      title: 'Provimi E3, pyetja 4 (c): nënshkrimi i Bobit',
      source: 'E3.4',
      description: 's = 123¹³ mod 1073.',
      state: { op: 'sign', input: '123', params: { n: '1073', e: '853', p: '', q: '', mode: 'numbers', expected: '' } },
      expected: '460',
    },
    {
      id: 'e34-verify',
      title: 'Verifikimi i nënshkrimit',
      source: 'E3.4',
      description: '460^853 mod 1073 duhet të japë 123.',
      state: { op: 'verify', input: '460', params: { n: '1073', e: '853', p: '', q: '', mode: 'numbers', expected: '123' } },
      expected: '123',
    },
    {
      id: 'e15',
      title: 'Provimi E1, pyetja 5',
      source: 'E1.5',
      description: 'Çelësi publik (989, 853), C = 953. Fermat-i jep 989 = 23·43.',
      state: { op: 'decrypt', input: '953', params: { n: '989', e: '853', p: '', q: '', mode: 'numbers', expected: '' } },
      expected: '222',
    },
  ],
};

/* ------------------------------------------------------------------ */

export const rabinDef: WorkspaceDef = {
  id: 'rabin',
  operations: NUMERIC_OPS,
  fields: [
    { name: 'n', label: 'Moduli n', kind: 'int', placeholder: '209' },
    { name: 'p', label: 'Faktori p (opsional)', kind: 'int', optional: true, ops: ['decrypt'], help: 'Bosh: n faktorizohet me pjesëtim provues.' },
    { name: 'q', label: 'Faktori q (opsional)', kind: 'int', optional: true, ops: ['decrypt'] },
    { ...MODE_FIELD, ops: ['encrypt'] },
  ],
  defaults: { op: 'decrypt', input: '82', params: { n: '209', p: '', q: '', mode: 'numbers' } },
  run(s) {
    const n = parseBig(s.params.n, 'n');
    const p = s.op === 'decrypt' ? parseOptionalBig(s.params.p, 'p') : undefined;
    const q = s.op === 'decrypt' ? parseOptionalBig(s.params.q, 'q') : undefined;
    const r = rabin(s.input, { n, p, q }, dir(s.op), { mode: mode(s) });
    if (s.op === 'encrypt') {
      const c = r.output.map((x) => x[0]);
      return {
        output: joinNums(c),
        outputLabel: 'Teksti i shifruar C',
        outputKind: 'numbers',
        facts: [{ label: 'm', value: joinNums(r.blocks) }],
        steps: r.steps,
        notes: r.notes,
        viz: { kind: 'none' },
        reverse: { op: 'decrypt', input: joinNums(c), params: { ...s.params, mode: 'numbers' } },
      };
    }
    return {
      output: r.output.map((set) => setString(set)).join(' · '),
      outputLabel: 'Tekstet e hapura të mundshme D(C)',
      outputKind: 'set',
      facts: [
        { label: 'n = p·q', value: `${r.p}·${r.q}` },
        { label: 'Kandidatë gjithsej', value: String(r.output.reduce((a, x) => a + x.length, 0)) },
      ],
      steps: r.steps,
      notes: r.notes,
      viz: { kind: 'rabin', p: String(r.p), q: String(r.q), decryptions: r.decryptions ?? [] },
    };
  },
  generate: () => {
    const pick = () => randomPrimeBetween(11n, 199n, (x) => x % 4n === 3n);
    const p = pick();
    let q = p;
    while (q === p) q = pick();
    return { n: String(p * q), p: String(p), q: String(q) };
  },
  exercises: [
    {
      id: 'e35',
      title: 'Provimi E3, pyetja 5',
      source: 'E3.5',
      description: 'n = 209 = 11·19, C = 82. Rrënjët lokale 4, 7 (mod 11) dhe 5, 14 (mod 19).',
      state: { op: 'decrypt', input: '82', params: { n: '209', p: '', q: '', mode: 'numbers' } },
      expected: '{62, 81, 128, 147}',
    },
    {
      id: 'e14',
      title: 'Provimi E1, pyetja 4',
      source: 'E1.4',
      description: 'n = 209, C = 9: gjej të gjitha tekstet e hapura të mundshme.',
      state: { op: 'decrypt', input: '9', params: { n: '209', p: '', q: '', mode: 'numbers' } },
      expected: '{3, 41, 168, 206}',
    },
    {
      id: 'e24',
      title: 'Provimi E2, pyetja 4',
      source: 'E2.4',
      description: 'n = 437 = 19·23, C = 370.',
      state: { op: 'decrypt', input: '370', params: { n: '437', p: '', q: '', mode: 'numbers' } },
      expected: '{41, 212, 225, 396}',
    },
  ],
};

/* ------------------------------------------------------------------ */

const E16 = { Y: '1381, 381, 1262, 2024, 1167, 715, 1192, 3, 6, 12', q: '2381', k: '1881' };

export const knapsackDef: WorkspaceDef = {
  id: 'canta',
  operations: [
    { id: 'encrypt', label: 'Shifro', inputLabel: 'Mesazhi (alfabeti me 32 simbole)', inputKind: 'text', inputPlaceholder: 'IKU!' },
    { id: 'decrypt', label: 'Deshifro', inputLabel: 'Teksti i shifruar (numra)', inputKind: 'numbers', inputPlaceholder: '1579, 2172' },
  ],
  fields: [
    { name: 'Y', label: 'Vargu publik Y (10 pesha)', kind: 'list', placeholder: E16.Y },
    { name: 'q', label: 'Moduli q', kind: 'int', placeholder: '2381' },
    { name: 'k', label: 'Shumëzuesi sekret k', kind: 'int', placeholder: '1881' },
  ],
  defaults: { op: 'decrypt', input: '1579, 2172', params: { ...E16 } },
  run(s) {
    const Y = parseBigList(s.params.Y, 'Y');
    const q = parseBig(s.params.q, 'q');
    const k = parseBig(s.params.k, 'k');
    const r = knapsack(s.input, { Y, q, k }, dir(s.op));
    if (s.op === 'encrypt') {
      return {
        output: r.output,
        outputLabel: 'Teksti i shifruar (C mod q)',
        outputKind: 'numbers',
        facts: [{ label: 'Blloqe', value: String(r.numbers.length) }],
        steps: r.steps,
        notes: r.notes,
        viz: { kind: 'none' },
        reverse: { op: 'decrypt', input: r.output, params: s.params },
      };
    }
    const priv = r.priv;
    return {
      output: r.output,
      outputLabel: 'Teksti i hapur',
      outputKind: 'text',
      facts: priv
        ? [
            { label: 'h = k⁻¹ mod q', value: String(priv.h) },
            { label: 'W', value: joinNums(priv.W) },
          ]
        : [],
      steps: r.steps,
      notes: r.notes,
      viz: priv
        ? {
            kind: 'knapsack',
            W: priv.W.map(String),
            blocks: r.numbers.slice(0, 12).map((c, i) => {
              const T = modB(priv.h * c, q);
              const bits: number[] = [];
              let rest = T;
              for (let j = priv.W.length - 1; j >= 0; j--) {
                const take = priv.W[j] <= rest;
                bits[j] = take ? 1 : 0;
                if (take) rest -= priv.W[j];
              }
              return { C: String(c), T: String(T), bits, symbols: r.output.slice(i * 2, i * 2 + 2) };
            }),
          }
        : { kind: 'none' },
      reverse: { op: 'encrypt', input: r.output, params: s.params },
    };
  },
  generate: () => {
    const g = generateKnapsackKey();
    return { Y: joinNums(g.Y), q: String(g.q), k: String(g.k) };
  },
  exercises: [
    {
      id: 'e16',
      title: 'Provimi E1, pyetja 6',
      source: 'E1.6',
      description: 'h = 100 sepse 1881·100 ≡ 1 (mod 2381). W = (2, 4, 7, 15, 31, 70, 150, 300, 600, 1200).',
      state: { op: 'decrypt', input: '1579, 2172', params: { ...E16 } },
      expected: 'IKU!',
    },
    {
      id: 'e26',
      title: 'Provimi E2, pyetja 6',
      source: 'E2.6',
      description: 'q = 1283, k = 77, h = 50. T = (591, 118).',
      state: {
        op: 'decrypt',
        input: '602, 105',
        params: { Y: '77, 231, 385, 770, 257, 514, 1028, 773, 263, 526', q: '1283', k: '77' },
      },
      expected: 'TOPI',
    },
    {
      id: 'e36',
      title: 'Provimi E3, pyetja 6 (lexim i skajit)',
      source: 'E3.6',
      description: 'q = 1601, k = 1593. Teksti i shifruar lexohet (732, 290) në skajin e poshtëm të fotografisë.',
      state: {
        op: 'decrypt',
        input: '732, 290',
        params: { Y: '1585, 1577, 1553, 1505, 1401, 1201, 801, 1, 2, 4', q: '1601', k: '1593' },
      },
      expected: 'MOS!',
      note: 'Llogaritja është e saktë për këtë lexim; transkriptimi i skajit mbetet me rezervë.',
    },
  ],
};

/* ------------------------------------------------------------------ */

function shamirGroups(s: WorkspaceState) {
  const groups: { label: string; t: number; shares: { x: bigint; y: bigint }[] }[] = [];
  groups.push({ label: 'Grupi 1', t: parseInt10(s.params.t1, 't₁'), shares: parsePairs(s.params.shares1, 'Pjesët e grupit 1') });
  if ((s.params.shares2 ?? '').trim()) {
    groups.push({ label: 'Grupi 2', t: parseInt10(s.params.t2, 't₂'), shares: parsePairs(s.params.shares2, 'Pjesët e grupit 2') });
  }
  return groups;
}

export const shamirDef: WorkspaceDef = {
  id: 'shamir',
  operations: [
    { id: 'reconstruct', label: 'Rindërto', inputLabel: '', inputKind: 'none' },
    { id: 'create', label: 'Krijo pjesët', inputLabel: '', inputKind: 'none' },
  ],
  fields: [
    { name: 'p', label: 'Fusha ℤₚ, p prim', kind: 'int', placeholder: '31' },
    { name: 't1', label: 'Pragu t₁', kind: 'int', ops: ['reconstruct'], placeholder: '2' },
    { name: 'shares1', label: 'Pjesët e grupit 1 (x, y)', kind: 'textarea', ops: ['reconstruct'], placeholder: '(2, 5), (3, 4)' },
    { name: 't2', label: 'Pragu t₂ (opsional)', kind: 'int', ops: ['reconstruct'], optional: true, placeholder: '3' },
    { name: 'shares2', label: 'Pjesët e grupit 2 (opsional)', kind: 'textarea', ops: ['reconstruct'], optional: true, placeholder: '(2, 6), (3, 16), (4, 24)' },
    { name: 'secret', label: 'Sekreti s', kind: 'int', ops: ['create'], placeholder: '7' },
    { name: 't', label: 'Pragu t', kind: 'int', ops: ['create'], placeholder: '2' },
    { name: 'xs', label: 'Koordinatat x', kind: 'list', ops: ['create'], placeholder: '1, 2, 3, 4, 5' },
    {
      name: 'coefficients',
      label: 'Koeficientët a₁ … aₜ₋₁ (opsional)',
      kind: 'list',
      ops: ['create'],
      optional: true,
      help: 'Bosh: zgjidhen uniformisht me crypto.getRandomValues.',
    },
  ],
  defaults: {
    op: 'reconstruct',
    input: '',
    params: {
      p: '31',
      t1: '2',
      shares1: '(2, 5), (3, 4), (4, 3), (5, 2), (6, 1), (7, 0)',
      t2: '3',
      shares2: '(2, 6), (3, 16), (4, 24)',
      secret: '7',
      t: '2',
      xs: '1, 2, 3, 4, 5',
      coefficients: '',
    },
  },
  run(s) {
    const p = parseBig(s.params.p, 'p');
    if (s.op === 'create') {
      const t = parseInt10(s.params.t, 't');
      const xs = parseBigList(s.params.xs, 'x');
      const coeffs = (s.params.coefficients ?? '').trim() ? parseBigList(s.params.coefficients, 'koeficientët') : undefined;
      const c = shamirCreate(parseBig(s.params.secret, 's'), p, t, xs, coeffs);
      const sharesText = c.shares.map((sh) => `(${sh.x}, ${sh.y})`).join(', ');
      return {
        output: sharesText,
        outputLabel: 'Pjesët (x, f(x))',
        outputKind: 'set',
        facts: [{ label: 'f(x)', value: c.coefficients.map((k, i) => (i === 0 ? `${k}` : `${k}x${i > 1 ? `^${i}` : ''}`)).join(' + ') }],
        steps: c.steps,
        notes: coeffs ? [] : ['Koeficientët janë të rastësishëm: çdo ekzekutim jep pjesë të tjera për të njëjtin sekret.'],
        viz: {
          kind: 'shamir',
          p: Number(p),
          groups: [{ label: 'Pjesët', points: c.shares.map((sh) => ({ x: Number(sh.x), y: Number(sh.y) })), secret: Number(modB(parseBig(s.params.secret, 's'), p)) }],
        },
        reverse: { op: 'reconstruct', input: '', params: { ...s.params, t1: String(t), shares1: sharesText, shares2: '', t2: '' } },
      };
    }
    const groups = shamirGroups(s);
    const results = groups.map((g) => ({ g, r: shamirReconstruct(g.shares, p, g.t, g.label) }));
    const secrets = results.map((x) => x.r.secret);
    const parts = secrets.map((sv, i) => `s${'₁₂'[i] ?? i + 1} = ${sv}`);
    const product = secrets.length === 2 ? modB(secrets[0] * secrets[1], p) : null;
    if (product !== null) parts.push(`s₁·s₂ mod ${p} = ${product}`);
    const steps = results.flatMap((x) => x.r.steps);
    if (product !== null) {
      steps.push({ title: 'Prodhimi i sekreteve', lines: [`${secrets[0]}·${secrets[1]} = ${secrets[0] * secrets[1]} ≡ ${product} (mod ${p})`], tone: 'check' });
    }
    const bad = results.flatMap((x) => x.r.consistency.filter((c) => !c.ok).map((c) => `${x.g.label}: (${c.share.x}, ${c.share.y})`));
    return {
      output: parts.join(' · '),
      outputLabel: 'Sekretet e rindërtuara',
      outputKind: 'text',
      facts: results.map((x) => ({ label: `${x.g.label}: pragu`, value: `t = ${x.g.t}, u përdorën ${x.r.used.length} nga ${x.g.shares.length} pjesë` })),
      steps,
      notes: bad.length ? [`Pjesë që nuk përputhen me polinomin: ${bad.join('; ')}. Skema bazë nuk tregon cili pjesëmarrës gaboi.`] : [],
      viz: {
        kind: 'shamir',
        p: Number(p),
        groups: results.map((x) => ({ label: x.g.label, points: x.g.shares.map((sh) => ({ x: Number(sh.x), y: Number(modB(sh.y, p)) })), secret: Number(x.r.secret) })),
      },
    };
  },
  generate: (s) => {
    const p = (() => {
      try {
        return parseBig(s.params.p, 'p');
      } catch {
        return 31n;
      }
    })();
    return { secret: String(secureRandomBigInt(0n, p - 1n)), coefficients: '' };
  },
  exercises: [
    {
      id: 'e17',
      title: 'Provimi E1, pyetja 7',
      source: 'E1.7',
      description: 'Dy grupe me prag 2 dhe 3 në ℤ₃₁. Polinomi 7 − x jep të gjitha pjesët e grupit të parë.',
      state: {
        op: 'reconstruct',
        input: '',
        params: { p: '31', t1: '2', shares1: '(2, 5), (3, 4), (4, 3), (5, 2), (6, 1), (7, 0)', t2: '3', shares2: '(2, 6), (3, 16), (4, 24)' },
      },
      expected: 's₁ = 7 · s₂ = 11 · s₁·s₂ mod 31 = 15',
    },
    {
      id: 'e27',
      title: 'Provimi E2, pyetja 7',
      source: 'E2.7',
      description: 'Për x = 2…7: grupi i parë (16, 21, 26, 0, 5, 10), i dyti (29, 29, 23, 11, 24, 0).',
      state: {
        op: 'reconstruct',
        input: '',
        params: {
          p: '31',
          t1: '2',
          shares1: '(2, 16), (3, 21), (4, 26), (5, 0), (6, 5), (7, 10)',
          t2: '3',
          shares2: '(2, 29), (3, 29), (4, 23), (5, 11), (6, 24), (7, 0)',
        },
      },
      expected: 's₁ = 6 · s₂ = 11 · s₁·s₂ mod 31 = 4',
    },
    {
      id: 'create-7-x',
      title: 'Krijimi me f(x) = 7 − x',
      source: 'T',
      description: 'Koeficient i deklaruar a₁ = −1 për një shembull të riprodhueshëm: f(2) = 5, f(3) = 4.',
      state: { op: 'create', input: '', params: { p: '31', secret: '7', t: '2', xs: '2, 3', coefficients: '-1' } },
      expected: '(2, 5), (3, 4)',
    },
  ],
};

/* ------------------------------------------------------------------ */

function parseCipherPairs(input: string): { c1: bigint; c2: bigint }[] {
  const nums = (input.match(/-?\d+/g) ?? []).map((t) => BigInt(t));
  if (nums.length === 0 || nums.length % 2 === 1) {
    throw new MathInputError('Teksti i shifruar ElGamal jepet si çifte (C₁, C₂), p.sh. (59, 42).', { field: 'text' });
  }
  const out: { c1: bigint; c2: bigint }[] = [];
  for (let i = 0; i < nums.length; i += 2) out.push({ c1: nums[i], c2: nums[i + 1] });
  return out;
}

export const elgamalDef: WorkspaceDef = {
  id: 'elgamal',
  operations: [
    { id: 'encrypt', label: 'Shifro', inputLabel: 'Mesazhi P (numra ose tekst)', inputKind: 'text', inputPlaceholder: '12' },
    { id: 'decrypt', label: 'Deshifro', inputLabel: 'Teksti i shifruar (C₁, C₂)', inputKind: 'numbers', inputPlaceholder: '(59, 42)' },
  ],
  fields: [
    { name: 'q', label: 'Moduli prim q', kind: 'int', placeholder: '71' },
    { name: 'g', label: 'Gjeneruesi g', kind: 'int', placeholder: '7' },
    { name: 'a', label: 'Eksponenti privat a', kind: 'int', placeholder: '45' },
    {
      name: 'k',
      label: 'k kalimtar (opsional)',
      kind: 'list',
      ops: ['encrypt'],
      optional: true,
      help: 'Bosh: një k i freskët i rastësishëm për çdo mesazh. Vlerë e dhënë: vetëm për demonstrim.',
    },
    {
      name: 'mode',
      label: 'Mesazhi jepet si',
      kind: 'select',
      options: [
        { value: 'numbers', label: 'Numra' },
        { value: 'text', label: 'Tekst (P = indeksi + 1, A = 1)' },
      ],
    },
  ],
  defaults: { op: 'encrypt', input: '12', params: { q: '71', g: '7', a: '45', k: '3', mode: 'numbers' } },
  run(s) {
    const params = { q: parseBig(s.params.q, 'q'), g: parseBig(s.params.g, 'g'), a: parseBig(s.params.a, 'a') };
    const textMode = s.params.mode === 'text';
    if (s.op === 'encrypt') {
      const msgs = textMode ? encodeBlocks(s.input, 'text', 1).blocks : parseBigList(s.input, 'P');
      const kText = (s.params.k ?? '').trim();
      const given = kText ? parseBigList(kText, 'k') : [];
      const ks = msgs.map((_, i) => given[i] ?? given[given.length - 1] ?? randomEphemeral(params.q));
      const r = elgamalEncrypt(msgs, params, ks);
      const out = r.ciphers.map((c) => `(${c.c1}, ${c.c2})`).join(', ');
      const notes = [...r.notes];
      if (!kText) notes.push('Për çdo mesazh u zgjodh një k i freskët me crypto.getRandomValues; i njëjti mesazh jep tekst tjetër të shifruar.');
      if (textMode) notes.push('Profili tekst: P = indeksi + 1 (A = 1), sepse 0 nuk i përket grupit shumëzues.');
      return {
        output: out,
        outputLabel: 'Teksti i shifruar (C₁, C₂)',
        outputKind: 'numbers',
        facts: [
          { label: 'Çelësi publik (q, g, y)', value: `(${params.q}, ${params.g}, ${r.y})` },
          { label: 'k i përdorur', value: joinNums(ks) },
        ],
        steps: r.steps,
        notes,
        viz: {
          kind: 'elgamal',
          q: String(params.q),
          g: String(params.g),
          y: String(r.y),
          a: String(params.a),
          rows: r.ciphers.map((c, i) => ({ P: String(msgs[i]), k: String(ks[i]), C1: String(c.c1), S: String((c.c2 * (modInverseB(msgs[i], params.q) ?? 0n)) % params.q), C2: String(c.c2) })),
        },
        reverse: { op: 'decrypt', input: out, params: s.params },
      };
    }
    const ciphers = parseCipherPairs(s.input);
    const r = elgamalDecrypt(ciphers, params);
    const text = textMode ? decodeBlocks(r.messages, 1) : null;
    return {
      output: joinNums(r.messages),
      outputLabel: 'Mesazhi P',
      outputKind: 'numbers',
      facts: [
        { label: 'Çelësi publik (q, g, y)', value: `(${params.q}, ${params.g}, ${r.y})` },
        ...(text ? [{ label: 'Teksti (A = 1)', value: text }] : []),
      ],
      steps: r.steps,
      notes: [],
      viz: {
        kind: 'elgamal',
        q: String(params.q),
        g: String(params.g),
        y: String(r.y),
        a: String(params.a),
        rows: ciphers.map((c, i) => ({
          P: String(r.messages[i]),
          C1: String(c.c1),
          S: String((c.c2 * (modInverseB(r.messages[i], params.q) ?? 0n)) % params.q),
          C2: String(c.c2),
        })),
      },
    };
  },
  generate: () => {
    const q = randomPrimeBetween(101n, 1999n);
    let g = 2n;
    for (;;) {
      g = secureRandomBigInt(2n, q - 2n);
      if (generatorCheck(g, q).ok) break;
    }
    return { q: String(q), g: String(g), a: String(secureRandomBigInt(2n, q - 2n)), k: '' };
  },
  exercises: [
    {
      id: 'e45-encrypt',
      title: 'Provimi E4, pyetja 5 (lexim me rezervë)',
      source: 'E4.5',
      description: 'Gjej çelësin publik dhe shifro P = 12 me q = 71, g = 7, a = 45, k = 3. Numrat në fotografi janë më pak të mprehtë.',
      state: { op: 'encrypt', input: '12', params: { q: '71', g: '7', a: '45', k: '3', mode: 'numbers' } },
      expected: '(59, 42)',
      note: 'Përfundimet numerike vlejnë për këtë transkriptim.',
    },
    {
      id: 'e45-decrypt',
      title: 'Kthimi nga (59, 42)',
      source: 'T',
      description: 'Test plotësues i bazës: S′ = 59⁴⁵ mod 71 = 39, (S′)⁻¹ = 51, 42·51 mod 71 = 12.',
      state: { op: 'decrypt', input: '(59, 42)', params: { q: '71', g: '7', a: '45', k: '', mode: 'numbers' } },
      expected: '12',
    },
  ],
};

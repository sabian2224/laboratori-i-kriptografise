/** Workspace definitions for Caesar, Affine, Vigenère (letter-by-letter ciphers). */
import { caesar } from '../../cryptography/caesar';
import { affine } from '../../cryptography/affine';
import { vigenere } from '../../cryptography/vigenere';
import { LATIN, normalizeLatin } from '../../cryptography/alphabet';
import { randomUnit, secureRandomInt } from '../../mathematics/random';
import { parseInt10 } from '../parse';
import { ENCRYPT_DECRYPT, FORMAT_FIELD, opposite } from '../common';
import type { WorkspaceDef } from '../types';

const dir = (op: string) => (op === 'encrypt' ? 'encrypt' : 'decrypt') as 'encrypt' | 'decrypt';

export const caesarDef: WorkspaceDef = {
  id: 'cezar',
  operations: ENCRYPT_DECRYPT,
  fields: [
    { name: 'k', label: 'Zhvendosja k', kind: 'int', placeholder: '3', help: 'Çdo numër i plotë; reduktohet modulo 26.' },
    FORMAT_FIELD,
  ],
  defaults: { op: 'encrypt', input: 'ROMA', params: { k: '3', format: 'keep' } },
  run(s) {
    const k = parseInt10(s.params.k, 'k');
    const r = caesar(s.input, { k }, dir(s.op), { preserveFormatting: s.params.format !== 'strip' });
    return {
      output: r.output,
      outputLabel: s.op === 'encrypt' ? 'Teksti i shifruar' : 'Teksti i hapur',
      outputKind: 'text',
      facts: [{ label: 'k mod 26', value: String(r.k) }],
      steps: r.steps,
      notes: r.notes,
      viz: { kind: 'caesar', k: r.k, direction: dir(s.op), rows: r.rows },
      reverse: { op: opposite(s.op), input: r.output, params: s.params },
    };
  },
  generate: () => ({ k: String(secureRandomInt(1, 25)) }),
  exercises: [
    {
      id: 'p01-roma',
      title: 'ROMA me zhvendosje 3',
      source: 'P01–P02',
      description: 'Shembulli i fotografuar: çdo shkronjë kalon tri vende përpara.',
      state: { op: 'encrypt', input: 'ROMA', params: { k: '3', format: 'keep' } },
      expected: 'URPD',
    },
    {
      id: 'p07-paris',
      title: 'Detyra e P02, zgjidhur në P07',
      source: 'P02, P07',
      description: 'Deshifro WOODS SXQSX ZKBSC me k = 10. Shkronja I përsëritet në kufirin e dy grupeve.',
      state: { op: 'decrypt', input: 'WOODS SXQSX ZKBSC', params: { k: '10', format: 'keep' } },
      expected: 'MEETI INGIN PARIS',
      note: 'Vargu i papërpunuar MEETIINGINPARIS ruan dy I-të, si në fletore.',
    },
  ],
};

export const affineDef: WorkspaceDef = {
  id: 'afine',
  operations: ENCRYPT_DECRYPT,
  fields: [
    { name: 'a', label: 'Shumëzuesi a', kind: 'int', placeholder: '15', help: 'Duhet PMP(a, 26) = 1.' },
    { name: 'b', label: 'Zhvendosja b', kind: 'int', placeholder: '11' },
    FORMAT_FIELD,
  ],
  defaults: { op: 'decrypt', input: 'JTUZJKT', params: { a: '15', b: '11', format: 'keep' } },
  run(s) {
    const a = parseInt10(s.params.a, 'a');
    const b = parseInt10(s.params.b, 'b');
    const r = affine(s.input, { a, b }, dir(s.op), { preserveFormatting: s.params.format !== 'strip' });
    return {
      output: r.output,
      outputLabel: s.op === 'encrypt' ? 'Teksti i shifruar' : 'Teksti i hapur',
      outputKind: 'text',
      facts: [
        { label: 'E(x)', value: `${r.a}x + ${r.b} mod 26` },
        { label: 'a⁻¹', value: String(r.aInv) },
        { label: 'D(y)', value: `${r.aInv}y + ${r.constant} mod 26` },
      ],
      steps: r.steps,
      notes: r.notes,
      viz: { kind: 'affine', a: r.a, b: r.b, aInv: r.aInv, direction: dir(s.op), rows: r.rows },
      reverse: { op: opposite(s.op), input: r.output, params: s.params },
    };
  },
  generate: () => ({ a: String(randomUnit(26)), b: String(secureRandomInt(0, 25)) }),
  exercises: [
    {
      id: 'p10-jtuzjkt',
      title: 'JTUZJKT me (15, 11)',
      source: 'P10–P11',
      description: 'Izolo 15x ≡ y − 11, gjej 15⁻¹ = 7 dhe reduktoje konstanten: D(y) = 7y + 1.',
      state: { op: 'decrypt', input: 'JTUZJKT', params: { a: '15', b: '11', format: 'keep' } },
      expected: 'MELUMTE',
      note: 'Një rresht në P10 shkruan 7y − 1; P11 dhe zëvendësimi numerik mbështesin 7y + 1.',
    },
    {
      id: 'e31',
      title: 'Provimi E3, pyetja 1',
      source: 'E3.1',
      description: 'Deshifro AYVT CEDV ABRV U me a = 11, b = 3 (A–Z ↔ 0–25).',
      state: { op: 'decrypt', input: 'AYVT CEDV ABRV U', params: { a: '11', b: '3', format: 'keep' } },
      expected: 'VJES HTAE VOGE L',
      note: 'Leximi: “Vjeshta e vogël”.',
    },
    {
      id: 'e23',
      title: 'Provimi E2, pyetja 3',
      source: 'E2.3',
      description: 'Deshifro ODXPOZAHSNQ me koeficientët (25, 7).',
      state: { op: 'decrypt', input: 'ODXPOZAHSNQ', params: { a: '25', b: '7', format: 'keep' } },
      expected: 'TEKSTIHAPUR',
    },
    {
      id: 'b-shumemire',
      title: 'Praktika e 12 nëntorit',
      source: 'B',
      description: 'Në bisedë u dha D(y) = 15y + 3; kjo i përgjigjet çelësit (a, b) = (7, 5).',
      state: { op: 'decrypt', input: 'BCPLH LJUH', params: { a: '7', b: '5', format: 'keep' } },
      expected: 'SHUME MIRE',
    },
    {
      id: 'p11-gez',
      title: 'Çelësi i gjetur nga GEZ',
      source: 'P11–P13',
      description: 'Çelësi (11, 1) u nxor nga fillimi i njohur GEZ. Shih skedën “Kriptanaliza” për nxjerrjen.',
      state: { op: 'decrypt', input: 'PTQNBGETRCBC', params: { a: '11', b: '1', format: 'keep' } },
      expected: 'GEZUARFESTAT',
    },
  ],
};

export const vigenereDef: WorkspaceDef = {
  id: 'vigenere',
  operations: ENCRYPT_DECRYPT,
  fields: [
    { name: 'keyword', label: 'Fjala-çelës', kind: 'text', placeholder: 'TRIM', help: 'Të paktën një shkronjë; hapësirat nuk numërohen.' },
    FORMAT_FIELD,
  ],
  defaults: { op: 'encrypt', input: 'EBER', params: { keyword: 'TRIM', format: 'keep' } },
  run(s) {
    const r = vigenere(s.input, { keyword: s.params.keyword ?? '' }, dir(s.op), { preserveFormatting: s.params.format !== 'strip' });
    return {
      output: r.output,
      outputLabel: s.op === 'encrypt' ? 'Teksti i shifruar' : 'Teksti i hapur',
      outputKind: 'text',
      facts: [
        { label: 'Çelësi K', value: normalizeLatin(s.params.keyword ?? '').letters },
        { label: 'Gjatësia L', value: String(normalizeLatin(s.params.keyword ?? '').letters.length) },
      ],
      steps: r.steps,
      notes: r.notes,
      viz: { kind: 'vigenere', rows: r.rows, direction: dir(s.op) },
      reverse: { op: opposite(s.op), input: r.output, params: s.params },
    };
  },
  generate: () => {
    const L = secureRandomInt(4, 7);
    let k = '';
    for (let i = 0; i < L; i++) k += LATIN[secureRandomInt(0, 25)];
    return { keyword: k };
  },
  exercises: [
    {
      id: 'p24-eber',
      title: 'EBER me çelës TRIM',
      source: 'P24',
      description: 'Mbledhje vektorësh: (4, 1, 4, 17) + (19, 17, 8, 12) = (23, 18, 12, 29) ≡ (23, 18, 12, 3).',
      state: { op: 'encrypt', input: 'EBER', params: { keyword: 'TRIM', format: 'keep' } },
      expected: 'XSMD',
    },
    {
      id: 'p24-mali',
      title: 'Detyra e shtëpisë me çelës MALI',
      source: 'P24, B',
      description: 'Ndarja në katërshe ekspozon periudhën: zbrit MALI nga çdo grup.',
      state: { op: 'decrypt', input: 'GSSB DIXX MKTV FECM EAYB', params: { keyword: 'MALI', format: 'keep' } },
      expected: 'USHT RIMP AKIN TERE SANT',
      note: 'Leximi: “Ushtrim pak interesant”.',
    },
    {
      id: 'e21',
      title: 'Provimi E2, pyetja 1',
      source: 'E2.1',
      description: 'FRPV Q VRNGQM me çelës TRENI. Hapësirat nuk e avancojnë çelësin.',
      state: { op: 'decrypt', input: 'FRPV Q VRNGQM', params: { keyword: 'TRENI', format: 'keep' } },
      expected: 'MALI I CAJTIT',
      note: 'Leximi “Mali i Çajtit” shton Ç; alfabeti i ushtrimit prodhon C.',
    },
  ],
};

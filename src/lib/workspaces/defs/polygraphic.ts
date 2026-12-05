/** Workspace definitions for Hill 2×2, Playfair and Vernam. */
import { hill } from '../../cryptography/hill';
import { playfair } from '../../cryptography/playfair';
import { bitsToSymbols, generateVernamKey, lettersToBits, vernam } from '../../cryptography/vernam';
import { LATIN, normalizeLatin } from '../../cryptography/alphabet';
import { gcd, mod } from '../../mathematics/modular';
import { matrixToString } from '../../mathematics/matrix';
import { secureRandomInt } from '../../mathematics/random';
import { cleanBits } from '../../mathematics/bits';
import { groupString } from '../../mathematics/format';
import { MathInputError } from '../../mathematics/trace';
import { parseMatrix } from '../parse';
import { ENCRYPT_DECRYPT, opposite } from '../common';
import type { WorkspaceDef } from '../types';

const dir = (op: string) => (op === 'encrypt' ? 'encrypt' : 'decrypt') as 'encrypt' | 'decrypt';

export const hillDef: WorkspaceDef = {
  id: 'hill',
  operations: ENCRYPT_DECRYPT,
  fields: [
    {
      name: 'matrix',
      label: 'Matrica A',
      kind: 'matrix2',
      help: 'Kërkohet PMP(|A|, 26) = 1. Vektorët janë kolona: A·(x, y)ᵀ.',
    },
  ],
  defaults: { op: 'encrypt', input: 'SUKSESE', params: { matrix: '19 5 21 12' } },
  run(s) {
    const r = hill(s.input, { matrix: parseMatrix(s.params.matrix) }, dir(s.op));
    return {
      output: r.output,
      outputLabel: s.op === 'encrypt' ? 'Teksti i shifruar' : 'Teksti i hapur',
      outputKind: 'text',
      facts: [
        { label: 'A', value: matrixToString(r.A) },
        { label: s.op === 'encrypt' ? 'Teksti i përgatitur' : 'A⁻¹', value: s.op === 'encrypt' ? (r.prepared ?? '') : matrixToString(r.active) },
      ],
      steps: r.steps,
      notes: r.notes,
      viz: { kind: 'hill', A: r.A, active: r.active, direction: dir(s.op), rows: r.rows },
      reverse: { op: opposite(s.op), input: r.output, params: s.params },
    };
  },
  generate: () => {
    for (;;) {
      const m = Array.from({ length: 4 }, () => secureRandomInt(0, 25));
      if (gcd(mod(m[0] * m[3] - m[1] * m[2], 26), 26) === 1) return { matrix: m.join(' ') };
    }
  },
  exercises: [
    {
      id: 'p21-suksese',
      title: 'Shifrimi i SUKSESE',
      source: 'P21',
      description: 'SU KS ES EX: X plotëson shkronjën e fundit. SU = (18, 20)ᵀ → (442, 618) ≡ (0, 20) = AU.',
      state: { op: 'encrypt', input: 'SUKSESE', params: { matrix: '19 5 21 12' } },
      expected: 'AUUKKOJW',
    },
    {
      id: 'p22-gaforrja',
      title: 'Deshifrimi i WSDBBIHB',
      source: 'P22',
      description: '|A| = 519 ≡ 25 ≡ −1, prandaj |A|⁻¹ = 25 dhe A⁻¹ = [[1, 2], [3, 5]].',
      state: { op: 'decrypt', input: 'WSDBBIHB', params: { matrix: '21 2 3 25' } },
      expected: 'GAFORRJA',
    },
    {
      id: 'e12',
      title: 'Provimi E1, pyetja 2',
      source: 'E1.2',
      description: 'CFUDDWAECO me A = [[2, 1], [7, 3]]; |A| = −1.',
      state: { op: 'decrypt', input: 'CFUDDWAECO', params: { matrix: '2 1 7 3' } },
      expected: 'ZEVENDESIM',
    },
    {
      id: 'e22',
      title: 'Provimi E2, pyetja 2',
      source: 'E2.2',
      description: 'GZQEBRUW me A = [[1, 1], [3, 8]]; përcaktori 5.',
      state: { op: 'decrypt', input: 'GZQEBRUW', params: { matrix: '1 1 3 8' } },
      expected: 'PREMTIMI',
    },
    {
      id: 'e33',
      title: 'Provimi E3, pyetja 3',
      source: 'E3.3, B',
      description: 'XKSY EALX me A = [[11, 23], [4, 7]]; |A| = −15 ≡ 11 dhe 11⁻¹ = 19.',
      state: { op: 'decrypt', input: 'XKSY EALX', params: { matrix: '11 23 4 7' } },
      expected: 'PESIMIST',
      note: 'Përputhet me praktikën e 11 nëntorit.',
    },
  ],
};

export const playfairDef: WorkspaceDef = {
  id: 'playfair',
  operations: ENCRYPT_DECRYPT,
  fields: [{ name: 'keyword', label: 'Fjala-çelës', kind: 'text', placeholder: 'KEYWORD', help: 'Shkronjat e përsëritura hiqen; J bashkohet me I.' }],
  defaults: { op: 'encrypt', input: 'SECRET MESSAGE', params: { keyword: 'KEYWORD' } },
  run(s) {
    const r = playfair(s.input, { keyword: s.params.keyword ?? '' }, dir(s.op));
    return {
      output: r.output,
      outputLabel: s.op === 'encrypt' ? 'Teksti i shifruar' : 'Teksti i hapur (teknik)',
      outputKind: 'text',
      facts: [
        { label: 'Çiftet', value: r.pairs.map((p) => p.pair).join(' ') },
        { label: 'Rendi i katrorit', value: r.square.order },
      ],
      steps: r.steps,
      notes: r.notes,
      viz: { kind: 'playfair', grid: r.square.grid, pairs: r.pairs, direction: dir(s.op) },
      reverse: { op: opposite(s.op), input: r.output, params: s.params },
    };
  },
  generate: () => {
    const L = secureRandomInt(6, 9);
    let k = '';
    for (let i = 0; i < L; i++) k += LATIN[secureRandomInt(0, 25)];
    return { keyword: k };
  },
  exercises: [
    {
      id: 'p06-secret',
      title: 'SECRET MESSAGE me KEYWORD',
      source: 'P06',
      description: 'Çiftet SE CR ET ME SX SA GE: SS ndahet me X. Për SE, S(4,5) dhe E(1,2) formojnë drejtkëndësh.',
      state: { op: 'encrypt', input: 'SECRET MESSAGE', params: { keyword: 'KEYWORD' } },
      expected: 'NORDKUNKQZPCND',
    },
    {
      id: 'p01-algebra',
      title: 'GH me katrorin ALGEBRA',
      source: 'P01',
      description: 'GH → BD, ndërsa HG → DB: renditja brenda çiftit ndryshon rezultatin.',
      state: { op: 'encrypt', input: 'GH', params: { keyword: 'ALGEBRA' } },
      expected: 'BD',
    },
    {
      id: 'e11',
      title: 'Provimi E1, pyetja 1',
      source: 'E1.1',
      description: 'Çelësi “Shifra Playfair”. Grupi i pestë lexohet QOHW në fotografi (K02 shkruan QOHH).',
      state: { op: 'decrypt', input: 'LOOS EHTZ SCSH PDKO QOHW KODO NPCI INCG QZ', params: { keyword: 'Shifra Playfair' } },
      expected: 'IEMIDIKTUARSHPETONIVETENDHESHOKETX',
      note: 'I në fillim mund të lexohet J sipas I/J; X fundore mund të jetë mbushje. Rezultati teknik i ruan të dyja.',
    },
    {
      id: 'e32',
      title: 'Provimi E3, pyetja 2',
      source: 'E3.2, B',
      description: 'Çelësi SANITARI → SANITR. Për ER, në rreshtin e dytë: E → D dhe R → E.',
      state: { op: 'decrypt', input: 'ERYT SHDL STQS YNNF ELQG', params: { keyword: 'SANITARI' } },
      expected: 'DEZINFEKTIMIXISHTEOK',
      note: 'Leximi “Dezinfektimi ishte OK” heq një X të mundshme midis dy I-ve.',
    },
  ],
};

function vernamInputBits(s: { op: string; input: string; params: Record<string, string> }): { bits: string; notes: string[] } {
  if (s.op === 'encrypt' && s.params.format === 'text') {
    const n = normalizeLatin(s.input);
    if (!n.letters) throw new MathInputError('Mesazhi nuk ka shkronja A–Z.');
    return { bits: lettersToBits(n.letters), notes: [...n.notes, 'Çdo shkronjë kodohet me 5 bitë: A = 00000, …, Z = 11001.'] };
  }
  return { bits: cleanBits(s.input), notes: [] };
}

export const vernamDef: WorkspaceDef = {
  id: 'vernam',
  operations: [
    { id: 'encrypt', label: 'Shifro', inputLabel: 'Mesazhi m', inputKind: 'text', inputPlaceholder: '11011 ose tekst' },
    { id: 'decrypt', label: 'Deshifro', inputLabel: 'Teksti i shifruar C (bitë)', inputKind: 'bits', inputPlaceholder: '10110' },
  ],
  fields: [
    {
      name: 'format',
      label: 'Mesazhi jepet si',
      kind: 'select',
      ops: ['encrypt'],
      options: [
        { value: 'bits', label: 'Bitë' },
        { value: 'text', label: 'Tekst A–Z (5 bitë për shkronjë)' },
      ],
    },
    { name: 'key', label: 'Çelësi k (bitë)', kind: 'bits', placeholder: '01101', help: 'Gjatësi e barabartë me mesazhin. “Gjenero” përdor crypto.getRandomValues.' },
  ],
  defaults: { op: 'decrypt', input: '10110', params: { format: 'bits', key: '01101' } },
  run(s) {
    const inp = vernamInputBits(s);
    const r = vernam(inp.bits, s.params.key ?? '', dir(s.op));
    const symbols = r.output.length % 5 === 0 ? bitsToSymbols(r.output).join('') : '';
    return {
      output: groupString(r.output, 5),
      outputLabel: s.op === 'encrypt' ? 'Teksti i shifruar C' : 'Mesazhi m',
      outputKind: 'bits',
      facts: [
        { label: 'Gjatësia', value: `${r.output.length} bitë` },
        ...(symbols ? [{ label: 'Grupet me 5 bitë (A = 0)', value: symbols }] : []),
      ],
      steps: r.steps,
      notes: [...inp.notes, ...r.notes],
      viz: {
        kind: 'vernam',
        rows: r.rows,
        direction: dir(s.op),
        inputLabel: s.op === 'encrypt' ? 'm' : 'C',
        outputLabel: s.op === 'encrypt' ? 'C' : 'm',
      },
      reverse: { op: opposite(s.op), input: r.output, params: { ...s.params, format: 'bits' } },
    };
  },
  generate: (s) => {
    let len = 5;
    try {
      len = Math.max(1, vernamInputBits(s).bits.length);
    } catch {
      /* keep default length */
    }
    return { key: generateVernamKey(len) };
  },
  exercises: [
    {
      id: 'b-12-nov',
      title: 'Ushtrimi i 12 nëntorit',
      source: 'B',
      description: 'C = 10110, K = 01101. Përgjigjja e rikuperuar e studentit ishte 11011.',
      state: { op: 'decrypt', input: '10110', params: { format: 'bits', key: '01101' } },
      expected: '11011',
    },
    {
      id: 'b-13-nov-o',
      title: 'Blloku O (13 nëntor)',
      source: 'B',
      description: '10111 ⊕ 11001 = 01110 = 14 = O.',
      state: { op: 'decrypt', input: '10111', params: { format: 'bits', key: '11001' } },
      expected: '01110',
    },
    {
      id: 'b-13-nov-n',
      title: 'Blloku N (13 nëntor)',
      source: 'B',
      description: '00101 ⊕ 01000 = 01101 = 13 = N.',
      state: { op: 'decrypt', input: '00101', params: { format: 'bits', key: '01000' } },
      expected: '01101',
    },
  ],
};

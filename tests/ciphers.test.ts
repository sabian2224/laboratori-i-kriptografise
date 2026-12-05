/**
 * Acceptance vectors from the Knowledge Base (p.27 and the method sheets).
 */
import { describe, expect, it } from 'vitest';
import { caesar, caesarAllShifts } from '@/lib/cryptography/caesar';
import { affine, affineRecoverKey, allAffineKeys, pairsFromStrings } from '@/lib/cryptography/affine';
import { hill, hillRecoverKey } from '@/lib/cryptography/hill';
import { buildSquare, playfair, preparePairs } from '@/lib/cryptography/playfair';
import { vigenere } from '@/lib/cryptography/vigenere';
import { vernam, lettersToBits, bitsToSymbols } from '@/lib/cryptography/vernam';
import { pohligHellman } from '@/lib/cryptography/pohlig-hellman';
import { rsa, rsaKey } from '@/lib/cryptography/rsa';
import { rabin } from '@/lib/cryptography/rabin';
import { knapsack, knapsackPrivate, generateKnapsackKey } from '@/lib/cryptography/knapsack';
import { shamirCreate, shamirReconstruct } from '@/lib/cryptography/shamir';
import { elgamalDecrypt, elgamalEncrypt, validateElGamal } from '@/lib/cryptography/elgamal';
import { normalizeLatin } from '@/lib/cryptography/alphabet';

const strip = (s: string) => s.replace(/\s/g, '');

describe('Cezari (P01–P02, P07)', () => {
  it('ROMA ↔ URPD me k = 3', () => {
    expect(caesar('ROMA', { k: 3 }, 'encrypt').output).toBe('URPD');
    expect(caesar('URPD', { k: 3 }, 'decrypt').output).toBe('ROMA');
  });
  it('P07: WOODS SXQSX ZKBSC me k = 10, duke ruajtur dy I-të', () => {
    const r = caesar('WOODS SXQSX ZKBSC', { k: 10 }, 'decrypt');
    expect(r.output).toBe('MEETI INGIN PARIS');
    expect(strip(r.output)).toBe('MEETIINGINPARIS');
    expect(r.rows[0]).toMatchObject({ input: 'W', x: 22, reduced: 12, output: 'M' });
  });
  it('kufijtë: Z→A, Z→C, hyrja bosh, k = 26', () => {
    expect(caesar('Z', { k: 1 }, 'encrypt').output).toBe('A');
    expect(caesar('Z', { k: 3 }, 'encrypt').output).toBe('C');
    expect(caesar('C', { k: 3 }, 'decrypt').output).toBe('Z');
    expect(caesar('', { k: 3 }, 'encrypt').output).toBe('');
    expect(caesar('ROMA', { k: 26 }, 'encrypt').output).toBe('ROMA');
    expect(caesar('ROMA', { k: -23 }, 'encrypt').output).toBe('URPD');
  });
  it('analiza me forcë brutale përmban hyrjen', () => {
    expect(caesarAllShifts('URPD')[3].text).toBe('ROMA');
  });
});

describe('Afine (P03–P14, E2.3, E3.1)', () => {
  it('P10–P11: JTUZJKT me (15, 11) → MELUMTE dhe D(y) = 7y + 1', () => {
    const r = affine('JTUZJKT', { a: 15, b: 11 }, 'decrypt');
    expect(r.output).toBe('MELUMTE');
    expect(r.aInv).toBe(7);
    expect(r.constant).toBe(1);
    expect(affine('M', { a: 15, b: 11 }, 'encrypt').output).toBe('J');
  });
  it('E3.1: AYVT CEDV ABRV U me (11, 3) → VJESHTAEVOGEL', () => {
    expect(strip(affine('AYVT CEDV ABRV U', { a: 11, b: 3 }, 'decrypt').output)).toBe('VJESHTAEVOGEL');
  });
  it('E2.3: ODXPOZAHSNQ me (25, 7) → TEKSTIHAPUR', () => {
    expect(affine('ODXPOZAHSNQ', { a: 25, b: 7 }, 'decrypt').output).toBe('TEKSTIHAPUR');
  });
  it('B: BCPLH LJUH me D(y) = 15y + 3 (çelësi (7, 5)) → SHUMEMIRE', () => {
    const r = affine('BCPLH LJUH', { a: 7, b: 5 }, 'decrypt');
    expect(strip(r.output)).toBe('SHUMEMIRE');
    expect([r.aInv, r.constant]).toEqual([15, 3]);
  });
  it('refuzon çelësat jo të kthyeshëm (2,1) dhe (13,2)', () => {
    expect(() => affine('AN', { a: 2, b: 1 }, 'encrypt')).toThrow(/PMP|njësi/);
    expect(() => affine('AN', { a: 13, b: 2 }, 'encrypt')).toThrow();
  });
  it('(1, 0) është identitet dhe ka 312 çelësa', () => {
    expect(affine('ROMA', { a: 1, b: 0 }, 'encrypt').output).toBe('ROMA');
    expect(allAffineKeys()).toHaveLength(312);
  });
  it('P11–P14: gjen çelësin nga GEZ dhe përjashton a = 24', () => {
    const rec = affineRecoverKey(pairsFromStrings('GEZ', 'PTQ'));
    expect(rec.keys).toEqual([{ a: 11, b: 1 }]);
    expect(rec.unique).toBe(true);
    const c24 = rec.candidates.find((c) => c.a === 24);
    expect(c24?.valid).toBe(false);
    expect(c24?.reason).toContain('601');
    expect(affine('PTQNBGETRCBC', { a: 11, b: 1 }, 'decrypt').output).toBe('GEZUARFESTAT');
  });
  it('dy çifte të njëjta nuk japin çelës unik', () => {
    expect(() => affineRecoverKey([{ x: 6, y: 15 }, { x: 6, y: 15 }])).toThrow();
  });
});

describe('Hill 2×2 (P19–P22, E1.2, E2.2, E3.3)', () => {
  it('P21: SUKSESE → AUUKKOJW me X shtesë', () => {
    const r = hill('SUKSESE', { matrix: [[19, 5], [21, 12]] }, 'encrypt');
    expect(r.output).toBe('AUUKKOJW');
    expect(r.prepared).toBe('SUKSESEX');
    expect(r.padded).toBe(1);
    expect(r.rows[0]).toMatchObject({ column: [18, 20], raw: [442, 618], reduced: [0, 20] });
    const back = hill('AUUKKOJW', { matrix: [[19, 5], [21, 12]] }, 'decrypt');
    expect(back.output).toBe('SUKSESEX');
    expect(back.active).toEqual([[2, 23], [3, 1]]);
    expect(back.rows[0].raw).toEqual([460, 20]);
  });
  it('P22: WSDBBIHB → GAFORRJA', () => {
    const r = hill('WSDBBIHB', { matrix: [[21, 2], [3, 25]] }, 'decrypt');
    expect(r.output).toBe('GAFORRJA');
    expect(r.active).toEqual([[1, 2], [3, 5]]);
    expect(r.rows[0].raw).toEqual([58, 156]);
  });
  it('E1.2: CFUDDWAECO → ZEVENDESIM', () => {
    const r = hill('CFUDDWAECO', { matrix: [[2, 1], [7, 3]] }, 'decrypt');
    expect(r.output).toBe('ZEVENDESIM');
    expect(r.active).toEqual([[23, 1], [7, 24]]);
  });
  it('E2.2: GZQEBRUW → PREMTIMI', () => {
    expect(hill('GZQEBRUW', { matrix: [[1, 1], [3, 8]] }, 'decrypt').output).toBe('PREMTIMI');
  });
  it('E3.3: XKSY EALX → PESIMIST', () => {
    const r = hill('XKSY EALX', { matrix: [[11, 23], [4, 7]] }, 'decrypt');
    expect(r.output).toBe('PESIMIST');
    expect(r.active).toEqual([[3, 5], [2, 1]]);
    expect(r.rows.map((x) => x.column)).toEqual([[23, 10], [18, 24], [4, 0], [11, 23]]);
    expect(r.rows[0].raw).toEqual([119, 56]);
  });
  it('refuzon matricën me përcaktor 13 dhe tekstin tek', () => {
    expect(() => hill('AB', { matrix: [[1, 0], [0, 13]] }, 'encrypt')).toThrow(/PMP|kthyeshme/);
    expect(() => hill('A', { matrix: [[2, 3], [1, 4]] }, 'decrypt')).toThrow(/çift/);
  });
  it('[A] sulmi me tekst të njohur rindërton matricën', () => {
    const A: [[number, number], [number, number]] = [[19, 5], [21, 12]];
    const c = hill('HELPME', { matrix: A }, 'encrypt').output;
    expect(hillRecoverKey('HELPME', c).A).toEqual(A);
  });
  it('[A] SUKSESEX nuk mjafton: çdo matricë kolonash ka përcaktor çift', () => {
    expect(() => hillRecoverKey('SUKSESEX', 'AUUKKOJW')).toThrow(/kthyeshme/);
  });
});

describe('Playfair (P01, P06, E1.1, E3.2)', () => {
  it('katrori KEYWORD', () => {
    expect(buildSquare('KEYWORD').grid.map((r) => r.join(''))).toEqual(['KEYWO', 'RDABC', 'FGHIL', 'MNPQS', 'TUVXZ']);
  });
  it('P06: SECRET MESSAGE → SE CR ET ME SX SA GE → NORDKUNKQZPCND', () => {
    expect(preparePairs('SECRETMESSAGE').pairs).toEqual(['SE', 'CR', 'ET', 'ME', 'SX', 'SA', 'GE']);
    const r = playfair('SECRET MESSAGE', { keyword: 'KEYWORD' }, 'encrypt');
    expect(r.output).toBe('NORDKUNKQZPCND');
    expect(playfair('YC', { keyword: 'KEYWORD' }, 'encrypt').output).toBe('OA');
    expect(playfair('NORDKUNKQZPCND', { keyword: 'KEYWORD' }, 'decrypt').output).toBe('SECRETMESXSAGE');
  });
  it('P01: katrori ALGEBRA, GH → BD dhe HG → DB', () => {
    expect(playfair('GH', { keyword: 'ALGEBRA' }, 'encrypt').output).toBe('BD');
    expect(playfair('HG', { keyword: 'ALGEBRA' }, 'encrypt').output).toBe('DB');
  });
  it('E1.1: çelësi “Shifra Playfair” (fotografia jep QOHW)', () => {
    expect(buildSquare('Shifra Playfair').grid.map((r) => r.join(''))).toEqual(['SHIFR', 'APLYB', 'CDEGK', 'MNOQT', 'UVWXZ']);
    const r = playfair('LOOS EHTZ SCSH PDKO QOHW KODO NPCI INCG QZ', { keyword: 'Shifra Playfair' }, 'decrypt');
    expect(r.output).toBe('IEMIDIKTUARSHPETONIVETENDHESHOKETX');
  });
  it('E3.2: SANITARI → DEZINFEKTIMIXISHTEOK', () => {
    expect(buildSquare('SANITARI').order).toBe('SANITRBCDEFGHKLMOPQUVWXYZ');
    const r = playfair('ERYT SHDL STQS YNNF ELQG', { keyword: 'Sanitari' }, 'decrypt');
    expect(r.output).toBe('DEZINFEKTIMIXISHTEOK');
    expect(r.pairs[0]).toMatchObject({ pair: 'ER', rule: 'rresht', output: 'DE' });
  });
  it('gabime: tekst i shifruar tek, çift me shkronja të njëjta, mbushës alternativ', () => {
    expect(() => playfair('ABC', { keyword: 'KEYWORD' }, 'decrypt')).toThrow(/çift/);
    expect(() => playfair('AABB', { keyword: 'KEYWORD' }, 'decrypt')).toThrow();
    expect(preparePairs('XX').pairs).toEqual(['XQ', 'XQ']);
    expect(preparePairs('ABX').pairs).toEqual(['AB', 'XQ']);
    expect(playfair('JOKE', { keyword: 'KEYWORD' }, 'encrypt').prepared).toBe('IOKE');
  });
});

describe('Vigenère (P24, E2.1)', () => {
  it('EBER me TRIM ↔ XSMD', () => {
    const r = vigenere('EBER', { keyword: 'TRIM' }, 'encrypt');
    expect(r.output).toBe('XSMD');
    expect(r.rows.map((x) => x.raw)).toEqual([23, 18, 12, 29]);
    expect(vigenere('XSMD', { keyword: 'TRIM' }, 'decrypt').output).toBe('EBER');
  });
  it('detyra MALI → USHTRIMPAKINTERESANT', () => {
    expect(strip(vigenere('GSSB DIXX MKTV FECM EAYB', { keyword: 'MALI' }, 'decrypt').output)).toBe('USHTRIMPAKINTERESANT');
  });
  it('E2.1: hapësirat nuk e avancojnë çelësin TRENI', () => {
    const r = vigenere('FRPV Q VRNGQM', { keyword: 'TRENI' }, 'decrypt');
    expect(strip(r.output)).toBe('MALIICAJTIT');
    expect(r.keyStream.replace(/ /g, '')).toBe('TRENITRENIT');
  });
  it('çelësi bosh jep gabim; një shkronjë sillet si Cezar', () => {
    expect(() => vigenere('ABC', { keyword: '' }, 'encrypt')).toThrow(/shkronjë/);
    expect(vigenere('ROMA', { keyword: 'D' }, 'encrypt').output).toBe('URPD');
  });
});

describe('Vernam (P24, praktika B)', () => {
  it('10110 ⊕ 01101 = 11011 dhe kthimi', () => {
    expect(vernam('10110', '01101', 'decrypt').output).toBe('11011');
    expect(vernam('11011', '01101', 'encrypt').output).toBe('10110');
  });
  it('blloqet me 5 bitë të 13 nëntorit', () => {
    expect(bitsToSymbols(vernam('10111', '11001', 'decrypt').output)).toEqual(['O']);
    expect(bitsToSymbols(vernam('00101', '01000', 'decrypt').output)).toEqual(['N']);
    expect(lettersToBits('ON')).toBe('0111001101');
  });
  it('ruan zerot dhe refuzon gjatësi të ndryshme ose simbole jo-bit', () => {
    expect(vernam('001', '001', 'encrypt').output).toBe('000');
    expect(() => vernam('001', '01', 'encrypt')).toThrow(/gjatësi/);
    expect(() => vernam('0120', '0110', 'encrypt')).toThrow(/0 dhe 1/);
  });
});

describe('Pohlig–Hellman (P15–P18, E1.3, B)', () => {
  it('P16: PO me p = 31, e = 7 → (23, 19) dhe d = 13', () => {
    const r = pohligHellman('PO', { p: 31n, e: 7n }, 'encrypt', { mode: 'text' });
    expect(r.output).toEqual([23n, 19n]);
    expect(r.d).toBe(13n);
    const back = pohligHellman('23, 19', { p: 31n, e: 7n }, 'decrypt', { mode: 'numbers' });
    expect(back.text).toBe('PO');
  });
  it('E1.3: p = 109, e = 97 → d = 49, DOSJE', () => {
    const r = pohligHellman('5, 96, 70, 25, 34', { p: 109n, e: 97n }, 'decrypt', { mode: 'numbers' });
    expect(r.d).toBe(49n);
    expect(r.output).toEqual([3n, 14n, 18n, 9n, 4n]);
    expect(r.text).toBe('DOSJE');
  });
  it('P18: p = 67, e = 7 → d = 19 dhe 38¹⁹ ≡ 38', () => {
    const r = pohligHellman('38', { p: 67n, e: 7n }, 'decrypt', { mode: 'numbers' });
    expect(r.d).toBe(19n);
    expect(r.output).toEqual([38n]);
    expect(r.text).toBeNull();
  });
  it('profili A = 1 i praktikës: MALI dhe LIBRI', () => {
    expect(pohligHellman('4,1,18,8', { p: 23n, e: 5n }, 'decrypt', { mode: 'numbers', base: 1 }).text).toBe('MALI');
    expect(pohligHellman('24,10,4,9,10', { p: 31n, e: 7n }, 'decrypt', { mode: 'numbers', base: 1 }).text).toBe('LIBRI');
  });
  it('p = 107, e = 78 dështon sepse PMP(78, 106) = 2', () => {
    expect(() => pohligHellman('1', { p: 107n, e: 78n }, 'encrypt', { mode: 'numbers' })).toThrow(/invers/);
  });
  it('refuzon bllokun ≥ p dhe p jo të thjeshtë', () => {
    expect(() => pohligHellman('40', { p: 31n, e: 7n }, 'encrypt', { mode: 'numbers' })).toThrow(/domenit/);
    expect(() => pohligHellman('1', { p: 33n, e: 7n }, 'encrypt', { mode: 'numbers' })).toThrow(/thjeshtë/);
  });
});

describe('RSA aritmetik (E1.5, E2.5, E3.4)', () => {
  it('E3.4: 1073 = 29·37, d = 13, m = 123, s = 460', () => {
    const k = rsaKey({ n: 1073n, e: 853n });
    expect([k.p, k.q, k.phi, k.d]).toEqual([29n, 37n, 1008n, 13n]);
    expect(rsa('83', { n: 1073n, e: 853n }, 'decrypt', { mode: 'numbers' }).output).toEqual([123n]);
    expect(rsa('123', { n: 1073n, e: 853n }, 'encrypt', { mode: 'numbers' }).output).toEqual([83n]);
    expect(rsa('123', { n: 1073n, e: 853n }, 'sign', { mode: 'numbers' }).output).toEqual([460n]);
    const v = rsa('460', { n: 1073n, e: 853n }, 'verify', { mode: 'numbers', expected: '123' });
    expect(v.output).toEqual([123n]);
    expect(v.verified).toEqual([true]);
    expect(rsa('460', { n: 1073n, e: 853n }, 'verify', { mode: 'numbers', expected: '124' }).verified).toEqual([false]);
  });
  it('E1.5: 989 = 23·43, C = 953 → m = 222', () => {
    const r = rsa('953', { n: 989n, e: 853n }, 'decrypt', { mode: 'numbers' });
    expect(r.key?.d).toBe(13n);
    expect(r.output).toEqual([222n]);
  });
  it('ruan m = 0 dhe m = 1; refuzon e pa invers dhe faktor të përsëritur', () => {
    expect(rsa('0, 1', { n: 1073n, e: 853n }, 'encrypt', { mode: 'numbers' }).output).toEqual([0n, 1n]);
    expect(() => rsaKey({ n: 1073n, e: 6n })).toThrow(/PMP|invers/);
    expect(() => rsaKey({ n: 49n, e: 5n, p: 7n, q: 7n })).toThrow(/ndryshëm/);
  });
});

describe('Rabin (E1.4, E2.4, E3.5)', () => {
  const roots = (n: bigint, C: string) => rabin(C, { n }, 'decrypt', { mode: 'numbers' }).output[0];
  it('E3.5: n = 209, C = 82 → {62, 81, 128, 147}', () => {
    const r = rabin('82', { n: 209n }, 'decrypt', { mode: 'numbers' });
    expect(r.output[0]).toEqual([62n, 81n, 128n, 147n]);
    expect([r.p, r.q]).toEqual([11n, 19n]);
  });
  it('E1.4 dhe E2.4', () => {
    expect(roots(209n, '9')).toEqual([3n, 41n, 168n, 206n]);
    expect(roots(437n, '370')).toEqual([41n, 212n, 225n, 396n]);
  });
  it('C = 0 → {0}; C = 2 → bashkësi boshe', () => {
    expect(roots(209n, '0')).toEqual([0n]);
    expect(roots(209n, '2')).toEqual([]);
  });
  it('shifrimi dhe anëtarësia', () => {
    const c = rabin('62', { n: 209n }, 'encrypt', { mode: 'numbers' }).output[0][0];
    expect(c).toBe(82n);
    expect(roots(209n, String(c))).toContain(62n);
  });
  it('refuzon p jo ≡ 3 (mod 4)', () => {
    expect(() => rabin('4', { n: 65n }, 'decrypt', { mode: 'numbers' })).toThrow(/3 \(mod 4\)/);
  });
});

describe('Çanta e shpinës (E1.6, E2.6, E3.6)', () => {
  it('E1.6 → IKU! me W të rindërtuar', () => {
    const key = { Y: [1381n, 381n, 1262n, 2024n, 1167n, 715n, 1192n, 3n, 6n, 12n], q: 2381n, k: 1881n };
    const p = knapsackPrivate(key);
    expect(p.h).toBe(100n);
    expect(p.W).toEqual([2n, 4n, 7n, 15n, 31n, 70n, 150n, 300n, 600n, 1200n]);
    expect(knapsack('1579, 2172', key, 'decrypt').output).toBe('IKU!');
    expect(knapsack('IKU!', key, 'encrypt').numbers).toEqual([1579n, 2172n]);
  });
  it('E2.6 → TOPI', () => {
    const key = { Y: [77n, 231n, 385n, 770n, 257n, 514n, 1028n, 773n, 263n, 526n], q: 1283n, k: 77n };
    expect(knapsackPrivate(key).h).toBe(50n);
    expect(knapsack('602, 105', key, 'decrypt').output).toBe('TOPI');
  });
  it('E3.6 (lexim (732, 290)) → MOS!', () => {
    const key = { Y: [1585n, 1577n, 1553n, 1505n, 1401n, 1201n, 801n, 1n, 2n, 4n], q: 1601n, k: 1593n };
    expect(knapsack('732, 290', key, 'decrypt').output).toBe('MOS!');
  });
  it('çelës i rastësishëm bën rrugë vajtje-ardhje', () => {
    const k = generateKnapsackKey();
    const c = knapsack('PROVA!', k, 'encrypt');
    expect(knapsack(c.output, k, 'decrypt').output).toBe('PROVA!');
  });
});

describe('Shamir (E1.7, E2.7)', () => {
  it('E1.7: sekretet 7 dhe 11, prodhimi 15', () => {
    const g1 = shamirReconstruct([{ x: 2n, y: 5n }, { x: 3n, y: 4n }, { x: 4n, y: 3n }], 31n, 2);
    expect(g1.secret).toBe(7n);
    expect(g1.consistency.every((c) => c.ok)).toBe(true);
    const g2 = shamirReconstruct([{ x: 2n, y: 6n }, { x: 3n, y: 16n }, { x: 4n, y: 24n }], 31n, 3);
    expect(g2.secret).toBe(11n);
    expect((g1.secret * g2.secret) % 31n).toBe(15n);
  });
  it('E2.7: sekretet 6 dhe 11, prodhimi 4', () => {
    const xs = [2n, 3n, 4n, 5n, 6n, 7n];
    const g1 = shamirReconstruct(xs.map((x, i) => ({ x, y: [16n, 21n, 26n, 0n, 5n, 10n][i] })), 31n, 2);
    const g2 = shamirReconstruct(xs.map((x, i) => ({ x, y: [29n, 29n, 23n, 11n, 24n, 0n][i] })), 31n, 3);
    expect([g1.secret, g2.secret]).toEqual([6n, 11n]);
    expect(g1.consistency.every((c) => c.ok) && g2.consistency.every((c) => c.ok)).toBe(true);
    expect((g1.secret * g2.secret) % 31n).toBe(4n);
  });
  it('krijimi me f(x) = 7 − x jep f(2) = 5, f(3) = 4', () => {
    const c = shamirCreate(7n, 31n, 2, [2n, 3n], [-1n]);
    expect(c.shares).toEqual([{ x: 2n, y: 5n }, { x: 3n, y: 4n }]);
  });
  it('gabime: x i dyfishuar, më pak se t pjesë, pikë kundërshtuese', () => {
    expect(() => shamirReconstruct([{ x: 2n, y: 5n }, { x: 2n, y: 5n }], 31n, 2)).toThrow();
    expect(() => shamirReconstruct([{ x: 2n, y: 5n }], 31n, 2)).toThrow(/papërcaktuar/);
    const r = shamirReconstruct([{ x: 2n, y: 5n }, { x: 3n, y: 4n }, { x: 4n, y: 9n }], 31n, 2);
    expect(r.consistency[0].ok).toBe(false);
  });
});

describe('ElGamal (E4.5, lexim me rezervë)', () => {
  const params = { q: 71n, g: 7n, a: 45n };
  it('y = 26, C = (59, 42), kthimi 12', () => {
    expect(validateElGamal(params).y).toBe(26n);
    const e = elgamalEncrypt([12n], params, [3n]);
    expect(e.ciphers).toEqual([{ c1: 59n, c2: 42n }]);
    expect(elgamalDecrypt(e.ciphers, params).messages).toEqual([12n]);
  });
  it('refuzon C₁ = 0 dhe g që s’është gjenerues', () => {
    expect(() => elgamalDecrypt([{ c1: 0n, c2: 42n }], params)).toThrow();
    expect(() => validateElGamal({ q: 71n, g: 1n, a: 45n })).toThrow();
    expect(() => validateElGamal({ q: 71n, g: 5n, a: 45n })).toThrow(/gjenerues/); // 5 has order 5 mod 71
  });
  it('paralajmëron kur ripërdoret k', () => {
    expect(elgamalEncrypt([12n, 13n], params, [3n, 3n]).notes[0]).toMatch(/i njëjti k/);
  });
});

describe('normalizimi i alfabetit', () => {
  it('raporton Ç→C dhe Ë→E dhe heq simbolet', () => {
    const n = normalizeLatin('Çelës për ëndërr!');
    expect(n.letters).toBe('CELESPERENDERR');
    expect(n.replacements.map((r) => r.from)).toEqual(['Ç', 'Ë']);
    expect(n.removed).toBe(3);
  });
});

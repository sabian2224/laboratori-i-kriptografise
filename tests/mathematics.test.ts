import { describe, expect, it } from 'vitest';
import {
  euclidTrace,
  gcd,
  mod,
  modInverse,
  modInverseTraced,
  solveLinearCongruence,
  eulerPhi,
} from '@/lib/mathematics/modular';
import { modPow, modPowTrace } from '@/lib/mathematics/modpow';
import { det2, det3, inverse2, isInvertibleMod, mulMatrix2 } from '@/lib/mathematics/matrix';
import { factorize, isPerfectSquare, isPrime, isqrt } from '@/lib/mathematics/primes';
import { crtPair, fermatFactor, lagrangeAtZero, sqrtModPrime3mod4 } from '@/lib/mathematics/number-theory';
import { xorBits, toBits } from '@/lib/mathematics/bits';
import { secureRandomInt, secureRandomBigInt, seededRandom } from '@/lib/mathematics/random';
import { isMathInputError } from '@/lib/mathematics/trace';

describe('mbetjet dhe kongruencat (P02, P07–P09, P12)', () => {
  it('jep mbetjen jonegative', () => {
    expect(mod(55, 26)).toBe(3);
    expect(mod(104, 26)).toBe(0);
    expect(mod(1123, 12)).toBe(7);
    expect(mod(-3, 26)).toBe(23);
    expect(mod(-57, 26)).toBe(21);
  });

  it('zgjidh ekuacionet lineare të fletores', () => {
    expect(solveLinearCongruence(3, 18 - 5, 26).solutions).toEqual([13]); // 18 ≡ 3x + 5
    expect(solveLinearCongruence(5, 12 - 3, 19).solutions).toEqual([17]); // P09 "nga Gemini"
    expect(solveLinearCongruence(7, 13 - 4, 11).solutions).toEqual([6]);
  });

  it('jep të gjithë kandidatët kur koeficienti s’ka invers (P12)', () => {
    const r = solveLinearCongruence(2, 22, 26);
    expect(r.g).toBe(2);
    expect(r.solutions).toEqual([11, 24]);
    expect(solveLinearCongruence(2, 3, 26).solutions).toEqual([]);
  });
});

describe('Euklidi, Bézout dhe inversi (P04, P13–P16, P23)', () => {
  it('rindërton 1 = 2·18 − 5·7 me zëvendësim mbrapsht', () => {
    const t = euclidTrace(7, 18);
    expect(t.gcd).toBe(1n);
    expect(t.divisions.map((d) => [d.A, d.q, d.B, d.r])).toEqual([
      [18n, 2n, 7n, 4n],
      [7n, 1n, 4n, 3n],
      [4n, 1n, 3n, 1n],
      [3n, 3n, 1n, 0n],
    ]);
    expect(t.xM).toBe(2n);
    expect(t.xA).toBe(-5n);
    expect(t.inverse).toBe(13n);
    expect(t.substitution[0]).toBe('1 = 4 − 3');
    expect(t.substitution.at(-1)).toBe('  = 2·18 − 5·7');
    expect(t.substitution).toContain('  = 2·4 − 7');
  });

  it('gjen inverset e kontrollit', () => {
    expect(modInverse(5, 26)).toBe(21);
    expect(modInverse(11, 26)).toBe(19);
    expect(modInverse(7, 30)).toBe(13);
    expect(modInverse(15, 26)).toBe(7);
    expect(modInverse(3, 26)).toBe(9);
    expect(modInverse(97, 108)).toBe(49);
    expect(modInverse(853, 1008)).toBe(13);
  });

  it('raporton mungesën e inversit me PMP si dëshmi', () => {
    expect(gcd(22, 6)).toBe(2);
    expect(modInverse(6, 22)).toBeNull();
    try {
      modInverseTraced(78, 106, 'e');
      expect.unreachable();
    } catch (e) {
      expect(isMathInputError(e)).toBe(true);
      expect((e as { evidence?: string }).evidence).toBe('PMP(78, 106) = 2');
    }
  });

  it('trajton rastet kufitare', () => {
    expect(euclidTrace(1, 26).inverse).toBe(1n);
    expect(euclidTrace(0, 26).gcd).toBe(26n);
    expect(euclidTrace(27, 26).inverse).toBe(1n);
    expect(() => euclidTrace(3, 1)).toThrow();
    expect(eulerPhi(26)).toBe(12);
  });
});

describe('fuqizimi modular (P15–P18)', () => {
  it('ndjek skanimin majtas-djathtas të P17 për 23¹³ mod 31', () => {
    const t = modPowTrace(23, 13, 31);
    expect(t.binary).toBe('1101');
    expect(t.rows.map((r) => [r.bit, r.before, r.squared, r.after])).toEqual([
      [1, 1n, 1n, 23n],
      [1, 23n, 2n, 15n],
      [0, 15n, 8n, 8n],
      [1, 8n, 2n, 15n],
    ]);
    expect(t.result).toBe(15n);
    expect(t.halvings.map((h) => h.bit)).toEqual([1, 0, 1, 1]);
  });

  it('përputhet me kontrollin e pavarur dhe me Fermat-in', () => {
    expect(modPow(2n, 6n, 7n)).toBe(1n);
    expect(modPow(38n, 19n, 67n)).toBe(38n);
    expect(modPow(5n, 0n, 7n)).toBe(1n);
    expect(modPowTrace(5, 0, 7).result).toBe(1n);
    expect(modPow(123n, 13n, 1073n)).toBe(460n);
  });
});

describe('matricat (P19–P22)', () => {
  it('llogarit inversin e P20', () => {
    const r = inverse2([[2, 3], [1, 4]], 26);
    expect(r.detMod).toBe(5);
    expect(r.detInverse).toBe(21);
    expect(r.inverse).toEqual([[6, 15], [5, 16]]);
    expect(mulMatrix2([[2, 3], [1, 4]], r.inverse)).toEqual([[27, 78], [26, 79]]);
  });

  it('përcaktori 3×3 i P20 jep −2 ≡ 24 dhe matrica s’kthehet', () => {
    const d = det3([[1, 1, 2], [3, 1, 0], [-2, 0, 3]]);
    expect(d).toBe(-2);
    expect(mod(d, 26)).toBe(24);
    expect(gcd(24, 26)).toBe(2);
  });

  it('refuzon përcaktorin 13 edhe pse është tek', () => {
    expect(det2([[1, 0], [0, 13]])).toBe(13);
    expect(isInvertibleMod([[1, 0], [0, 13]])).toBe(false);
    expect(() => inverse2([[1, 0], [0, 13]])).toThrow(/nuk ka invers/);
  });
});

describe('teoria e numrave plotësuese [A]', () => {
  it('faktorizon 1073 dhe 989 me Fermat', () => {
    const f = fermatFactor(1073);
    expect([f.a, f.b, f.p, f.q]).toEqual([33n, 4n, 29n, 37n]);
    const g = fermatFactor(989);
    expect([g.p, g.q]).toEqual([23n, 43n]);
    expect(() => fermatFactor(1072)).toThrow();
  });

  it('kombinon me CRT dhe gjen rrënjët katrore', () => {
    expect(crtPair(7n, 11n, 5n, 19n)).toBe(62n);
    expect(sqrtModPrime3mod4(82n, 11n).roots).toEqual([4n, 7n]);
    expect(sqrtModPrime3mod4(82n, 19n).roots).toEqual([5n, 14n]);
    expect(sqrtModPrime3mod4(2n, 11n).valid).toBe(false);
  });

  it('interpolon me Lagranzh në zero (E1.7)', () => {
    const g1 = lagrangeAtZero([{ x: 2n, y: 5n }, { x: 3n, y: 4n }], 31n);
    expect(g1.secret).toBe(7n);
    expect(g1.terms.map((t) => t.lambda)).toEqual([3n, 29n]); // 3 and −2
    const g2 = lagrangeAtZero([{ x: 2n, y: 6n }, { x: 3n, y: 16n }, { x: 4n, y: 24n }], 31n);
    expect(g2.secret).toBe(11n);
    expect(g2.terms.map((t) => t.lambda)).toEqual([6n, 23n, 3n]); // 6, −8, 3
    expect(() => lagrangeAtZero([{ x: 2n, y: 5n }, { x: 2n, y: 5n }], 31n)).toThrow(/përsëritet|koordinatë/);
  });

  it('teston numrat e thjeshtë dhe katrorët', () => {
    expect([2n, 3n, 31n, 67n, 71n, 109n, 2381n].every((n) => isPrime(n))).toBe(true);
    expect([0n, 1n, 4n, 1073n, 989n, 561n].some((n) => isPrime(n))).toBe(false);
    expect(isPrime(1_000_000_007n)).toBe(true);
    expect(isqrt(1073n)).toBe(32n);
    expect(isPerfectSquare(16n)).toBe(true);
    expect([...factorize(70n).keys()]).toEqual([2n, 5n, 7n]);
  });
});

describe('bitët dhe rastësia', () => {
  it('XOR ruan zerot dhe kërkon gjatësi të barabarta', () => {
    expect(xorBits('10110', '01101')).toBe('11011');
    expect(xorBits('001', '001')).toBe('000');
    expect(() => xorBits('001', '01')).toThrow();
    expect(toBits(14, 5)).toBe('01110');
  });

  it('gjeneron numra brenda intervalit', () => {
    for (let i = 0; i < 200; i++) {
      const v = secureRandomInt(3, 9);
      expect(v).toBeGreaterThanOrEqual(3);
      expect(v).toBeLessThanOrEqual(9);
      const b = secureRandomBigInt(10n, 12n);
      expect(b >= 10n && b <= 12n).toBe(true);
    }
    const a = seededRandom(42);
    const b = seededRandom(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
});

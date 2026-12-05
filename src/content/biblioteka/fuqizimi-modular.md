---
title: Fuqizimi modular, bit pas biti
summary: Teorema e vogël e Fermat-it dhe metoda katror-e-shumëzim me skanim nga e majta, si në P17.
order: 5
sources: ['P15', 'P16', 'P17', 'P18']
provenance: kurs
algorithms: ['pohlig-hellman', 'rsa', 'rabin', 'elgamal']
group: Bazat matematikore
---

## Teorema e vogël e Fermat-it (P15)

Për $p$ prim dhe $a$ që nuk pjesëtohet me $p$:

$$a^{p-1} \equiv 1 \pmod p.$$

Për $p = 7$, $a = 2$: $2^6 = 64 \equiv 1$. Kjo shpjegon kthyeshmërinë te [Pohlig–Hellman](/eksploro/pohlig-hellman/): nëse $ed = 1 + t(p-1)$, atëherë $m^{ed} = m\cdot (m^{p-1})^t \equiv m$.

## Katror dhe shumëzim (P17)

Për $z = x^c \bmod n$ eksponenti shkruhet në bazë dy. Pjesëtimet me 2 japin mbetjet nga biti më pak domethënës; lexohen në kahun e kundërt. Për $c = 13$: $13 = 8 + 4 + 1 = (1101)_2$.

Fillo me $z = 1$. Për çdo bit, nga e majta, ngri $z$ në katror; kur biti është 1, shumëzo edhe me $x$.

| Biti | z para hapit | Katrori mod 31 | Veprimi tjetër | z pas hapit |
|---|---|---|---|---|
| 1 | 1 | 1 | 1·23 mod 31 | 23 |
| 1 | 23 | 2 | 2·23 mod 31 | 15 |
| 0 | 15 | 8 | ruaj 8 | 8 |
| 1 | 8 | 2 | 2·23 mod 31 | 15 |

Kontroll i pavarur: $23^2 \equiv 2$, $23^4 \equiv 4$, $23^8 \equiv 16$, dhe $16\cdot 4\cdot 23 \equiv 15 \pmod{31}$. P17 paraqet edhe ndarjen në fuqi; laboratori ruan skanimin majtas-djathtas në gjurmë.

```
Fuqizo(x, c, n): kërko n > 1, c ≥ 0.
  z ← 1
  për çdo bit b të c nga e majta:
      z ← z² mod n
      nëse b = 1: z ← z·x mod n
  kthe z            (për c = 0 kthen 1 mod n)
```

## Kostoja

Për një eksponent me $B$ bitë nevojiten $B$ katrorë dhe aq shumëzime sa ka bitë 1. Prandaj te RSA deshifrimi me $d$ të gjatë kushton më shumë se shifrimi me një $e$ të shkurtër. Kjo diferencë shihet në studimet e laboratorit.

## Ku përdoret

[Pohlig–Hellman](/eksploro/pohlig-hellman/), [RSA](/eksploro/rsa/), [ElGamal](/eksploro/elgamal/) dhe rrënjët lokale te [Rabin](/eksploro/rabin/) për prime $p \equiv 3 \pmod 4$.

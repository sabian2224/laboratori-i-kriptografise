---
title: Mbetjet, kodimi dhe kongruencat
summary: Si kthehen shkronjat në numra, çfarë do të thotë a ≡ b (mod m) dhe si zgjidhet një ekuacion linear modular.
order: 1
sources: ['P02', 'P03', 'P04', 'P07', 'P08', 'P09']
provenance: kurs
algorithms: ['cezar', 'afine', 'vigenere', 'hill']
group: Bazat matematikore
---

## Nga simboli te numri

P05 përdor **P** për tekstin e hapur dhe **C** për tekstin e shifruar. P02, P07 dhe tabelat e provimit përdorin alfabetin latin me 26 shkronja:

```
A  B  C  D  E  F  G  H  I  J  K  L  M  N  O  P  Q  R  S  T  U  V  W  X  Y  Z
0  1  2  3  4  5  6  7  8  9  10 11 12 13 14 15 16 17 18 19 20 21 22 23 24 25
```

Rreshti i shkurtër majtas sipër në P02 ka indekse të parregullta. ROMA = (17, 14, 12, 0) dhe tabelat e provimit konfirmojnë kodimin e mësipërm, ndaj laboratori përdor vetëm atë.

Shkronjat shqipe Ç dhe Ë nuk janë në alfabetin e ushtrimeve. Laboratori i normalizon në C dhe E dhe e shënon këtë ndryshim në rezultat, ashtu si u bë me “Mali i Çajtit” në E2.1.

## Pjesëtimi me mbetje

Për $m > 0$ çdo numër i plotë shkruhet në mënyrë të vetme si

$$a = m\,q + r,\qquad q = \lfloor a/m \rfloor,\quad 0 \le r < m.$$

Shembuj nga P02: $55 = 2\cdot 26 + 3$, $104 = 4\cdot 26$, $1123 = 93\cdot 12 + 7$. Për numrat negativë mbetja mbetet jo-negative: $-3 = (-1)\cdot 26 + 23$, prandaj $-3 \bmod 26 = 23$. Ky është rasti i kthimit C → Z te Cezari me $k = 3$.

> **T ·** Shumë gjuhë programimi kthejnë mbetje negative me operatorin `%`. Laboratori përdor `((a % m) + m) % m` dhe ruan vlerën para reduktimit, që të shfaqet në gjurmë si në fletore.

## Kongruenca

$a \equiv b \pmod m$ do të thotë se $m$ pjesëton $a - b$. Kongruenca ruhet nga mbledhja dhe shumëzimi, ndaj reduktimi mund të bëhet në çdo hap. Kjo e mban të vogël çdo llogaritje te Hill dhe te fuqizimi modular.

## Ekuacion linear (P07–P09)

$$18 \equiv 3x + 5 \pmod{26} \;\Rightarrow\; 3x \equiv 13 \pmod{26}.$$

Meqë $3\cdot 9 = 27 \equiv 1$, inversi i 3 është 9 dhe

$$x \equiv 9\cdot 13 = 117 \equiv 13 \pmod{26}.$$

Kontrolli: $3\cdot 13 + 5 = 44 \equiv 18$. P09 shton dy shembuj të etiketuar “nga Gemini”:

- $5x + 3 \equiv 12 \pmod{19}$ jep $5x \equiv 9$, $5^{-1} \equiv 4$ dhe $x \equiv 36 \equiv 17$;
- $7x + 4 \equiv 13 \pmod{11}$ jep $7^{-1} \equiv 8$ dhe $x \equiv 72 \equiv 6$.

Kur shumëzuesi nuk ka invers, rasti trajtohet te [kongruencat lineare](/biblioteka/kongruencat-lineare/).

## Ku përdoret

- [Cezari](/eksploro/cezar/): $E_k(x) \equiv x + k$.
- [Shifra afine](/eksploro/afine/): $E(x) \equiv ax + b$, me $a$ të kthyeshëm.
- [Vigenère](/eksploro/vigenere/): një Cezar i ndryshëm për çdo pozicion të çelësit.
- [Hill](/eksploro/hill/): të njëjtat veprime mbi vektorë.

---
title: Euklidi, Bézout dhe inversi modular
summary: PMP me pjesëtime të njëpasnjëshme, kthimi prapa për identitetin e Bézout-it dhe nxjerrja e inversit modular.
order: 2
sources: ['P04', 'P08', 'P13', 'P14', 'P15', 'P16', 'P23']
provenance: kurs
algorithms: ['afine', 'hill', 'pohlig-hellman', 'rsa', 'canta', 'shamir', 'elgamal']
group: Bazat matematikore
---

## Algoritmi i Euklidit

Për $a, b$ pozitivë vlen $\mathrm{PMP}(a,b) = \mathrm{PMP}(b, a \bmod b)$. P04 e tregon fillimisht si zbritje të përsëritura, pastaj si pjesëtim me mbetje. Mbetja e fundit jozero është PMP-ja; nëse del 1, mund të ndalesh aty.

| Hapi | Pjesëtimi për (18, 7) | Kthimi drejt 18 dhe 7 |
|---|---|---|
| 1 | 18 = 2·7 + 4 | 4 = 18 − 2·7 |
| 2 | 7 = 1·4 + 3 | 3 = 7 − 4 |
| 3 | 4 = 1·3 + 1 | 1 = 4 − 3 |

## Kthimi prapa (Bézout)

Mbetjet zëvendësohen nga poshtë lart, si në fletore:

```
1 = 4 − 3
  = 4 − (7 − 4)
  = 2·4 − 7
  = 2·(18 − 2·7) − 7
  = 2·18 − 5·7
```

Kjo jep identitetin $ax + by = \mathrm{PMP}(a,b)$ me $x = 2$, $y = -5$. Kontrolli $36 - 35 = 1$ e vërteton.

## Inversi modular

Nëse $\mathrm{PMP}(a, m) = 1$, koeficienti i $a$ në identitetin e Bézout-it është inversi i tij modulo $m$:

- inversi i 7 modulo 18 është koeficienti i 7: $-5 \equiv 13$;
- inversi i 18 modulo 7 është koeficienti i 18: $2$.

| Burimi | Përfundimi | Përdorimi |
|---|---|---|
| P04 | $5\cdot 21 = 105 \equiv 1 \pmod{26}$ | Inversi i 5 është 21. |
| P14 | $1 = 3\cdot 26 - 7\cdot 11$ | $11^{-1} \equiv -7 \equiv 19 \pmod{26}$. |
| P16 | $30 = 4\cdot 7 + 2,\ 7 = 3\cdot 2 + 1$ | $1 = 13\cdot 7 - 3\cdot 30$, pra $7^{-1} \equiv 13 \pmod{30}$. |
| P23, “nga Gemini” | $22 = 3\cdot 6 + 4,\ 6 = 4 + 2$ | $\mathrm{PMP}(22,6) = 2$: inversi i 6 modulo 22 nuk ekziston. |

Kur PMP-ja nuk është 1, laboratori ndalon dhe tregon llogaritjen që e provon, p.sh. $\mathrm{PMP}(78, 106) = 2$ te Pohlig–Hellman me $p = 107$, $e = 78$.

## Procedura e gjurmës [T]

1. Kërko modul $m > 1$. Ruaj $A = m$ dhe $B = a \bmod m$.
2. Sa kohë $B \ne 0$: ndaj $A = qB + r$, regjistro $(A, B, q, r)$, vendos $(A, B) = (B, r)$.
3. Nëse $A \ne 1$: raporto PMP-në dhe mungesën e inversit.
4. Përndryshe shpreh 1 me mbetjet e rreshtit të fundit jozero dhe zëvendëso mbrapsht deri te $a$ dhe $m$.
5. Redukto koeficientin e $a$ modulo $m$ dhe verifiko që prodhimi është $\equiv 1$.

## Ku përdoret

Te [shifra afine](/eksploro/afine/) ($a^{-1}$), [Hill](/eksploro/hill/) ($|A|^{-1}$), [Pohlig–Hellman](/eksploro/pohlig-hellman/) dhe [RSA](/eksploro/rsa/) ($d = e^{-1}$), [çanta e shpinës](/eksploro/canta/) ($h = k^{-1}$), [Shamir](/eksploro/shamir/) (emëruesit e Lagranzhit) dhe [ElGamal](/eksploro/elgamal/) ($S^{-1}$).

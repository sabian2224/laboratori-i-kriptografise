---
title: Rrënjët katrore dhe teorema kineze e mbetjeve
summary: Si gjenden të katër rrënjët e C modulo n = pq te Rabin, me rrënjë lokale dhe CRT.
order: 8
sources: ['E1.4', 'E2.4', 'E3.5', 'A']
provenance: plotesuese
algorithms: ['rabin']
group: Teknikat e skemave
---

E1.4, E2.4 dhe E3.5 kërkojnë **të gjitha** tekstet e hapura të mundshme për Rabin. P05 e emërton skemën, por procedura me rrënjë dhe CRT vjen nga literatura **[A]** (Menezes et al., *Handbook of Applied Cryptography*, §8.3).

## Rrënjët lokale

Për $p \equiv 3 \pmod 4$, nëse $C$ është mbetje kuadratike modulo $p$:

$$r_p = C^{(p+1)/4} \bmod p,\qquad (r_p)^2 \equiv C \pmod p.$$

Rrënjët janë $\pm r_p$. Rezultati kontrollohet gjithmonë me katror; nëse $r_p^2 \not\equiv C$, bashkësia është bosh.

## Kombinimi me CRT

Për çdo $u$ modulo $p$ dhe $v$ modulo $q$ ka një $r$ të vetëm modulo $n = pq$:

$$r = u + p\cdot\big((v - u)\cdot p^{-1} \bmod q\big) \bmod n.$$

Shtesa është shumëfish i $p$, ndaj $r \equiv u \pmod p$; zgjedhja e koeficientit jep $r \equiv v \pmod q$.

## E3.5 · n = 209, C = 82

$82 \bmod 11 = 5$, me rrënjë 4 dhe 7 ($4^2 \equiv 5$, $7 \equiv -4$). $82 \bmod 19 = 6$, me rrënjë 5 dhe 14. $11^{-1} \equiv 7 \pmod{19}$.

| u mod 11 | v mod 19 | r mod 209 | Kontrolli |
|---|---|---|---|
| 7 | 5 | 62 | 62² mod 209 = 82 |
| 4 | 5 | 81 | 81² mod 209 = 82 |
| 7 | 14 | 128 | 128² mod 209 = 82 |
| 4 | 14 | 147 | 147² mod 209 = 82 |

## Pse kthimi nuk është unik

Pa informacion shtesë nuk mund të zgjidhet një kandidat i vetëm. Për këtë arsye laboratori e quan deshifrimin të saktë kur mesazhi origjinal është **anëtar** i bashkësisë së rrënjëve. Në studime raportohet veç sa shpesh vetëm një kandidat bie në intervalin 0–25.

Raste kufitare: për $C = 0$ ka vetëm rrënjën 0; një jombetje kuadratike (p.sh. $C = 2$ për $n = 209$) jep bashkësi boshe; kur $\mathrm{PMP}(C, n) > 1$ rrënjët mund të jenë më pak se katër.

[Hap Rabin →](/eksploro/rabin/)

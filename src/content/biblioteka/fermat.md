---
title: Faktorizimi i Fermat-it dhe çelësat RSA
summary: Diferenca e katrorëve për të faktorizuar n, siç kërkon E3.4, dhe si nxirret prej saj eksponenti privat.
order: 6
sources: ['P15', 'E3.4', 'E1.5']
provenance: perzier
algorithms: ['rsa', 'pohlig-hellman']
group: Teknikat e skemave
---

P15 përmend teoremat e Fermat-it. E3.4 kërkon faktorizimin e $n$ “me metodën e Fermat-it”, por në fotografitë e kursit nuk gjendet një zgjidhje e punuar. Procedura më poshtë është plotësuese **[A/T]**.

## Ideja

Nëse $n = pq$ me $p, q$ tekë dhe të afërt, atëherë

$$n = a^2 - b^2 = (a - b)(a + b),\qquad a = \tfrac{p+q}{2},\ b = \tfrac{q-p}{2}.$$

Fillo me $a = \lceil \sqrt n\,\rceil$. Nëse $a^2 - n$ është katror i plotë $b^2$, faktorët janë $a \mp b$. Përndryshe rrit $a$ me 1 dhe përsërit.

## E3.4 · zgjidhje e rillogaritur

$(n, e) = (1073, 853)$ dhe $C = 83$. Fillojmë me $a = \lceil\sqrt{1073}\rceil = 33$:

$$33^2 - 1073 = 16 = 4^2 \;\Rightarrow\; 1073 = (33-4)(33+4) = 29\cdot 37.$$

Pastaj $\varphi = 28\cdot 36 = 1008$ dhe Euklidi jep $d$:

```
1008 = 853 + 155
 853 = 5·155 + 78
 155 = 78 + 77
  78 = 77 + 1
1 = 78 − 77 = 2·78 − 155 = 2·853 − 11·155 = 13·853 − 11·1008
```

Pra $d = 13$. $83^{13} \bmod 1073 = 123$ dhe kontrolli $123^{853} \bmod 1073 = 83$. Nënshkrimi: $s = 123^{13} \bmod 1073 = 460$, me verifikim $460^{853} \bmod 1073 = 123$.

E1.5 ndjek të njëjtën rrugë: $989 = 23\cdot 43$, $e = 853$, $d = 13$ dhe $C = 953$ jep $m = 222$.

## Kufizimi

Metoda është e shpejtë vetëm kur $p$ dhe $q$ janë afër njëri-tjetrit. Në ushtrimet e tezës kjo vlen, ndaj faktorizimi del në hapin e parë. Në çelësat realë faktorët zgjidhen që metoda të mos funksionojë.

[Hap RSA →](/eksploro/rsa/)

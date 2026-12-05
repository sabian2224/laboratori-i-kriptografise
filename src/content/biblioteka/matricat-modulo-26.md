---
title: Matricat modulo 26 dhe vektorët kolonë
summary: Përcaktori, adjugata dhe inversi i një matrice 2×2 në ℤ₂₆, dhe pse çiftet e Hill-it janë kolona.
order: 4
sources: ['P19', 'P20', 'P21', 'P22']
provenance: kurs
algorithms: ['hill']
group: Bazat matematikore
---

## Shumëzimi

P19 lidh shumëzimin e matricave me matricën njësi $I$. Nëse $A$ ka përmasa $u\times v$ dhe $B$ ka $v \times w$, prodhimi ka $u \times w$. Elementi $(i, j)$ është shuma e prodhimeve të rreshtit $i$ me kolonën $j$. Për Hill-in veprimet kryhen modulo 26.

## Inversi 2×2

$$A = \begin{pmatrix} a & b \\ c & d \end{pmatrix},\quad |A| = ad - bc,\quad \operatorname{adj}(A) = \begin{pmatrix} d & -b \\ -c & a \end{pmatrix},$$

$$A^{-1} \equiv |A|^{-1}\cdot \operatorname{adj}(A) \pmod{26},\qquad \text{nëse } \mathrm{PMP}(|A|, 26) = 1.$$

**Shembulli i P20.** $A = \begin{pmatrix} 2 & 3 \\ 1 & 4\end{pmatrix}$, $|A| = 5$. Nga $26 = 5\cdot 5 + 1$ kemi $5^{-1} \equiv -5 \equiv 21$. Shumëzohet çdo element i $\begin{pmatrix} 4 & -3 \\ -1 & 2\end{pmatrix}$ me 21 dhe reduktohet:

$$A^{-1} \equiv \begin{pmatrix} 6 & 15 \\ 5 & 16\end{pmatrix},\qquad A\cdot A^{-1} = \begin{pmatrix} 27 & 78 \\ 26 & 79\end{pmatrix} \equiv I \pmod{26}.$$

> **T ·** “Përcaktor jozero” dhe “përcaktor tek” nuk mjaftojnë në ℤ₂₆. Për shembull, 13 është tek, por $\mathrm{PMP}(13, 26) = 13$. Laboratori kërkon gjithmonë $\mathrm{PMP}(|A|, 26) = 1$.

## Përcaktori 3×3

P19 përdor diagonalet (Sarrus): për rreshtat $(a,b,c), (d,e,f), (g,h,i)$,

$$|A| = aei + bfg + cdh - ceg - bdi - afh.$$

Në P20, $\begin{pmatrix} 1&1&2\\3&1&0\\-2&0&3\end{pmatrix}$ jep $-2 \equiv 24$ dhe $\mathrm{PMP}(24, 26) = 2$, pra matrica s’ka invers modulo 26. Kursi nuk ka shembull të përfunduar Hill 3×3, ndaj laboratori mbështet vetëm 2×2.

## Nga teksti te kolona

Për dy shkronja me indekse $x, y$ krijohet kolona $(x, y)^\mathsf{T}$:

$$A\begin{pmatrix} x\\y\end{pmatrix} = \begin{pmatrix} ax + by \\ cx + dy\end{pmatrix}.$$

Vetëm pas shumëzimit lexohen sërish shkronjat, në rendin e kolonës. Në P21 SU jep $(18, 20)^\mathsf{T}$; te P22 i njëjti pozicion ruhet gjatë deshifrimit. Kur teksti ka numër tek shkronjash shtohet X (P21: SUKSESE → SUKSESEX).

[Hap Hill 2×2 →](/eksploro/hill/)

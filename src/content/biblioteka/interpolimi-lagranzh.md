---
title: Interpolimi i Lagranzhit në ℤₚ
summary: Si rindërtohet sekreti P(0) nga t pjesë te skema e Shamir-it, me peshat λᵢ(0).
order: 9
sources: ['E1.7', 'E2.7', 'A']
provenance: plotesuese
algorithms: ['shamir']
group: Teknikat e skemave
---

E1.7 dhe E2.7 japin dy grupe pjesësh me prag 2 dhe 3 në ℤ₃₁ dhe kërkojnë prodhimin e sekreteve. P05 përmend ndarjen e sekretit pa zgjidhje të plotë, ndaj procedura është plotësuese **[A]** (Shamir, 1979).

## Krijimi i pjesëve

$$f(x) = s + a_1 x + \dots + a_{t-1}x^{t-1} \bmod p,\qquad \text{pjesa } i = (x_i, f(x_i)).$$

Koeficientët $a_j$ zgjidhen uniformisht dhe në mënyrë të pavarur në $\mathbb Z_p$. Kërkohet $p$ prim, $1 \le t \le n \le p - 1$ dhe koordinata $x$ të ndryshme e jozero. Me më pak se $t$ pjesë sekreti mbetet i papërcaktuar.

## Rindërtimi në zero

$$\lambda_i(0) = \prod_{j \ne i} (-x_j)\,(x_i - x_j)^{-1} \bmod p,\qquad s = f(0) = \sum_i y_i\,\lambda_i(0) \bmod p.$$

## E1.7 · zgjidhje e rillogaritur

**Grupi i parë**, prag 2: mjaftojnë $(2, 5)$ dhe $(3, 4)$. Peshat në zero janë $3$ dhe $-2$:

$$s_1 = 3\cdot 5 - 2\cdot 4 = 7.$$

Polinomi $7 - x$ jep edhe pjesët e tjera të tezës për $x = 4, 5, 6, 7$.

**Grupi i dytë**, prag 3: $(2, 6), (3, 16), (4, 24)$. Peshat janë $6, -8, 3$. Për shembull, për nyjën $x = 3$:

$$\lambda(0) = \frac{(-2)(-4)}{(3-2)(3-4)} = -8.$$

$$s_2 = 6\cdot 6 - 8\cdot 16 + 3\cdot 24 = -20 \equiv 11 \pmod{31}.$$

Çelësi i përbashkët është $7\cdot 11 \bmod 31 = 15$.

## Kontrolli i pjesëve shtesë

Kur jepen më shumë se $t$ pjesë, laboratori rindërton polinomin nga $t$ të parat dhe kontrollon të tjerat. Mospërputhja raportohet. Skema bazë nuk tregon cili pjesëmarrës gaboi.

[Hap Shamir →](/eksploro/shamir/)

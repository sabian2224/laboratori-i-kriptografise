---
title: Kongruencat lineare dhe çelësi i panjohur
summary: Kur ux ≡ v (mod m) ka zgjidhje, sa zgjidhje ka, dhe si gjendet çelësi afin nga një fillim i njohur.
order: 3
sources: ['P11', 'P12', 'P13']
provenance: kurs
algorithms: ['afine']
group: Bazat matematikore
---

## Rregulli i përgjithshëm

Për $ux \equiv v \pmod m$ me $g = \mathrm{PMP}(u, m)$:

- nëse $g \nmid v$, kongruenca nuk ka zgjidhje;
- nëse $g \mid v$, ka saktësisht $g$ zgjidhje modulo $m$. Ato gjenden duke zgjidhur $\tfrac{u}{g}x \equiv \tfrac{v}{g} \pmod{\tfrac{m}{g}}$ dhe duke shtuar shumëfishat e $m/g$.

Pjesëtimi i zakonshëm mund të humbasë kandidatë. P12 e tregon me $2a \equiv 22 \pmod{26}$: pasi pjesëtohen koeficienti, ana e djathtë dhe moduli me 2, mbetet $a \equiv 11 \pmod{13}$. Në intervalin 0–25 kandidatët janë **11** dhe **24**.

## Çelësi afin nga teksti i njohur (P11–P13)

Nëse dihet që teksti PTQNBGETRCBC fillon me GEZ, çdo çift (shkronjë e hapur, shkronjë e shifruar) jep një ekuacion:

$$a\,x_i + b \equiv y_i \pmod{26}.$$

Zbritja e dy ekuacioneve eliminon $b$ dhe lë një kongruencë lineare për $a$; në P12 ajo ka dy kandidatë, 11 dhe 24. Çdo kandidat duhet të jetë i kthyeshëm modulo 26 dhe provohet te çifti i tretë. Mbetet çelësi $(a, b) = (11, 1)$, me të cilin P13 lexon GEZUARFESTAT.

Laboratori nuk shpall unicitet pa provë. Nëse më shumë se një çelës i kthyeshëm përputhet me të gjitha çiftet, i tregon të gjithë.

[Hape te kriptanaliza e shifrës afine →](/eksploro/afine/)

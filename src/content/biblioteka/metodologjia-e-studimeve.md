---
title: Protokolli i studimeve krahasuese
summary: Si mat laboratori kohën, korrektësinë dhe statistikat, dhe çfarë lejohet të përfundohet nga matjet.
order: 11
sources: ['T', 'A']
provenance: plotesuese
algorithms: []
group: Analiza dhe metoda
---

Protokolli ndjek metodologjinë kërkimore plotësuese të bazës së njohurive **[T/A]**. Dokumenti i plotë i projektit është `EXPERIMENTAL_METHODOLOGY.md`.

## Pyetja

Një pyetje eksperimentale cakton veprimin, njësinë dhe popullatën e hyrjeve. “Si ndryshon koha e shifrimit kur dyfishohet numri i çifteve te Hill?” përcakton një eksperiment. “Cili algoritëm është më i miri?” përzien shpejtësinë, fshehtësinë, objektivin dhe përfaqësimin, ndaj nuk mund të testohet.

## Para matjes

- Hipoteza, algoritmet, drejtimi dhe gjatësitë caktohen paraprakisht.
- Të gjitha algoritmet marrin **të njëjtat shkronja A–Z**. Përgatitja specifike (çifte, mbushje, bitë, blloqe) regjistrohet.
- Çelësat gjenerohen me `crypto.getRandomValues` dhe ruhen në konfigurim, që studimi të përsëritet.
- Regjistrohen versioni i aplikacionit, shfletuesi, platforma dhe rezolucioni i orës.

## Çfarë futet në kronometër

- Vetëm veprimi bërthamë: shifrimi ose deshifrimi i hyrjes së përgatitur.
- Jashtë matjes: normalizimi, përgatitja, gjurma matematikore, paraqitja grafike dhe gjenerimi i çelësit (ky matet veç, si metrikë më vete).
- Veprimet shumë të shpejta paketohen: një paketë përsëritet derisa të zgjasë të paktën disa milisekonda dhe koha pjesëtohet me madhësinë e paketës.
- Para matjes bëhen paketa ngrohjeje, që kompiluesi JIT të stabilizohet.

## Përsëritja dhe pasiguria

- Çdo përsëritje viziton të gjitha detyrat (algoritëm × gjatësi × drejtim) në **rend të rastësishëm me farë**. Kështu ndikimi i rendit shpërndahet.
- Ruhen të gjitha matjet. Raportohen mediana, intervali ndërkuartilor, mesatarja, devijimi standard, minimumi dhe maksimumi.
- Një algoritëm quhet “qartësisht më i shpejtë” vetëm kur intervalet ndërkuartilore nuk mbivendosen. Përndryshe raporti thotë që dallimi nuk është i qartë.
- Rritja me gjatësinë vlerësohet me pjerrësinë log–log dhe gjykohet vetëm me të paktën tri gjatësi.

## Çfarë nuk përfundohet

- Shpejtësia nuk është siguri. Raporti nuk jep pikë sigurie dhe nuk rendit algoritmet sipas sigurisë.
- Matjet vlejnë për pajisjen, shfletuesin dhe parametrat mësimorë të përdorur.
- Vetitë teorike (hapësira e çelësave, kompleksiteti, kufizimet) raportohen veç nga matjet.

## Kushtet e pranimit

Korrektësia kontrollohet para kohës. Për Rabin kontrollohet anëtarësia e mesazhit në bashkësinë e rrënjëve. Për Hill dhe Playfair kontrollohet kthimi i tekstit të përgatitur me mbushje. Te Vernam çdo mesazh merr çelës të ri; një eksperiment me ripërdorim është vetëm demonstrim dobësie.

[Krijo një studim →](/studime/krijo/)

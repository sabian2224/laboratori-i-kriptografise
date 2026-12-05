---
title: Frekuenca, entropia dhe indeksi i koincidencës
summary: Statistikat që përdor laboratori për të krahasuar tekstin e hapur me atë të shifruar, dhe çfarë nuk tregojnë.
order: 10
sources: ['T', 'A']
provenance: plotesuese
algorithms: ['cezar', 'afine', 'vigenere', 'playfair', 'vernam']
group: Analiza dhe metoda
---

Këto përkufizime vijnë nga metodologjia kërkimore plotësuese e bazës së njohurive **[T/A]**. Nuk janë pjesë e fletoreve.

## Frekuenca relative

$$f(s) = \frac{\text{numri i } s}{N}.$$

Krahasimi bëhet mbi të njëjtin alfabet dhe emërues. Kur $N = 0$ frekuenca është e papërcaktuar. Për Playfair mund të përdoren çifte.

## Entropia empirike

$$\hat H = -\sum_s f(s)\log_2 f(s),$$

duke anashkaluar termat zero. Për 26 shkronja maksimumi është $\log_2 26 \approx 4{,}70$ bit. Vlera përshkruan **vetëm kampionin** dhe njësinë e zgjedhur; nuk është masë sigurie.

## Indeksi i koincidencës

$$IC = \frac{\sum_i n_i(n_i - 1)}{N(N-1)}.$$

Është probabiliteti që dy shkronja të zgjedhura rastësisht nga teksti të jenë të njëjta. Për tekst uniform është afër $1/26 \approx 0{,}0385$. Për tekstin shqip të korpusit të laboratorit është më i lartë, sepse disa shkronja (E, I, T, R) shfaqen shumë më shpesh.

## Çfarë tregojnë për shifrat e kursit

- **Cezari dhe shifra afine** janë zëvendësime të pandryshueshme: shkronjat rietiketohen, por profili i renditur i frekuencave ruhet. IC dhe entropia nuk ndryshojnë.
- **Vigenère** përdor $L$ zhvendosje, ndaj histogrami rrafshohet dhe IC bie. Por çdo kolonë $j, j+L, \dots$ ruan IC-në e gjuhës, dhe kjo zbulon $L$.
- **Hill dhe Playfair** veprojnë mbi çifte. Frekuencat e shkronjave të vetme ndryshojnë, por statistika e çifteve mbetet e shfrytëzueshme.
- **Pohlig–Hellman, RSA, Rabin dhe ElGamal**, me një shkronjë për bllok: tre të parët janë deterministë, ndaj sillen si zëvendësim i pandryshueshëm mbi blloqe. ElGamal me $k$ të ri e ndryshon daljen në çdo shifrim.
- **Vernam me çelës të ri** jep bitë afërsisht të balancuar në kampion. Kjo nuk e provon fshehtësinë e përsosur; ajo vjen nga kushtet e çelësit.

> Asnjë histogram dhe asnjë matje kohe nuk jep nivel sigurie. Siguria kërkon model kundërshtari dhe supozime të deklaruara.

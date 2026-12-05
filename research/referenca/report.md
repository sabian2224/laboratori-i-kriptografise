# Studimi i referencës: 12 algoritmet e kursit mbi të njëjtin tekst shqip

*Laboratori i Kriptografisë · raport studimi · 5 dhjetor 2026 në 12:40 e paradites*

## 1. Qëllimi

Të maten koha e shifrimit dhe e deshifrimit, korrektësia e kthimit, gjatësitë pas përgatitjes dhe ndikimi në frekuenca për të 12 algoritmet e laboratorit, mbi të njëjtën ngarkesë shqipe në katër gjatësi.

## 2. Pyetja kërkimore

Si ndryshon koha për shkronjë kur veprimi kalon nga zëvendësimi i shkronjave te aritmetika me fuqizim modular, dhe cilat skema e ruajnë profilin e frekuencave të tekstit?

## 3. Hipoteza

Shifrimi afin është më i shpejtë se shifrimi Pohlig–Hellman për të njëjtin tekst.

**Vlerësimi: mbështetet.** Në 4096 shkronja, mediana ishte 11,9 µs për Shifra afine dhe 1,16 ms për Pohlig–Hellman (shifra me eksponent); intervalet ndërkuartilore nuk mbivendosen.

## 4. Metodologjia

- Ngarkesa: korpusi shqip i laboratorit, e normalizuar në alfabetin A–Z (Ç→C, Ë→E; hapësirat dhe pikësimi hiqen). Gjatësitë: 64, 256, 1024, 4096 shkronja. Të gjitha algoritmet marrin të njëjtat shkronja; përgatitja specifike (çifte, bitë, blloqe, mbushje) bëhet pas kësaj dhe jashtë matjes.
- Çelësat u gjeneruan me crypto.getRandomValues dhe u ruajtën në konfigurim për përsëritje. Vernam merr çelës të ri për çdo mesazh; ElGamal dhe Shamir përdorin rastësi të re në çdo shifrim, e cila përfshihet në kohën e shifrimit.
- Koha u mat me performance.now() (rezolucioni i vëzhguar 0,1 µs). Çdo veprim u përsërit në një paketë derisa paketa të zgjaste të paktën 2 ms; koha për veprim është kohëzgjatja e paketës pjesëtuar me madhësinë e saj.
- Para matjes u bënë 5 paketa ngrohjeje. U regjistruan 30 përsëritje për çdo kombinim algoritëm × gjatësi × drejtim. Për çdo përsëritje, 96 detyrat (algoritëm × gjatësi × drejtim) u ekzekutuan në rend të rastësishëm me farë 2026.
- Raportohen mediana, intervali ndërkuartilor (IQR), mesatarja, devijimi standard, minimumi dhe maksimumi. Gjurmët matematikore, normalizimi dhe paraqitja grafike nuk hyjnë në kohën e matur.
- Gjenerimi i çelësit (përfshirë validimin dhe parallogaritjen, p.sh. inverset) u mat veç, me deri në 15 përsëritje.
- Frekuencat u llogaritën mbi mesazhin më të gjatë (4096 shkronja): f(s) = numri i s / N, entropia empirike Ĥ = −Σ f·log₂ f dhe indeksi i koincidencës IC = Σ nᵢ(nᵢ − 1) / (N(N − 1)).

## 5. Algoritmet

| Algoritmi | Statusi në kurs | Burimet | Çelësi | Përfaqësimi |
| --- | --- | --- | --- | --- |
| Shifra e Cezarit | Metodë e kursit | P01, P02, P07 | `k = 23` | A–Z ↔ 0–25, një shkronjë për njësi. |
| Shifra afine | Metodë e kursit | P03, P04, P07, P08, P09, P10, P11, P12, P13, P14, E2.3, E3.1, E4.1 | `(a, b) = (5, 3)` | A–Z ↔ 0–25, një shkronjë për njësi. |
| Hill 2×2 | Metodë e kursit | P19, P20, P21, P22, E1.2, E2.2, E3.3, E4.2 | `A = [[5, 6], [20, 1]]` | Çifte shkronjash si vektorë kolonë; X shtohet kur gjatësia është tek. |
| Playfair | Pjesërisht në kurs | P01, P06, P07, E1.1, E3.2 | `Fjala-çelës KNOSPZWT` | J → I; çifte me X midis shkronjave të njëjta dhe në fund (Q për XX). |
| Vigenère | Metodë e kursit | P24, E2.1 | `K = QYFZGZ (L = 6)` | A–Z ↔ 0–25; çelësi përsëritet sipas indeksit të shkronjës. |
| Vernam / One-Time Pad | Pjesërisht në kurs | P24 | `Çelës i ri uniform për çdo mesazh (crypto.getRandomValues), pa ripërdorim` | 5 bitë për shkronjë (A = 00000); për çdo mesazh gjenerohet një çelës i ri i rastësishëm me të njëjtën gjatësi. |
| Pohlig–Hellman (shifra me eksponent) | Metodë e kursit | P15, P16, P17, P18, E1.3 | `p = 461, e = 169` | Një shkronjë për bllok, A = 0 (profili i E1.3). |
| RSA aritmetik dhe nënshkrimi | Pyetje provimi · procedurë plotësuese | P05, E1.5, E2.5, E3.4, E4.4 | `n = 16351 = 83·197, e = 10277` | Një shkronjë për bllok, A = 0; RSA aritmetik pa kodim. |
| Rabin | Pyetje provimi · procedurë plotësuese | P05, E1.4, E2.4, E3.5, E4.3 | `n = 2021 = 43·47` | Një shkronjë për bllok, A = 0; deshifrimi kthen bashkësinë e rrënjëve. |
| Çanta e shpinës (Merkle–Hellman) | Pyetje provimi · procedurë plotësuese | P05, E1.6, E2.6, E3.6, E4.6 | `q = 5569, k = 2228, Y = (4456, 2230, 6, 3353, 4482, 2282, 3449, 210, 3769, 1973)` | Alfabeti me 32 simbole, dy shkronja për bllok (10 bitë); hapësirë si mbushje kur gjatësia është tek. |
| Ndarja e sekretit e Shamir-it | Pyetje provimi · procedurë plotësuese | P05, E1.7, E2.7, E4.7 | `p = 31, t = 3, n = 5 (koeficientë të rinj të rastësishëm për çdo sekret)` | Çdo shkronjë (0–25) është një sekret në ℤ₃₁; n = 5 pjesë, pragu t = 3; rindërtim me t pjesët e para. |
| ElGamal | Pyetje provimi · procedurë plotësuese | P05, E4.5 | `q = 1279, g = 69, a = 976` | Një shkronjë për bllok me P = indeksi + 1 (A = 1); k i ri i rastësishëm për çdo bllok. |

## 6. Parametrat

| Parametri | Vlera |
| --- | --- |
| Burimi i mesazhit | korpusi shqip i laboratorit |
| Gjatësitë (shkronja) | 64, 256, 1024, 4096 |
| Fara | 2026 |
| Përsëritje | 30 |
| Ngrohje | 5 paketa |
| Kohëzgjatja minimale e paketës | 2 ms |
| Metrikat | Koha dhe rendimenti, Korrektësia e kthimit, Gjatësitë, Frekuenca dhe entropia, Çelësat, Vetitë teorike |
| Mjedisi | Node.js v24.12.0 (V8) · win32 x64 |
| Bërthama logjike | 8 |
| Kohëzgjatja e eksperimentit | 11,2 s |

## 7. Rezultatet

### Koha (mediana dhe IQR për veprim)

| Algoritmi | Shkronja | Shifrimi | IQR | Deshifrimi | IQR | µs/shkronjë (shifrim) | Rendimenti | Paketa |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Shifra e Cezarit | 64 | 288 ns | 276 ns–305 ns | 321 ns | 302 ns–367 ns | 0,0045 | 222 mln/s | 4096 |
| Shifra e Cezarit | 256 | 1,07 µs | 1,04 µs–1,49 µs | 1,22 µs | 1,14 µs–1,26 µs | 0,0042 | 240 mln/s | 1024 |
| Shifra e Cezarit | 1024 | 4,47 µs | 4,15 µs–4,94 µs | 4,76 µs | 4,64 µs–5,18 µs | 0,0044 | 229 mln/s | 512 |
| Shifra e Cezarit | 4096 | 18 µs | 16,9 µs–21,4 µs | 19,9 µs | 18,9 µs–21,9 µs | 0,0044 | 228 mln/s | 128 |
| Shifra afine | 64 | 166 ns | 156 ns–182 ns | 262 ns | 255 ns–315 ns | 0,0026 | 386 mln/s | 6144 |
| Shifra afine | 256 | 736 ns | 694 ns–939 ns | 1,1 µs | 1,03 µs–1,3 µs | 0,0029 | 348 mln/s | 1536 |
| Shifra afine | 1024 | 2,87 µs | 2,72 µs–3,16 µs | 3,97 µs | 3,85 µs–4,65 µs | 0,0028 | 357 mln/s | 896 |
| Shifra afine | 4096 | 11,9 µs | 11,2 µs–15,1 µs | 17,1 µs | 16 µs–19,6 µs | 0,0029 | 344 mln/s | 256 |
| Hill 2×2 | 64 | 296 ns | 290 ns–340 ns | 302 ns | 284 ns–339 ns | 0,0046 | 216 mln/s | 4096 |
| Hill 2×2 | 256 | 1,17 µs | 1,14 µs–1,43 µs | 1,17 µs | 1,08 µs–1,24 µs | 0,0046 | 219 mln/s | 2048 |
| Hill 2×2 | 1024 | 5,04 µs | 4,67 µs–5,9 µs | 4,6 µs | 4,4 µs–5,48 µs | 0,0049 | 203 mln/s | 448 |
| Hill 2×2 | 4096 | 19,7 µs | 19 µs–22,1 µs | 19,2 µs | 17,8 µs–23,1 µs | 0,0048 | 208 mln/s | 128 |
| Playfair | 64 | 1,06 µs | 1,01 µs–1,21 µs | 1,05 µs | 1 µs–1,27 µs | 0,0166 | 60,3 mln/s | 1536 |
| Playfair | 256 | 4,13 µs | 3,97 µs–4,38 µs | 4,06 µs | 3,86 µs–5,53 µs | 0,0161 | 62 mln/s | 384 |
| Playfair | 1024 | 18,7 µs | 17,9 µs–20,1 µs | 18,6 µs | 17,7 µs–21,3 µs | 0,0182 | 54,8 mln/s | 128 |
| Playfair | 4096 | 95,6 µs | 92,1 µs–111 µs | 92,2 µs | 88,3 µs–98,6 µs | 0,0233 | 42,8 mln/s | 24 |
| Vigenère | 64 | 290 ns | 264 ns–313 ns | 370 ns | 332 ns–419 ns | 0,0045 | 221 mln/s | 4608 |
| Vigenère | 256 | 1,07 µs | 1,01 µs–1,15 µs | 1,38 µs | 1,28 µs–1,51 µs | 0,0042 | 239 mln/s | 2048 |
| Vigenère | 1024 | 4,06 µs | 3,89 µs–4,4 µs | 5,32 µs | 5,09 µs–6,36 µs | 0,004 | 252 mln/s | 512 |
| Vigenère | 4096 | 17 µs | 16,2 µs–18,5 µs | 22,7 µs | 21,2 µs–27,7 µs | 0,0042 | 240 mln/s | 192 |
| Vernam / One-Time Pad | 64 | 888 ns | 812 ns–982 ns | 916 ns | 866 ns–1,04 µs | 0,0139 | 72,1 mln/s | 1536 |
| Vernam / One-Time Pad | 256 | 2,33 µs | 2,06 µs–2,73 µs | 2,2 µs | 2,02 µs–2,47 µs | 0,0091 | 110 mln/s | 256 |
| Vernam / One-Time Pad | 1024 | 7,58 µs | 6,68 µs–8,69 µs | 7,78 µs | 7 µs–8,59 µs | 0,0074 | 135 mln/s | 64 |
| Vernam / One-Time Pad | 4096 | 31,8 µs | 29,7 µs–36,7 µs | 34,1 µs | 30,1 µs–38,2 µs | 0,0078 | 129 mln/s | 16 |
| Pohlig–Hellman (shifra me eksponent) | 64 | 18,3 µs | 17 µs–21,3 µs | 12,7 µs | 12,3 µs–15,1 µs | 0,2864 | 3,49 mln/s | 128 |
| Pohlig–Hellman (shifra me eksponent) | 256 | 66,7 µs | 63 µs–74 µs | 52,9 µs | 50,5 µs–63,6 µs | 0,2604 | 3,84 mln/s | 32 |
| Pohlig–Hellman (shifra me eksponent) | 1024 | 278 µs | 258 µs–323 µs | 207 µs | 195 µs–249 µs | 0,2715 | 3,68 mln/s | 14 |
| Pohlig–Hellman (shifra me eksponent) | 4096 | 1,16 ms | 1,02 ms–1,35 ms | 820 µs | 752 µs–927 µs | 0,2824 | 3,54 mln/s | 3 |
| RSA aritmetik dhe nënshkrimi | 64 | 29,5 µs | 28,3 µs–36,7 µs | 29,4 µs | 28 µs–36,6 µs | 0,4615 | 2,17 mln/s | 112 |
| RSA aritmetik dhe nënshkrimi | 256 | 121 µs | 115 µs–134 µs | 117 µs | 113 µs–122 µs | 0,4742 | 2,11 mln/s | 24 |
| RSA aritmetik dhe nënshkrimi | 1024 | 467 µs | 440 µs–518 µs | 502 µs | 463 µs–575 µs | 0,4563 | 2,19 mln/s | 5 |
| RSA aritmetik dhe nënshkrimi | 4096 | 1,95 ms | 1,81 ms–2,37 ms | 2,15 ms | 1,92 ms–2,35 ms | 0,4766 | 2,1 mln/s | 2 |
| Rabin | 64 | 398 ns | 380 ns–515 ns | 158 µs | 143 µs–180 µs | 0,0062 | 161 mln/s | 3072 |
| Rabin | 256 | 1,69 µs | 1,46 µs–1,94 µs | 614 µs | 562 µs–796 µs | 0,0066 | 151 mln/s | 512 |
| Rabin | 1024 | 6,39 µs | 6,14 µs–7,3 µs | 2,75 ms | 2,3 ms–3,31 ms | 0,0062 | 160 mln/s | 128 |
| Rabin | 4096 | 28,1 µs | 24,1 µs–38,7 µs | 11,5 ms | 10,8 ms–12,4 ms | 0,0069 | 146 mln/s | 48 |
| Çanta e shpinës (Merkle–Hellman) | 64 | 2,53 µs | 2,33 µs–3,07 µs | 4,97 µs | 4,4 µs–6,01 µs | 0,0396 | 25,3 mln/s | 128 |
| Çanta e shpinës (Merkle–Hellman) | 256 | 9,92 µs | 9,37 µs–12 µs | 20,1 µs | 18,6 µs–23,1 µs | 0,0388 | 25,8 mln/s | 256 |
| Çanta e shpinës (Merkle–Hellman) | 1024 | 48,7 µs | 45,1 µs–53,5 µs | 88 µs | 84,8 µs–114 µs | 0,0476 | 21 mln/s | 40 |
| Çanta e shpinës (Merkle–Hellman) | 4096 | 203 µs | 195 µs–239 µs | 362 µs | 335 µs–437 µs | 0,0495 | 20,2 mln/s | 7 |
| Ndarja e sekretit e Shamir-it | 64 | 343 µs | 324 µs–380 µs | 98,9 µs | 83,5 µs–115 µs | 5,3594 | 187 mijë/s | 3 |
| Ndarja e sekretit e Shamir-it | 256 | 1,33 ms | 1,29 ms–1,59 ms | 346 µs | 317 µs–430 µs | 5,2071 | 192 mijë/s | 2 |
| Ndarja e sekretit e Shamir-it | 1024 | 5,88 ms | 5,31 ms–6,78 ms | 1,36 ms | 1,28 ms–1,59 ms | 5,7447 | 174 mijë/s | 1 |
| Ndarja e sekretit e Shamir-it | 4096 | 23,6 ms | 21,9 ms–25,5 ms | 6,08 ms | 5,46 ms–6,67 ms | 5,7559 | 174 mijë/s | 1 |
| ElGamal | 64 | 298 µs | 268 µs–382 µs | 51,5 µs | 47,3 µs–63,3 µs | 4,6585 | 215 mijë/s | 7 |
| ElGamal | 256 | 1,19 ms | 1,09 ms–1,52 ms | 206 µs | 188 µs–239 µs | 4,6549 | 215 mijë/s | 2 |
| ElGamal | 1024 | 4,66 ms | 4,26 ms–5,49 ms | 825 µs | 773 µs–926 µs | 4,5462 | 220 mijë/s | 1 |
| ElGamal | 4096 | 20,4 ms | 19,2 ms–23,9 ms | 3,49 ms | 3,19 ms–4,08 ms | 4,9752 | 201 mijë/s | 1 |

### Korrektësia dhe gjatësitë (mesazhi më i gjatë)

| Algoritmi | Kthim i saktë | Njësi | Mbushje | Dalja | Bajtë | Shënim |
| --- | --- | --- | --- | --- | --- | --- |
| Shifra e Cezarit | po | 4096 shkronja | 0 | 4096 shkronja | 4096 |  |
| Shifra afine | po | 4096 shkronja | 0 | 4096 shkronja | 4096 |  |
| Hill 2×2 | po | 2048 çifte | 0 | 4096 shkronja | 4096 |  |
| Playfair | po | 2068 çifte | 40 | 4136 shkronja | 4136 |  |
| Vigenère | po | 4096 shkronja | 0 | 4096 shkronja | 4096 |  |
| Vernam / One-Time Pad | po | 20480 bitë | 0 | 20480 bitë | 20480 |  |
| Pohlig–Hellman (shifra me eksponent) | po | 4096 blloqe | 0 | 4096 numra | 14534 |  |
| RSA aritmetik dhe nënshkrimi | po | 4096 blloqe | 0 | 4096 numra | 20156 |  |
| Rabin | po | 4096 blloqe | 0 | 4096 numra | 13863 | kandidat unik: 100% |
| Çanta e shpinës (Merkle–Hellman) | po | 2048 blloqe | 0 | 2048 numra | 9723 |  |
| Ndarja e sekretit e Shamir-it | po | 4096 sekrete | 0 | 20480 pjesë | 95663 |  |
| ElGamal | po | 4096 blloqe | 0 | 8192 numra | 33888 |  |

### Frekuenca

| Algoritmi | IC hapur → shifruar | Entropia (bit) | Profili |
| --- | --- | --- | --- |
| Shifra e Cezarit | 0,0787 → 0,0787 | 4,061 → 4,061 | ruhet |
| Shifra afine | 0,0787 → 0,0787 | 4,061 → 4,061 | ruhet |
| Hill 2×2 | 0,0787 → 0,0427 | 4,061 → 4,615 | ndryshon |
| Playfair | 0,0787 → 0,0588 | 4,061 → 4,347 | ndryshon |
| Vigenère | 0,0787 → 0,0461 | 4,061 → 4,542 | ndryshon |
| Vernam / One-Time Pad | 0,0787 → 0,0313 | 4,061 → 4,993 | bitë 1: 49,7% |
| Pohlig–Hellman (shifra me eksponent) | 0,0787 → 0,0787 | 4,061 → 4,061 | ruhet |
| RSA aritmetik dhe nënshkrimi | 0,0787 → 0,0787 | 4,061 → 4,061 | ruhet |
| Rabin | 0,0787 → 0,0787 | 4,061 → 4,061 | ruhet |
| Çanta e shpinës (Merkle–Hellman) | 0,0787 → 0,01 | 4,061 → 7,185 | ndryshon |
| Ndarja e sekretit e Shamir-it | 0,0787 → 0,0323 | 4,061 → 4,953 | ndryshon |
| ElGamal | 0,0787 → 0,0008 | 4,061 → 10,167 | ndryshon |

### Gjenerimi i çelësit

| Algoritmi | Mediana | IQR |
| --- | --- | --- |
| Shifra e Cezarit | 4,52 µs | 4,33 µs–5,51 µs |
| Shifra afine | 10,4 µs | 9,12 µs–11,8 µs |
| Hill 2×2 | 51,3 µs | 37,9 µs–59,3 µs |
| Playfair | 26,5 µs | 25,9 µs–31,3 µs |
| Vigenère | 20,8 µs | 19,7 µs–33,5 µs |
| Pohlig–Hellman (shifra me eksponent) | 53,7 µs | 47,8 µs–63,2 µs |
| RSA aritmetik dhe nënshkrimi | 69,5 µs | 62,7 µs–75,1 µs |
| Rabin | 57,1 µs | 51,5 µs–68,1 µs |
| Çanta e shpinës (Merkle–Hellman) | 107 µs | 98,1 µs–121 µs |
| ElGamal | 79,7 µs | 70 µs–93,5 µs |

### Vetitë teorike (jo të matura)

| Algoritmi | Kompleksiteti | Hapësira e çelësave | Veti ose kufizim |
| --- | --- | --- | --- |
| Shifra e Cezarit | Θ(N) për N shkronja. | 26 zhvendosje, përfshirë identitetin (k = 0). | Zëvendësimi i pandryshueshëm rietiketon frekuencat; figura e renditur e histogramit ruhet. |
| Shifra afine | Θ(N); inversi a⁻¹ llogaritet një herë me Euklidin. | φ(26)·26 = 12·26 = 312 çelësa. | Zëvendësimi i pandryshueshëm ruan figurën e renditur të frekuencave. Dy çifte të njohura mjaftojnë zakonisht për çelësin (P11–P14). |
| Hill 2×2 | Θ(N); A⁻¹ llogaritet një herë. | 6·(169 − 1)·(169 − 13) = 157 248 matrica të kthyeshme (mod 2 dhe mod 13). | Lineariteti lidh çiftet e hapura me ato të shifruara: dy kolona të njohura me matricë të kthyeshme japin A. |
| Playfair | Θ(N) pas ndërtimit të tabelës 5×5. | 25! renditje para barasvlerave dhe kufizimit të fjalëve-çelës; një katror përfaqësohet nga shumë fjalë. | Struktura e çifteve dhe mbushja ndryshojnë statistikën; rikthimi i X-ve të shtuara kërkon kontekst. |
| Vigenère | Θ(N), pas leximit të çelësit. | 26^L vargje çelësi me gjatësi fikse L. | Përsëritja e çelësit krijon periodicitet; fjalët e një fjalori nuk kanë shpërndarje uniforme. |
| Vernam / One-Time Pad | Θ(N) për N bitë. | Një segment uniform prej N bitësh ka 2^N mundësi. | Fshehtësia e përsosur varet nga kushtet e OTP; ripërdorimi i çelësit jep C₁ ⊕ C₂ = M₁ ⊕ M₂. |
| Pohlig–Hellman (shifra me eksponent) | O(B) shumëzime modulare për bllok, ku B është numri i bitëve të eksponentit. | Për p fiks ka φ(p − 1) klasa eksponentësh të kthyeshëm modulo p − 1. | Determinist. Njohja e e dhe p lejon gjetjen e d me Euklid. |
| RSA aritmetik dhe nënshkrimi | O(B) shumëzime modulare për fuqi; kostoja e çelësave ndahet nga veprimi me bllok. | Varet nga madhësia e primeve; çelësat e vegjël të tezës janë vetëm ilustrues. | Determinist pa kodim të rastësishëm; n i vogël faktorizohet menjëherë. |
| Rabin | Shifrim me një katror modular; kthimi kërkon rrënjë lokale dhe CRT. | Varet nga madhësia e primeve p, q. | Kthimi është shumëvlerësh; pa informacion shtesë s’zgjidhet një kandidat i vetëm. |
| Çanta e shpinës (Merkle–Hellman) | O(h) për bllok me h pesha kur çelësi është gati; këtu h = 10. | Varet nga zgjedhja e W, q dhe k. | Superrritja e bën të kthyeshëm vargun privat; skema bazë historike ka dobësi të njohura. |
| Ndarja e sekretit e Shamir-it | O(nt) për n pjesë me Horner; O(t²) për interpolim të drejtpërdrejtë. | Për çdo t − 1 pjesë, çdo vlerë e s mbetet e mundshme (p mundësi). | Pragu t dhe koeficientët uniformë përcaktojnë fshehtësinë; skema bazë nuk vërteton autenticitet. |
| ElGamal | Dy fuqi për shifrim, një për sekretin në kthim dhe një invers. | a ∈ {1, …, q − 2}; vetitë varen nga grupi. | Shifrimi ndryshon me k; nuk siguron vetë integritet. Ripërdorimi i k zbulon raportin e mesazheve. |

## 8. Analiza krahasuese

- *[eksperimentale]* Në 4096 shkronja, koha mediane e shifrimit për shkronjë ishte më e ulët te Shifra afine (2,91 ns) dhe më e lartë te Ndarja e sekretit e Shamir-it (5,76 µs), rreth 1980 herë më shumë. Edhe ndaj algoritmit të dytë në renditje (Vigenère) dallimi është i qartë: intervalet ndërkuartilore nuk mbivendosen.
- *[eksperimentale]* Në 4096 shkronja, koha mediane e deshifrimit për shkronjë ishte më e ulët te Shifra afine (4,19 ns) dhe më e lartë te Rabin (2,81 µs), rreth 671 herë më shumë. Dallimi ndaj algoritmit të dytë në renditje (Hill 2×2) nuk është i qartë: intervalet ndërkuartilore mbivendosen.
- *[eksperimentale]* Rabin: deshifrimi ishte rreth 409 herë më i ngadaltë. Shifrimi është një katror; kthimi kërkon dy fuqizime, kontroll të rrënjëve dhe katër kombinime CRT.
- *[eksperimentale]* Çanta e shpinës (Merkle–Hellman): deshifrimi ishte rreth 1,8 herë më i ngadaltë. Deshifrimi shumëzon me h, zbërthen shumën me algoritmin lakmitar mbi dhjetë pesha dhe rindërton dy simbole.
- *[eksperimentale]* Ndarja e sekretit e Shamir-it: shifrimi ishte rreth 3,9 herë më i ngadaltë. Krijimi i pjesëve gjeneron koeficientë të rinj me crypto.getRandomValues dhe vlerëson polinomin në pesë pika; rindërtimi përdor tri pjesë.
- *[eksperimentale]* ElGamal: shifrimi ishte rreth 5,8 herë më i ngadaltë. Shifrimi bën dy fuqizime dhe gjeneron k; deshifrimi bën një fuqizim dhe një invers.
- *[eksperimentale]* Shifra e Cezarit: pjerrësia log–log e kohës së shifrimit ndaj gjatësisë është 1 (R² = 1), pra rritje afërsisht lineare.
- *[eksperimentale]* Shifra afine: pjerrësia log–log e kohës së shifrimit ndaj gjatësisë është 1,02 (R² = 1), pra rritje afërsisht lineare.
- *[eksperimentale]* Hill 2×2: pjerrësia log–log e kohës së shifrimit ndaj gjatësisë është 1,01 (R² = 1), pra rritje afërsisht lineare.
- *[eksperimentale]* Playfair: pjerrësia log–log e kohës së shifrimit ndaj gjatësisë është 1,08 (R² = 0,998), pra rritje afërsisht lineare.
- *[eksperimentale]* Vigenère: pjerrësia log–log e kohës së shifrimit ndaj gjatësisë është 0,98 (R² = 1), pra rritje afërsisht lineare.
- *[eksperimentale]* Vernam / One-Time Pad: pjerrësia log–log e kohës së shifrimit ndaj gjatësisë është 0,86 (R² = 0,992), pra rritje afërsisht lineare.
- *[eksperimentale]* Pohlig–Hellman (shifra me eksponent): pjerrësia log–log e kohës së shifrimit ndaj gjatësisë është 1 (R² = 0,999), pra rritje afërsisht lineare.
- *[eksperimentale]* RSA aritmetik dhe nënshkrimi: pjerrësia log–log e kohës së shifrimit ndaj gjatësisë është 1 (R² = 1), pra rritje afërsisht lineare.
- *[eksperimentale]* Rabin: pjerrësia log–log e kohës së shifrimit ndaj gjatësisë është 1,02 (R² = 1), pra rritje afërsisht lineare.
- *[eksperimentale]* Çanta e shpinës (Merkle–Hellman): pjerrësia log–log e kohës së shifrimit ndaj gjatësisë është 1,06 (R² = 0,999), pra rritje afërsisht lineare.
- *[eksperimentale]* Ndarja e sekretit e Shamir-it: pjerrësia log–log e kohës së shifrimit ndaj gjatësisë është 1,02 (R² = 1), pra rritje afërsisht lineare.
- *[eksperimentale]* ElGamal: pjerrësia log–log e kohës së shifrimit ndaj gjatësisë është 1,01 (R² = 1), pra rritje afërsisht lineare.
- *[eksperimentale]* Kontrolli i kthimit kaloi në 48 nga 48 kombinime algoritëm × gjatësi.
- *[eksperimentale]* Rabin: blloku origjinal ishte gjithmonë ndër rrënjët e kthyera (kontroll anëtarësie). Në të gjitha blloqet vetëm një nga rrënjët ra në intervalin 0–25. Kjo vjen nga profili me një shkronjë për bllok (m² < n), jo nga vetë skema: pa një kufizim të tillë kthimi mbetet shumëvlerësh.
- *[metodologjike]* Përgatitja shtoi mbushje te Playfair; për këto algoritme kthimi rikthen tekstin e përgatitur, jo domosdoshmërisht tekstin fillestar karakter për karakter.
- *[eksperimentale]* Shifra e Cezarit: 4096 shkronja → 4096 shkronja → 4096 shkronja në dalje, 4096 bajtë në serializim tekstual (1 bajtë për shkronjë hyrëse).
- *[eksperimentale]* Shifra afine: 4096 shkronja → 4096 shkronja → 4096 shkronja në dalje, 4096 bajtë në serializim tekstual (1 bajtë për shkronjë hyrëse).
- *[eksperimentale]* Hill 2×2: 4096 shkronja → 2048 çifte → 4096 shkronja në dalje, 4096 bajtë në serializim tekstual (1 bajtë për shkronjë hyrëse).
- *[eksperimentale]* Playfair: 4096 shkronja → 2068 çifte (40 mbushje) → 4136 shkronja në dalje, 4136 bajtë në serializim tekstual (1,01 bajtë për shkronjë hyrëse).
- *[eksperimentale]* Vigenère: 4096 shkronja → 4096 shkronja → 4096 shkronja në dalje, 4096 bajtë në serializim tekstual (1 bajtë për shkronjë hyrëse).
- *[eksperimentale]* Vernam / One-Time Pad: 4096 shkronja → 20480 bitë → 20480 bitë në dalje, 20480 bajtë në serializim tekstual (5 bajtë për shkronjë hyrëse).
- *[eksperimentale]* Pohlig–Hellman (shifra me eksponent): 4096 shkronja → 4096 blloqe → 4096 numra në dalje, 14534 bajtë në serializim tekstual (3,55 bajtë për shkronjë hyrëse).
- *[eksperimentale]* RSA aritmetik dhe nënshkrimi: 4096 shkronja → 4096 blloqe → 4096 numra në dalje, 20156 bajtë në serializim tekstual (4,92 bajtë për shkronjë hyrëse).
- *[eksperimentale]* Rabin: 4096 shkronja → 4096 blloqe → 4096 numra në dalje, 13863 bajtë në serializim tekstual (3,38 bajtë për shkronjë hyrëse).
- *[eksperimentale]* Çanta e shpinës (Merkle–Hellman): 4096 shkronja → 2048 blloqe → 2048 numra në dalje, 9723 bajtë në serializim tekstual (2,37 bajtë për shkronjë hyrëse).
- *[eksperimentale]* Ndarja e sekretit e Shamir-it: 4096 shkronja → 4096 sekrete → 20480 pjesë në dalje, 95663 bajtë në serializim tekstual (23,36 bajtë për shkronjë hyrëse).
- *[eksperimentale]* ElGamal: 4096 shkronja → 4096 blloqe → 8192 numra në dalje, 33888 bajtë në serializim tekstual (8,27 bajtë për shkronjë hyrëse).
- *[eksperimentale]* Shifra e Cezarit: IC 0,0787 → 0,0787, entropia 4,061 → 4,061 bit/shkronjë (maksimumi log₂26 ≈ 4,700). Profili i renditur i frekuencave ruhet tërësisht: shkronjat vetëm rietiketohen, ndaj analiza e frekuencës mbetet e zbatueshme.
- *[eksperimentale]* Shifra afine: IC 0,0787 → 0,0787, entropia 4,061 → 4,061 bit/shkronjë (maksimumi log₂26 ≈ 4,700). Profili i renditur i frekuencave ruhet tërësisht: shkronjat vetëm rietiketohen, ndaj analiza e frekuencës mbetet e zbatueshme.
- *[eksperimentale]* Hill 2×2: IC 0,0787 → 0,0427, entropia 4,061 → 4,615 bit/shkronjë (maksimumi log₂26 ≈ 4,700). Profili i renditur ndryshon; IC ulet drejt vlerës uniforme 1/26 ≈ 0,0385.
- *[eksperimentale]* Playfair: IC 0,0787 → 0,0588, entropia 4,061 → 4,347 bit/shkronjë (maksimumi log₂26 ≈ 4,700). Profili i renditur ndryshon; IC ulet drejt vlerës uniforme 1/26 ≈ 0,0385.
- *[eksperimentale]* Vigenère: IC 0,0787 → 0,0461, entropia 4,061 → 4,542 bit/shkronjë (maksimumi log₂26 ≈ 4,700). Profili i renditur ndryshon; IC ulet drejt vlerës uniforme 1/26 ≈ 0,0385.
- *[eksperimentale]* Vernam / One-Time Pad: 49,7% e bitëve të daljes janë 1; entropia e grupeve me 5 bitë është 4,993 bit (maksimumi 5). Kjo përshkruan vetëm kampionin dhe nuk provon fshehtësi të përsosur.
- *[eksperimentale]* Pohlig–Hellman (shifra me eksponent): 25 vlera të ndryshme në dalje, entropia 4,061 bit për vlerë. Profili i renditur i frekuencave ruhet: me një shkronjë për bllok dhe shifrim determinist, skema sillet si zëvendësim i pandryshueshëm pavarësisht aritmetikës modulare.
- *[eksperimentale]* RSA aritmetik dhe nënshkrimi: 25 vlera të ndryshme në dalje, entropia 4,061 bit për vlerë. Profili i renditur i frekuencave ruhet: me një shkronjë për bllok dhe shifrim determinist, skema sillet si zëvendësim i pandryshueshëm pavarësisht aritmetikës modulare.
- *[eksperimentale]* Rabin: 25 vlera të ndryshme në dalje, entropia 4,061 bit për vlerë. Profili i renditur i frekuencave ruhet: me një shkronjë për bllok dhe shifrim determinist, skema sillet si zëvendësim i pandryshueshëm pavarësisht aritmetikës modulare.
- *[eksperimentale]* Çanta e shpinës (Merkle–Hellman): 245 vlera të ndryshme në dalje, entropia 7,185 bit për vlerë. Profili i renditur nuk ruhet.
- *[eksperimentale]* Ndarja e sekretit e Shamir-it: 31 vlera të ndryshme në dalje, entropia 4,953 bit për vlerë. Profili i renditur nuk ruhet.
- *[eksperimentale]* ElGamal: 1273 vlera të ndryshme në dalje, entropia 10,167 bit për vlerë. Profili i renditur nuk ruhet.
- *[eksperimentale]* Gjenerimi i një çelësi të vlefshëm (mediana): Shifra e Cezarit 4,52 µs; Shifra afine 10,4 µs; Vigenère 20,8 µs; Playfair 26,5 µs; Hill 2×2 51,3 µs; Pohlig–Hellman (shifra me eksponent) 53,7 µs; Rabin 57,1 µs; RSA aritmetik dhe nënshkrimi 69,5 µs; ElGamal 79,7 µs; Çanta e shpinës (Merkle–Hellman) 107 µs. Skemat me numra të thjeshtë kërkojnë testim primaliteti, ndaj kostoja e tyre varet edhe nga rastësia.
- *[metodologjike]* Vernam / One-Time Pad dhe Ndarja e sekretit e Shamir-it: materiali i rastësishëm (çelësi njëpërdorimësh, përkatësisht koeficientët e polinomit) gjenerohet për çdo mesazh; kostoja e tij hyn në kohën e shifrimit dhe nuk matet veç si gjenerim çelësi.

## 9. Kufizimet

- Matjet vlejnë për këtë mjedis (Node.js, win32 x64) dhe për parametrat mësimorë të zgjedhur; ato nuk përgjithësohen në zbatime reale.
- Koha e matur nuk tregon nivelin e sigurisë. Një algoritëm i shpejtë nuk është për këtë arsye më pak i sigurt, dhe anasjelltas.
- Njësitë e përpunimit ndryshojnë (shkronja, çifte, bitë, blloqe); krahasimi bëhet për shkronjë hyrëse të së njëjtës ngarkesë.
- Kompilimi JIT, mbledhja e mbeturinave dhe proceset e tjera të pajisjes shtojnë zhurmë; për këtë arsye raportohen mediana dhe IQR.
- Shamir është skemë ndarjeje sekreti, jo shifër; krahasimi i kohës me shifrat është vetëm operacional.
- Te Vernam çelësi u gjenerua i ri për çdo mesazh. Fshehtësia e përsosur kërkon gjithashtu që çelësi të mbetet sekret dhe të mos ripërdoret kurrë; testi i kthimit provon vetëm XOR-in.
- Skemat me blloqe përdorin një shkronjë për bllok dhe module të vegjël; kjo është zgjedhje mësimore dhe e bën kostoja për shkronjë të varet nga moduli.
- ElGamal përdor P = indeksi + 1, sepse 0 nuk i përket grupit shumëzues.

## 10. Konkluzionet

- Të gjitha algoritmet e ekzekutuara rikthyen hyrjen e përgatitur (48/48); te Rabin kjo nënkupton anëtarësi në bashkësinë e rrënjëve.
- Në 4096 shkronja, koha mediane e shifrimit për shkronjë ishte më e ulët te Shifra afine (2,91 ns) dhe më e lartë te Ndarja e sekretit e Shamir-it (5,76 µs), rreth 1980 herë më shumë.
- Profili i frekuencave u ruajt nga: Shifra e Cezarit, Shifra afine, Pohlig–Hellman (shifra me eksponent), RSA aritmetik dhe nënshkrimi, Rabin. Këto skema mbeten të ndjeshme ndaj analizës së frekuencës në këtë përdorim.
- Profili i frekuencave ndryshoi te: Hill 2×2, Playfair, Vigenère, Vernam / One-Time Pad, Çanta e shpinës (Merkle–Hellman), Ndarja e sekretit e Shamir-it, ElGamal. Kjo nuk provon siguri; tregon vetëm që statistika e shkronjave të vetme u shpërnda në këtë kampion.
- Hipoteza: mbështetet. Në 4096 shkronja, mediana ishte 11,9 µs për Shifra afine dhe 1,16 ms për Pohlig–Hellman (shifra me eksponent); intervalet ndërkuartilore nuk mbivendosen.
- Rezultatet eksperimentale dhe vetitë teorike raportohen veç; asnjë renditje sigurie nuk nxirret nga matjet e kohës.

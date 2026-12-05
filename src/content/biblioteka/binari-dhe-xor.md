---
title: Bitët, XOR-i dhe fshehtësia e përsosur
summary: Tabela e XOR-it, kodimi me 5 bitë, kushtet e One-Time Pad dhe pse ripërdorimi i çelësit e prish atë.
order: 7
sources: ['P24', 'B', 'E1.6', 'A']
provenance: perzier
algorithms: ['vernam', 'canta']
group: Bazat matematikore
---

## XOR

Në P24 gjenden formulat $C = m \oplus k$ dhe $m = C \oplus k$, bashkë me fillimin e tabelës së XOR-it. XOR prodhon 1 kur bitët ndryshojnë:

| m | k | m ⊕ k |
|---|---|---|
| 0 | 0 | 0 |
| 0 | 1 | 1 |
| 1 | 0 | 1 |
| 1 | 1 | 0 |

Vetia $(m \oplus k) \oplus k = m$ rrjedh nga $k \oplus k = 0$. Kjo është arsyeja pse i njëjti veprim shifron dhe deshifron.

**B · ushtrimi i 12 nëntorit.** $C = 10110$, $K = 01101$ japin $M = 11011$. Në drejtimin tjetër, $11011 \oplus 01101 = 10110$. Në praktikën e 13 nëntorit: $10111 \oplus 11001 = 01110$ (O) dhe $00101 \oplus 01000 = 01101$ (N).

## Shkronja me 5 bitë

Me $A = 0, \dots, Z = 25$ çdo shkronjë zë 5 bitë, nga biti i lartë te i ulëti: N = 13 = 01101. Pesë bitë kanë 32 vlera; 26 janë shkronja. Te [çanta e shpinës](/eksploro/canta/) teza i plotëson gjashtë vlerat e mbetura: bosh = 26, ? = 27, ! = 28, pikë = 29, apostrof = 30, $ = 31. Te Vernam laboratori shfaq vlerat 26–31 si `#26`…`#31`, sepse dalja e XOR-it nuk është gjithmonë shkronjë.

> **T ·** Zerot në fillim ruhen: $001 \oplus 001 = 000$. Dy vargje me gjatësi të ndryshme refuzohen.

## Kushtet e One-Time Pad [A · Shannon]

Vernam bëhet OTP me fshehtësi të përsosur kur çelësi:

1. ka bitë uniformë dhe të pavarur nga mesazhi;
2. është të paktën sa mesazhi;
3. përdoret vetëm një herë;
4. mbetet sekret.

Atëherë çdo mesazh me të njëjtën gjatësi është njëlloj i mundshëm për një kundërshtar që sheh vetëm $C$. Një test i suksesshëm kthimi provon vetëm funksionimin e XOR-it, jo këto kushte. Kur çelësi jepet me dorë, ndërfaqja nuk mund të verifikojë që është i rastësishëm dhe i papërdorur.

## Ripërdorimi i çelësit

Nëse i njëjti $k$ shifron dy mesazhe:

$$C_1 \oplus C_2 = (M_1 \oplus k) \oplus (M_2 \oplus k) = M_1 \oplus M_2.$$

Çelësi zhduket. Kush njeh ose hamendëson $M_1$ merr $k = C_1 \oplus M_1$ dhe pastaj $M_2$. Skeda “Kriptanaliza” te [Vernam](/eksploro/vernam/) e demonstron këtë, e shënuar qartë si demonstrim dobësie.

Burimi akademik: Shannon, C. E. (1949). *Communication Theory of Secrecy Systems*. Bell System Technical Journal, 28(4), 656–715.

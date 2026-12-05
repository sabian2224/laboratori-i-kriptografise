# Algorithm coverage

The scope is fixed by the Knowledge Base: 12 algorithms and nothing outside the course profile. Each algorithm has one of three coverage statuses:

| Status (in the UI) | Meaning |
| --- | --- |
| **Metodë e kursit** | The method is developed in the course notes (P) and implemented as taught. |
| **Pjesërisht në kurs** | Partly developed in the notes. The missing operations come from the Knowledge Base's technical notes [T/A] and are labelled. |
| **Pyetje provimi · procedurë plotësuese** | Appears only as an exam question. The full procedure comes from the literature [A] and is labelled. |

## Summary

| Algorithm | Status | Operations | Exercises | Cryptanalysis |
| --- | --- | --- | --- | --- |
| Shifra e Cezarit | Course | encrypt, decrypt | 2 | Brute force over 26 shifts ranked by χ²; frequency analysis |
| Shifra afine | Course | encrypt, decrypt | 5 | Known plaintext (two pairs → linear system, P11–P13); brute force over 312 keys |
| Hill 2×2 | Course | encrypt, decrypt | 5 | Known plaintext: A = C·P⁻¹ mod 26 |
| Playfair | Partial | encrypt, decrypt | 4 | Digram statistics and structural tells (no doubled pair, no J) |
| Vigenère | Course | encrypt, decrypt | 3 | Index of coincidence per period, key guess by column, repeated-key weakness |
| Vernam / One-Time Pad | Partial | encrypt, decrypt | 3 | **Vulnerability demo**: key reuse (C₁ ⊕ C₂ = M₁ ⊕ M₂) and the OTP conditions |
| Pohlig–Hellman (exponent cipher) | Course | encrypt, decrypt | 6 | — (shows d from e and p, i.e. a symmetric scheme) |
| RSA (arithmetic) and signature | Exam · supplementary | encrypt, decrypt, sign, verify | 4 | — (Fermat factorisation of n is part of the trace) |
| Rabin | Exam · supplementary | encrypt, decrypt (set of roots) | 3 | — |
| Merkle–Hellman knapsack | Exam · supplementary | encrypt, decrypt | 3 | — (historical break noted) |
| Shamir secret sharing | Exam · supplementary | create shares, reconstruct | 3 | — (threshold property shown) |
| ElGamal | Exam · supplementary | encrypt, decrypt | 2 | — |

That makes **43 exercises** in total. Each one runs through the same code as the workspace, and the test suite checks its exact output.

Hill is supported only as 2×2. The course has no completed 3×3 example, so a 3×3 version would not be grounded in the source.

## What every workspace provides

- The formulas, rendered with KaTeX in the course notation.
- Encrypt and decrypt, plus sign/verify or share/reconstruct where the scheme calls for them. A reverse button fills in the opposite operation with the current output.
- Key validation with an explanation in Albanian. Examples: gcd(a, 26) ≠ 1 for affine; a non-invertible determinant for Hill; gcd(e, p − 1) ≠ 1; non-prime moduli; a non-superincreasing W; Rabin primes that are not ≡ 3 (mod 4).
- **Valid key generation** using `crypto.getRandomValues`. The generated keys are tested to be valid.
- A **step-by-step computation**, collapsible, with each step tagged by its source:

  | Algorithm | Steps shown |
  | --- | --- |
  | Affine | Euclid and back-substitution for a⁻¹ |
  | Hill | determinant, adjugate, inverse matrix, column-vector products |
  | Playfair | the square and the rule applied to each pair |
  | Pohlig–Hellman, RSA, ElGamal | square-and-multiply bit tables |
  | Rabin | local roots and CRT |
  | Knapsack | key relation and greedy decomposition |
  | Shamir | Lagrange weights |

- A **visualisation** for each algorithm:

  | Algorithm | Visualisation |
  | --- | --- |
  | Caesar | A–Z mapping with the input letters highlighted |
  | Affine | A–Z mapping that shows the bijection |
  | Hill | pair-by-pair stepper: A · column = raw ≡ reduced |
  | Playfair | 5×5 grid with highlighted pairs |
  | Vigenère | aligned M / K / C rows |
  | Vernam | XOR bit grid |
  | Pohlig–Hellman, RSA, ElGamal | square-and-multiply diagram |
  | Rabin | root set |
  | Knapsack | weight decomposition |
  | Shamir | polynomial plot through the shares |
  | ElGamal | block table |

- **Exercises** from the notes, the exam papers and practice. Each exercise opens in the workspace with `?ushtrim=<id>`. A chip shows whether the current output matches the expected answer.
- Copy and reset.

## Exercises by algorithm

| Algorithm | Source | Exercise | Expected output |
| --- | --- | --- | --- |
| Caesar | P01–P02 | ROMA with shift 3 | URPD |
| Caesar | P02, P07 | The P02 task, solved in P07 | MEETI INGIN PARIS |
| Affine | P10–P11 | JTUZJKT with (15, 11) | MELUMTE |
| Affine | E3.1 | Exam E3, question 1 | VJES HTAE VOGE L |
| Affine | E2.3 | Exam E2, question 3 | TEKSTIHAPUR |
| Affine | B | Practice, 12 November | SHUME MIRE |
| Affine | P11–P13 | Key found from GEZ | GEZUARFESTAT |
| Hill | P21 | Encrypt SUKSESE | AUUKKOJW |
| Hill | P22 | Decrypt WSDBBIHB | GAFORRJA |
| Hill | E1.2 | Exam E1, question 2 | ZEVENDESIM |
| Hill | E2.2 | Exam E2, question 2 | PREMTIMI |
| Hill | E3.3, B | Exam E3, question 3 | PESIMIST |
| Playfair | P06 | SECRET MESSAGE with KEYWORD | NORDKUNKQZPCND |
| Playfair | P01 | GH with the ALGEBRA square | BD |
| Playfair | E1.1 | Exam E1, question 1 | IEMIDIKTUARSHPETONIVETENDHESHOKETX |
| Playfair | E3.2, B | Exam E3, question 2 | DEZINFEKTIMIXISHTEOK |
| Vigenère | P24 | EBER with key TRIM | XSMD |
| Vigenère | P24, B | Homework with key MALI | USHT RIMP AKIN TERE SANT |
| Vigenère | E2.1 | Exam E2, question 1 | MALI I CAJTIT |
| Vernam | B | Exercise, 12 November | 11011 |
| Vernam | B | Block O (13 November) | 01110 |
| Vernam | B | Block N (13 November) | 01101 |
| Pohlig–Hellman | P16 | PO with p = 31, e = 7 | 23, 19 |
| Pohlig–Hellman | P17 | Decrypting PO | 15, 14 |
| Pohlig–Hellman | E1.3, B | Exam E1, question 3 | 3, 14, 18, 9, 4 |
| Pohlig–Hellman | P18 | Symbol with index 38 | 38 |
| Pohlig–Hellman | B | MALI with A = 1 (13 November) | 13, 1, 12, 9 |
| Pohlig–Hellman | B | LIBRI with A = 1 | 12, 9, 2, 18, 9 |
| RSA | E3.4, E2.5 | Exam E3, question 4 (a, b) | 123 |
| RSA | E3.4 | Question 4 (c): Bob's signature | 460 |
| RSA | E3.4 | Verifying the signature | 123 |
| RSA | E1.5 | Exam E1, question 5 | 222 |
| Rabin | E3.5 | Exam E3, question 5 | {62, 81, 128, 147} |
| Rabin | E1.4 | Exam E1, question 4 | {3, 41, 168, 206} |
| Rabin | E2.4 | Exam E2, question 4 | {41, 212, 225, 396} |
| Knapsack | E1.6 | Exam E1, question 6 | IKU! |
| Knapsack | E2.6 | Exam E2, question 6 | TOPI |
| Knapsack | E3.6 | Exam E3, question 6 (edge of photo, reading) | MOS! |
| Shamir | E1.7 | Exam E1, question 7 | s₁ = 7 · s₂ = 11 · s₁·s₂ mod 31 = 15 |
| Shamir | E2.7 | Exam E2, question 7 | s₁ = 6 · s₂ = 11 · s₁·s₂ mod 31 = 4 |
| Shamir | T | Creating shares with f(x) = 7 − x | (2, 5), (3, 4) |
| ElGamal | E4.5 | Exam E4, question 5 (reading with reservations) | (59, 42) |
| ElGamal | T | Decrypting (59, 42) | 12 |

## Cryptanalysis

These panels are educational demonstrations on the course's own ciphers:

- **Frequency analysis.** Letter frequencies of any text are compared against the laboratory's Albanian reference corpus, with IC and entropy. The reference frequencies describe this corpus after A–Z normalisation. They are not a national statistic.
- **Caesar.** All 26 shifts, ranked by χ² against the corpus frequencies. The panel states that the ranking is an aid, not a proof, especially for short texts.
- **Affine.**
  - Known plaintext: two letter pairs give a linear system, solved as in P11–P13. The example is GEZ / PTQNBGETRCBC.
  - Brute force over all 312 keys.
- **Vigenère.** IC for each candidate period, then a Caesar fit per column to guess the key. This shows why a repeated key is a weakness.
- **Hill.** Known plaintext: with two known pairs whose plaintext matrix is invertible, A = C·P⁻¹ mod 26. The example is HELPME with matrix (3 3; 2 5).
- **Playfair.** Digram statistics, plus structural tells that follow from the rules: no ciphertext pair has two identical letters, and J never appears.
- **Vernam — vulnerability demonstration.** Two messages are deliberately encrypted with the same key, and the panel shows that C₁ ⊕ C₂ = M₁ ⊕ M₂. The panel is clearly labelled as a demonstration of what *not* to do. It explains the conditions under which Vernam is a true One-Time Pad: the key is uniformly random, independent of the message, secret, at least as long as the message, and used once (Shannon, 1949). Outside this panel, OTP keys are never reused: the workspace and the research studio generate a fresh key for every message.

None of the attacks target real systems. They show why the course's ciphers are weak, using the course's own examples.

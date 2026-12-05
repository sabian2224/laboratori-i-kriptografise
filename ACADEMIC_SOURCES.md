# Academic sources

## Primary source

**Laboratori i Kriptografisë · Baza akademike e njohurive** (Knowledge Base, 33 pages, verified 4 December 2026). Prepared for this project from:

- the photographed notes of the Cryptography course at UAMD (Master i Shkencave Kompjuterike të Aplikuara);
- four exam papers that carry the name of the lecturer, Artur Baxhaku.

The Knowledge Base decides which algorithms the laboratory covers. It is also the source of the notation, the order of steps, the exercises and the test vectors. No algorithm outside its scope was added.

## Provenance codes

Every exercise, trace step, test and Biblioteka note carries one of these codes. The codes are shown in the UI as chips.

| Code | Meaning | How it is used |
| --- | --- | --- |
| **P** (P01–P24) | A photographed page of the course notes | Order of steps and notation. Some pages contain examples labelled “nga Gemini” (P09, P23). These are kept and labelled as practice, not as course material. |
| **E** (E1–E4, e.g. E3.3) | A question from one of the four exam papers | Input and requested output. When the result was recomputed, this is stated. |
| **B** | Practice from the November study conversations, partly recovered | Solved, started or proposed exercises |
| **K** | Study Kit and Albanian summary | Orientation only (derived material) |
| **A** | Supplementary academic knowledge (literature) | Procedures the course names but does not demonstrate |
| **T** | Technical check or recommendation from the Knowledge Base | Pseudocode, test design, error handling, study methodology |

### Course knowledge versus supplementary knowledge

- **Course knowledge (P, E):** the methods developed in the notes and the exam questions.
- **Supplementary knowledge (A, T):**
  - the missing procedures for algorithms that appear only as exam questions: Rabin decryption with CRT, Shamir reconstruction, ElGamal, the knapsack key relation, and Fermat factorisation for RSA;
  - the experimental methodology.

  Each workspace shows its status. Biblioteka notes are marked *kurs*, *plotësuese* (supplementary) or *e përzier* (mixed).

### Supplementary literature [A]

- Menezes, A. J., van Oorschot, P. C., Vanstone, S. A. *Handbook of Applied Cryptography*, CRC Press, 1996. Chapter 8: §8.2 RSA, §8.3 Rabin, §8.4 ElGamal, §8.6.1 Merkle–Hellman.
- Shamir, A. (1979). How to share a secret. *Communications of the ACM*, 22(11), 612–613.
- Shannon, C. E. (1949). Communication Theory of Secrecy Systems. *Bell System Technical Journal*, 28(4), 656–715. Source for the One-Time Pad conditions.

## Source map per algorithm

| Algorithm | Course notes (P) | Exam (E) | Other | Supplementary parts |
| --- | --- | --- | --- | --- |
| Shifra e Cezarit | P01–P02, P07 | — | — | — |
| Shifra afine | P03–P04, P07–P14 | E2.3, E3.1, E4.1 | B | — |
| Hill 2×2 | P19–P22 | E1.2, E2.2, E3.3, E4.2 | B | Known-plaintext attack [T] |
| Playfair | P01, P06–P07 | E1.1, E3.2 | B | Full decryption rules (notes summarise them) [T] |
| Vigenère | P24 | E2.1 | B | IC/Kasiski period analysis [A] |
| Vernam / One-Time Pad | P24 | — | B | Shannon OTP conditions, key-reuse demonstration [A] |
| Pohlig–Hellman (exponent cipher) | P15–P18 | E1.3 | B | — |
| RSA (arithmetic) and signature | P05 (named) | E1.5, E2.5, E3.4, E4.4 | B | Fermat factorisation, d via Bézout, signature check [A] |
| Rabin | P05 (named) | E1.4, E2.4, E3.5, E4.3 | — | Square roots for p ≡ q ≡ 3 (mod 4), CRT combination [A] |
| Merkle–Hellman knapsack | P05 (named) | E1.6, E2.6, E3.6, E4.6 | — | Key relation Y = k·W mod q, greedy decryption [A] |
| Shamir secret sharing | P05 (secret sharing named) | E1.7, E2.7, E4.7 | T | Polynomial shares, Lagrange interpolation in ℤₚ [A] |
| ElGamal | P05 (discrete-log family) | E4.5 | T | Key generation, encryption, decryption [A] |

## Biblioteka notes

| Note | Sources | Status |
| --- | --- | --- |
| Mbetjet, kodimi dhe kongruencat | P02–P04, P07–P09 | course |
| Euklidi, Bézout dhe inversi modular | P04, P08, P13–P16, P23 | course |
| Kongruencat lineare dhe çelësi i panjohur | P11–P13 | course |
| Matricat modulo 26 dhe vektorët kolonë | P19–P22 | course |
| Fuqizimi modular, bit pas biti | P15–P18 | course |
| Faktorizimi i Fermat-it dhe çelësat RSA | P15, E3.4, E1.5 | mixed |
| Bitët, XOR-i dhe fshehtësia e përsosur | P24, B, E1.6, A | mixed |
| Rrënjët katrore dhe teorema kineze e mbetjeve | E1.4, E2.4, E3.5, A | supplementary |
| Interpolimi i Lagranzhit në ℤₚ | E1.7, E2.7, A | supplementary |
| Frekuenca, entropia dhe indeksi i koincidencës | T, A | supplementary |
| Protokolli i studimeve krahasuese | T, A | supplementary |

## Mathematical conventions (as in the course)

- **Alphabet.** A = 0 … Z = 25. Albanian letters are normalised before encryption: Ç → C, Ë → E. Spaces and punctuation are removed in the classical ciphers.
- **Residues.** Results are always reduced to the least non-negative residue (`mod` returns 0…n−1, also for negative inputs, as in P02).
- **Inverse.** Computed with the Euclidean algorithm and back-substitution, displayed as in P10/P13: the division lines, then the substitution lines, then the Bézout identity.
- **Affine.** E(x) = ax + b mod 26 with gcd(a, 26) = 1, and D(y) = a⁻¹(y − b) mod 26.
- **Hill.** Plaintext pairs are **column vectors** and C = A·P mod 26 (P19–P22). The inverse is A⁻¹ = |A|⁻¹·adj(A) mod 26. Odd-length messages get an X, which is recorded as padding.
- **Playfair.** 5×5 square from the keyword with I/J merged. An X goes between doubled letters and at the end (Q for XX).
- **Vigenère.** Vector addition over ℤ₂₆. The key repeats by letter index (P24).
- **Vernam.** 5 bits per letter (A = 00000) and C = m ⊕ k.
- **Pohlig–Hellman.** C = mᵉ mod p with gcd(e, p − 1) = 1, and d = e⁻¹ mod (p − 1). The name follows the course's use, the exponent cipher, not the discrete-log algorithm of the same name.
- **Modular exponentiation.** Square-and-multiply, reading the bits of the exponent from left to right (P15–P18). The trace shows each bit, squaring and multiplication.
- **Block profiles** used where the exam leaves the encoding open:

  | Scheme | Encoding |
  | --- | --- |
  | Pohlig–Hellman, RSA, Rabin | one letter per block, A = 0 |
  | ElGamal | P = index + 1 (A = 1), so that P ≠ 0 |
  | Knapsack | 32-symbol alphabet (A–Z plus space ? ! . ' $), two symbols per 10-bit block |
  | Shamir | each letter is a secret in ℤ₃₁ with n = 5, t = 3 |

## Discrepancies and decisions

The source is preserved as written. The implementation follows the mathematically correct variant and labels the choice. The same list appears on `/rreth-projektit/`.

| Where | What the source shows | Decision in the laboratory |
| --- | --- | --- |
| P10–P11 · affine | P10 writes D(y) = 7y − 1 after finding −77 ≡ 1; P11 uses 7y + 1. | 7(y − 11) ≡ 7y + 1. The lab uses 7y + 1; with J = 9 this gives 12 = M, as in P11. |
| P07 · Caesar | WOODS SXQSX ZKBSC decrypts to MEETI INGIN PARIS, with two I's. | The decryption keeps both I's. A more natural spelling is not used as a test vector. |
| E1.1 · Playfair | K02 gives QOHH; the exam photograph reads QOHW. | The exercise and tests follow the E1 photograph. |
| P18 · Pohlig–Hellman | The first Euclid line with 67 is crossed out; the extended alphabet is not given. | Uses 66 = 9·7 + 3 and d = 19, and checks only block 38. |
| E1.3 · Pohlig–Hellman | Euclid for d works with p − 1 = 108. | d = 49 from 108, not 109. The lab shows the modulus p − 1 separately. |
| P22 · Hill | The line with 519 also carries the inverse symbol. | 519 is the determinant. It reduces to 25, and then the inverse 25 is found. |
| P19 · matrices | The 3×2 by 2×2 example gives 10 at position (2, 1). | From row (4, −2) and column (−3, −1) the value is −10. |
| E4.5 · ElGamal | K10 calls it a decryption question, but the exam asks for the public key and the encryption. Some digits are hard to read. | The direction follows the exam. q = 71, g = 7, a = 45, k = 3, P = 12 are marked as a reading with reservations. |
| Profile A = 1 | Practice B uses A = 1 for Pohlig–Hellman. | With p = 23 and A = 1…Z = 26, some letters have no valid block. The lab rejects them with an explanation. |

## Use of external code

No external library is used for the mathematics students are meant to understand. Euclid, inverses, modular exponentiation, matrices, CRT, primality, interpolation and every cipher are implemented in `src/lib/mathematics` and `src/lib/cryptography`. The only platform primitives used are `BigInt` and `crypto.getRandomValues`.

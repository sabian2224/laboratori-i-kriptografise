# Experimental methodology

The research studio ("Studime") measures the course's algorithms in the user's browser and writes a report from deterministic rules. This document describes:

- what is measured and how;
- how the results are summarised;
- what the report is and is not allowed to conclude;
- how to reproduce the bundled reference study.

The protocol follows the study section of the Knowledge Base ("Çfarë mund të krahasohet", "Protokolli i studimit dhe përfundimet"). The user-facing version is the Biblioteka note *Protokolli i studimeve krahasuese*.

## 1. Workload

- **One workload for all algorithms.** Every selected algorithm receives exactly the same A–Z letters for each length. Algorithm-specific preparation happens after this: pairs for Hill and Playfair, bits for Vernam, blocks for the number-theoretic schemes, padding where required. That preparation is outside the timed region.
- **Sources:**
  - *korpusi shqip i laboratorit*: an original Albanian text of about 3,000 letters, normalised Ç → C, Ë → E. A seed chooses the starting offset, and the text wraps around.
  - *tekst i rastësishëm*: uniform letters from a seeded PRNG.
  - the user's own text.
- **Lengths** are chosen by the user, for example 64, 256, 1024 and 4096 letters.
- **Keys** are fixed before measuring and stored in the configuration, so a study can be repeated with the same keys. They are generated with `crypto.getRandomValues`, or entered by the user and validated. There are two exceptions, both because of the scheme's own security requirements:
  - **Vernam** generates a fresh uniformly random key for *every* message. One-Time Pad keys are never reused.
  - **ElGamal** (k) and **Shamir** (the polynomial coefficients) draw fresh randomness for every encryption or sharing. This cost is part of their measured time, and the report says so.

## 2. Correctness

Before any timing, each algorithm × length is encrypted and decrypted once and checked:

- The decryption must equal the prepared input. After padding (Playfair X, Hill X, knapsack space) the comparison is with the prepared text, and the report says so.
- **Rabin** decryption returns a set of roots. The check is that the original block is a member of that set. The report also gives the share of blocks with a unique candidate in 0–25. With one letter per block this share is 100%, because m² < n. The report attributes that to the encoding profile, not to the scheme.

Only correct combinations are timed. A failure is reported, never hidden.

## 3. Timing

| Step | Rule |
| --- | --- |
| Timer | `performance.now()`. Its effective resolution is measured at the start and reported. |
| Calibration | Each operation (algorithm × length × direction) is repeated in a batch. The batch size doubles until one batch lasts at least *minSampleMs* (default 2 ms). This stops the timer's resolution from dominating fast operations. |
| Warm-up | *W* batches per operation are run and discarded (default 5) so the JIT compiler has optimised the code. |
| Measurement | *R* repetitions (default 25; the reference study uses 30). In each repetition all operations run once, in a **fresh seeded random order**, so drift (thermal, background load, GC) does not consistently favour one algorithm. |
| Sample | Time per operation = batch duration ÷ batch size. |
| Excluded | Normalisation, preparation, trace generation and rendering. Calls are kept alive through a sink so the engine cannot remove them as dead code. |
| Key generation | Timed separately, with up to 15 repetitions. It is skipped for Vernam (key per message) and Shamir (randomness per sharing), where a standalone "key" has no meaning. |
| Environment | Runtime, platform, logical cores, timer resolution and total duration are recorded with the results. |

In the browser the study runs in a Web Worker, which keeps the page responsive. Cancelling terminates the worker and discards the run. Partial results are never reported.

## 4. Statistics

For every set of samples the report gives the **median**, the **interquartile range** (Q1–Q3, quantile type 7), the mean, the standard deviation, the minimum, the maximum and *n*.

- The **median and IQR** are the primary summaries, because timing distributions are skewed by occasional interruptions.
- **"Clearly lower"** means the two IQRs do not overlap: Q3(A) < Q1(B). When they overlap, the report says the difference is not clear. No p-values are claimed.
- **Growth with length** is the least-squares slope of log(time) against log(length), with R². The slope is called *approximately linear* only when it lies in 0.85–1.15 and R² ≥ 0.9, with at least 3 lengths. With 2 lengths the slope is reported as a limited indicator.
- **Throughput** is reported as letters per second.
- **Frequency metrics** are computed on the longest message:
  - letter frequency f(s) = nᵢ / N;
  - empirical entropy Ĥ = −Σ f·log₂ f;
  - index of coincidence IC = Σ nᵢ(nᵢ − 1) / (N(N − 1)).

  The *sorted profile* of plaintext and ciphertext is compared. When the two sorted profiles are identical, the letters were only relabelled and frequency analysis still applies.
- For numeric ciphertexts (Pohlig–Hellman, RSA, Rabin, ElGamal, knapsack, Shamir) the report compares value profiles. For Vernam it gives the share of 1 bits and the entropy of 5-bit groups, and states explicitly that this describes the sample and does not prove perfect secrecy.

## 5. The report and its rules

The report has 11 sections:

1. Titulli
2. Qëllimi
3. Pyetja kërkimore
4. Hipoteza
5. Metodologjia
6. Algoritmet
7. Parametrat
8. Rezultatet
9. Analiza krahasuese
10. Kufizimet
11. Konkluzionet

The text is generated by `buildReport(config, results)` (`src/lib/research/conclusions.ts`) from fixed Albanian templates. It is deterministic: the same configuration and results always produce the same report. A test regenerates the bundled report from its raw results and compares the two.

**Every finding is tagged** as one of:

- *eksperimentale*: computed from these measurements;
- *teorike*: from the registry, i.e. key space, complexity and known limitations taken from the Knowledge Base;
- *metodologjike*: about how the study was run.

The results view marks charts and tables with "E matur" (measured) or "Teorike" (theoretical) in the same way.

**Hypotheses.** The free-text hypothesis is always reproduced as written. A structured hypothesis can also be chosen; it is evaluated as *mbështetet* (supported), *nuk mbështetet* (not supported) or *e papërcaktuar* (undetermined):

| Structured hypothesis | Rule |
| --- | --- |
| X is faster than Y (encrypt or decrypt) | Supported if Q3(X) < Q1(Y) at the longest length. Not supported if Y is clearly faster. Undetermined if the IQRs overlap. |
| Time of X grows linearly | Needs ≥ 3 lengths, slope 0.85–1.15 and R² ≥ 0.9. Undetermined with fewer lengths. |
| X preserves the frequency profile | Sorted profiles are identical, or not. |
| All algorithms decrypt correctly | Every combination passes the check. |
| Free text only | *nuk vlerësohet automatikisht* (not evaluated automatically) |

**What the report never does:**

- It never gives a security score or a security ranking.
- It never says or implies that a faster algorithm is more secure. The limitations section always says that measured time does not indicate security.
- It never states a result that was not measured in this run.
- It never extrapolates to other devices or browsers. Timings are explicitly tied to the recorded environment.
- It never treats the teaching parameters as secure.

Asymmetries between encryption and decryption are explained by the operations each direction performs. For example, Rabin decryption needs two exponentiations, a root check and four CRT combinations, against a single squaring for encryption. Each explanation is tagged as experimental, together with the measured ratio.

## 6. Exports and persistence

A completed study is stored in IndexedDB on the device. It can be exported as:

- **JSON**: configuration and all raw samples; it can be imported again;
- **CSV**: summary, every raw sample and frequency tables, UTF-8 with BOM for spreadsheet programs;
- **PDF**: the browser's print dialog on the report page, using a white A4 print stylesheet.

"Përsërit" (repeat) creates a copy of the configuration with its keys and lets the user run it again. Results from different devices can therefore be compared, but they must be read as separate environments.

## 7. Reference study

At least one reproducible comparative study is shipped with the project:

| | |
| --- | --- |
| Script | `scripts/run-reference-study.ts` (`npm run study:reference`) |
| Outputs | `research/referenca/config.json`, `results.json` (all raw samples), `results.csv`, `report.md`, `report.pdf`; a copy for the app in `public/studime/referenca.json` |
| In the app | `/studime/studim/?shembull=referenca`, with a "Përsërite në këtë pajisje" button that runs the same configuration in the browser |
| Algorithms | all 12 |
| Workload | Albanian corpus, seed 2026, lengths 64 / 256 / 1024 / 4096 |
| Protocol | 30 repetitions, 5 warm-up batches, minimum batch 2 ms |
| Hypothesis | "Shifrimi afin është më i shpejtë se shifrimi Pohlig–Hellman për të njëjtin tekst." (structured: affine faster than Pohlig–Hellman, encryption) |
| Environment | Node.js v24.12.0 (V8), win32 x64, 8 logical cores, timer resolution ≈ 0.1 µs; total run 11.2 s |

The script runs the same `runStudy` and `buildReport` code as the browser. `--reuse` regenerates `report.md` and the CSV from the saved `results.json` without measuring again.

### Results (measured; median at 4096 letters)

| Algorithm | Encrypt | Decrypt | Correct | Frequency profile |
| --- | --- | --- | --- | --- |
| Shifra e Cezarit | 18 µs | 19.9 µs | yes | preserved |
| Shifra afine | 11.9 µs | 17.1 µs | yes | preserved |
| Hill 2×2 | 19.7 µs | 19.2 µs | yes | changed |
| Playfair | 95.6 µs | 92.2 µs | yes (40 padding letters) | changed |
| Vigenère | 17 µs | 22.7 µs | yes | changed |
| Vernam / OTP | 31.8 µs | 34.1 µs | yes | 49.7% one-bits |
| Pohlig–Hellman | 1.16 ms | 820 µs | yes | preserved |
| RSA (arithmetic) | 1.95 ms | 2.15 ms | yes | preserved |
| Rabin | 28.1 µs | 11.5 ms | yes (unique candidate: 100%) | preserved |
| Knapsack | 203 µs | 362 µs | yes | changed |
| Shamir (n = 5, t = 3) | 23.6 ms | 6.08 ms | yes | changed |
| ElGamal | 20.4 ms | 3.49 ms | yes | changed |

The full tables, with IQRs, every length, throughput, key generation and the theoretical properties, are in `research/referenca/report.md`.

### Findings stated in the report

- **Hypothesis: supported.** At 4096 letters the median encryption time was 11.9 µs for affine and 1.16 ms for Pohlig–Hellman, and the IQRs do not overlap.
- **Correctness:** all 48 algorithm × length combinations decrypted correctly.
- **Speed per letter:** at 4096 letters, encryption per letter was lowest for affine (2.91 ns) and highest for Shamir (5.76 µs), about 1,980 times more. Shamir's cost covers creating five shares with fresh random coefficients for every letter.
- **Encrypt/decrypt asymmetries, each explained by the operations performed:**

  | Algorithm | Slower direction | Ratio |
  | --- | --- | --- |
  | Rabin | decryption | ≈ 409× |
  | ElGamal | encryption | ≈ 5.8× |
  | Shamir | share creation (vs reconstruction) | ≈ 3.9× |
  | Knapsack | decryption | ≈ 1.8× |
- **Growth with length:** the log–log slope is 0.86–1.08 for every algorithm, with R² ≥ 0.99, so time grows approximately linearly with length.
- **Frequency profile:** Caesar, affine, Pohlig–Hellman, RSA and Rabin preserve it, because each letter maps to a fixed symbol. Hill, Playfair and Vigenère change it, and the IC falls towards 1/26.

These are statements about *this* machine and *these* teaching parameters. As the report's limitations section states, they say nothing about the security of the schemes.

## 8. Threats to validity (also listed in every report)

- JIT compilation, garbage collection, power management and background load affect timings. Warm-up, batching, randomised order and robust statistics reduce these effects but do not remove them.
- Timer resolution is coarsened in browsers. Batching keeps each sample well above it, but sub-microsecond operations are still averages over a batch.
- The parameters are small and for teaching. Number-theoretic costs grow with key size, so the measured ratios do not carry over to real key sizes.
- The block encodings (one letter per block and so on) are teaching profiles. Results such as Rabin's unique candidate follow from them.
- A single run on a single device is one observation of that environment. Repeat the study and compare exports before generalising.

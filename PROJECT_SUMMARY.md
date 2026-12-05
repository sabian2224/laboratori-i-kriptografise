# Project summary

**Laboratori i Kriptografisë** is an interactive web laboratory for the Cryptography course at Universiteti “Aleksandër Moisiu” Durrës (Master i Shkencave Kompjuterike të Aplikuara; lecturer Artur Baxhaku). It is a university project by Sabian Zhupa.

## Objectives

1. Make the course's mathematics visible. Every algorithm shows its computation step by step, in the course's notation and order of steps.
2. Tie the application to the course material. The Knowledge Base fixes the scope, examples and tests, and every exercise and step carries its source.
3. Let students investigate. The research studio runs real, reproducible experiments in the browser and produces an Albanian report. The report keeps measured results apart from theory and avoids unsupported claims.
4. Keep it simple to run and private. The site is static, has no backend or accounts, and all computation stays on the user's device.

## What was built

- **Eksploro: 12 algorithm workspaces.** Each has:
  - formulas, encryption and decryption, and validated keys;
  - key generation with `crypto.getRandomValues`;
  - collapsible step-by-step computation and a visualisation;
  - copy and reset;
  - **43 exercises** from the notes (P), exam papers (E) and practice (B).

  Cryptanalysis panels cover:
  - frequency analysis;
  - Caesar and affine brute force;
  - affine and Hill known-plaintext attacks;
  - Vigenère repeated-key analysis;
  - Playfair digram statistics;
  - a clearly labelled Vernam key-reuse vulnerability demonstration, with the true One-Time Pad conditions.
- **Studime: research studio.** A six-step wizard:
  1. information and hypothesis;
  2. algorithms;
  3. configuration;
  4. execution in a Web Worker, with progress and cancel;
  5. results, measured vs theoretical;
  6. deterministic 11-section report.

  It also offers eight templates. "Studimet e mia" lets the user save, reopen, rename, duplicate, repeat, delete and import studies. Studies export to PDF, CSV and JSON.
- **Biblioteka: 11 notes on the mathematics.** Modular arithmetic, Euclid and Bézout, linear congruences, matrices mod 26, modular exponentiation, Fermat factorisation, binary and XOR, CRT and square roots, Lagrange interpolation, frequency analysis, and study methodology. Each note is marked as course, supplementary or mixed material.
- **Rreth projektit.** Provenance codes, coverage, the discrepancy list, privacy and limitations.
- **Reference study.** All 12 algorithms on the same Albanian text at four lengths with 30 repetitions. Its configuration, raw results, CSV, Markdown report and PDF are in `research/referenca/`, and it can be viewed and repeated in the app.

Implemented algorithms: Caesar, affine, Hill 2×2, Playfair, Vigenère, Vernam / OTP, Pohlig–Hellman (exponent cipher), arithmetic RSA with signature, Rabin, Merkle–Hellman knapsack, Shamir secret sharing, and ElGamal. Details are in [ALGORITHM_COVERAGE.md](ALGORITHM_COVERAGE.md). Sources are in [ACADEMIC_SOURCES.md](ACADEMIC_SOURCES.md).

## Technologies

Astro 7 (static output) with React 19 islands, strict TypeScript, Tailwind CSS v4, KaTeX, Lucide icons, custom SVG charts, IndexedDB, Vitest. Deployed on Vercel. There are no runtime services and no external cryptographic library: the arithmetic is the project's own, using `BigInt`. See [ARCHITECTURE.md](ARCHITECTURE.md).

## Design

The design uses the supplied logos unchanged: white on dark surfaces, gradient on light surfaces and as the favicon. Dark theme is the default, with a light theme; fonts are Geist and JetBrains Mono. The colour tokens follow the specification:

- mostly neutral surfaces;
- violet as a restrained accent;
- cyan for data;
- green, amber and red for status only.

A soft glow appears in the homepage hero and nowhere else. The chart palette was checked for colour-vision deficiency in both themes. Every chart has a legend and a table view.

## Reference study: key results

Measured in Node.js v24.12.0 on Windows x64 with 8 logical cores, using the same engine as the browser.

- All 48 algorithm × length combinations decrypted correctly.
- The hypothesis "affine encryption is faster than Pohlig–Hellman encryption" is **supported**: 11.9 µs vs 1.16 ms at 4096 letters, with non-overlapping IQRs.
- Per-letter encryption ranged from 2.91 ns (affine) to 5.76 µs (Shamir, which creates five shares with fresh randomness per letter).
- Rabin decryption was about 409× slower than its encryption: two exponentiations and four CRT combinations against one squaring.
- Time grew approximately linearly with message length for every algorithm (log–log slope 0.86–1.08).
- Caesar, affine, Pohlig–Hellman, RSA and Rabin preserved the frequency profile in this one-letter-per-block profile. Hill, Playfair and Vigenère changed it.
- No security ranking is derived from any of this. See [EXPERIMENTAL_METHODOLOGY.md](EXPERIMENTAL_METHODOLOGY.md).

## Testing results

| Check | Result |
| --- | --- |
| `npm test` (Vitest) | **167 / 167 passing** in 4 files |
| `npm run check` (astro check, strict TS) | 0 errors, 0 warnings |
| `npm run build` | 32 static pages built |

The tests cover:

- the mathematics, against course examples;
- every cipher, against Knowledge Base vectors and with round trips and invalid keys;
- every one of the 43 exercises, which must give its exact expected output;
- generated keys, which must be valid;
- a complete 12-algorithm study;
- the hypothesis rules;
- the report, which must contain no security ranking and must separate theory from measurement;
- CSV and Markdown export;
- IndexedDB storage and import validation;
- the bundled reference study, whose report must regenerate identically from its raw data.

The pages were also checked visually in headless Chrome: homepage, workspaces, exercises, wizard, results and the light/print layout of the report.

## Known limitations

- **Teaching parameters only.** RSA, Rabin, ElGamal and the knapsack use the arithmetic form of the exam papers, without standard message encoding or padding. They are not secure for real use. The basic Merkle–Hellman scheme is historically broken.
- **Hill is 2×2 only.** The course has no completed 3×3 example.
- **Some exam readings carry reservations.** E4.5 (ElGamal) and the edge of E3.6 are marked as such.
- **Studies are local.** They live in this browser's IndexedDB. Clearing site data deletes them, and they do not sync between devices. JSON export is the backup.
- **Timings are environment-specific.** Browsers coarsen timers, and JIT/GC effects remain. Results describe one device and browser and do not indicate security.
- **PDF export depends on the browser's print dialog.** The bundled `report.pdf` was produced with headless Edge/Chrome. Its layout was checked through the equivalent light-theme page, not by rendering the PDF itself.
- **Static routing.** `/studime/<uuid>` relies on a Vercel rewrite. Other static hosts should use `/studime/studim/?id=<uuid>`.
- **Visual reference.** The specification asks for a look inspired by Astro's visual atmosphere. No Astro visual reference material was provided, so the design follows Astro's general aesthetic within the specified tokens.

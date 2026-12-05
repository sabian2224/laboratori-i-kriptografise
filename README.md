# Laboratori i Kriptografisë

An interactive laboratory for the Cryptography course at Universiteti “Aleksandër Moisiu” Durrës (Master i Shkencave Kompjuterike të Aplikuara; lecturer Artur Baxhaku). University project by Sabian Zhupa.

The application lets a student:

- work through every algorithm in the course, with the same notation and order of steps as the course notes;
- check the exam exercises against a computation they can follow line by line;
- run real, reproducible experiments in the browser and get an Albanian report. The report keeps measured results separate from theoretical properties.

The interface is entirely in Albanian. These documents are in English for developers and reviewers. They keep the course's Albanian terms where they name something in the app.

## What is in it

| Area | Route | Content |
| --- | --- | --- |
| Kryefaqja | `/` | Overview and a live specimen computation (15⁻¹ mod 26, P10) |
| Eksploro | `/eksploro/`, `/eksploro/<id>/` | 12 algorithm workspaces with formulas, encrypt and decrypt, valid key generation, step-by-step math, visualisations, exercises and cryptanalysis |
| Studime | `/studime/`, `/studime/krijo/`, `/studime/<uuid>` | Research studio: a 6-step wizard, Web Worker execution, results dashboard, deterministic report, and a local study library |
| Biblioteka | `/biblioteka/`, `/biblioteka/<slug>/` | 11 mathematical notes built from the Knowledge Base |
| Rreth projektit | `/rreth-projektit/` | Sources, coverage, discrepancies, privacy and limitations |

Algorithms (scope fixed by the Knowledge Base): Cezar, afine, Hill 2×2, Playfair, Vigenère, Vernam / One-Time Pad, Pohlig–Hellman (exponent cipher), arithmetic RSA and signature, Rabin, Merkle–Hellman knapsack, Shamir secret sharing, and ElGamal. Coverage status per algorithm is in [ALGORITHM_COVERAGE.md](ALGORITHM_COVERAGE.md).

## Running it

Requires Node.js ≥ 22.12.

```bash
npm install
npm run dev              # http://localhost:4321
npm test                 # Vitest: 167 tests
npm run check            # astro check (strict TypeScript)
npm run build            # static output in dist/
npm run preview          # serve dist/
```

Reference study (see [EXPERIMENTAL_METHODOLOGY.md](EXPERIMENTAL_METHODOLOGY.md)):

```bash
npm run study:reference            # measure again on this machine and rewrite research/referenca/*
npm run study:reference -- --reuse # rebuild report.md / CSV from the saved raw results only
npm run study:pdf                  # print the report page to research/referenca/report.pdf (needs Edge or Chrome)
```

## Deployment

The site is fully static and is configured for Vercel (`vercel.json`). Study pages use the query-string routes `/studime/studim/?id=<uuid>` and `/studime/raport/?id=<uuid>`. On Vercel, `/studime/<uuid>` is also rewritten to the study page. There is no server code and nothing else needs configuring.

## Principles

- **The Knowledge Base comes first.** Every exercise, trace step and test carries a provenance code (P, E, B, K, A, T). Supplementary procedures are labelled. Discrepancies in the source are kept as they are and documented. See [ACADEMIC_SOURCES.md](ACADEMIC_SOURCES.md).
- **Everything runs locally.** No accounts, server, external database or AI service. Studies are stored in IndexedDB on the user's device.
- **The mathematics is the course's own.** The arithmetic is implemented in the project (`BigInt` where needed). No external cryptographic library is used. Random keys come from `crypto.getRandomValues`.
- **No fabricated or over-reaching findings.** Experiments report what was measured, with the spread. The report never ranks algorithms by security and never equates speed with security.

## Documentation

| File | Content |
| --- | --- |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Stack, directory layout, data flow, rendering and storage |
| [ACADEMIC_SOURCES.md](ACADEMIC_SOURCES.md) | Provenance codes, source map per algorithm, notation, discrepancies |
| [ALGORITHM_COVERAGE.md](ALGORITHM_COVERAGE.md) | What is implemented per algorithm, exercises and cryptanalysis |
| [EXPERIMENTAL_METHODOLOGY.md](EXPERIMENTAL_METHODOLOGY.md) | Measurement protocol, statistics, report rules and the reference study |
| [PROJECT_SUMMARY.md](PROJECT_SUMMARY.md) | Objectives, results, testing and limitations in brief |

## Limitations

The parameters are for teaching only. RSA, Rabin, ElGamal and the knapsack follow the arithmetic form used in the exam papers, without standard message encoding, and must not be used to protect real data. Timing results describe the device and browser they were measured on. The full list is in [PROJECT_SUMMARY.md](PROJECT_SUMMARY.md#known-limitations).

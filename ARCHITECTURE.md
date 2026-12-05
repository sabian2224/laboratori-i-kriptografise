# Architecture

## Overview

Laboratori i Kriptografisë is a static Astro site. Every route is prerendered at build time. Interactivity lives in a small number of React islands. All computation happens in the browser: there is no server code, API, account system or external database.

```
┌─────────────────────────── Astro pages (static HTML) ───────────────────────────┐
│  /  /eksploro/  /biblioteka/  /rreth-projektit/       ← no client JS except      │
│                                                         header theme/menu script │
│  /eksploro/<id>/      → <Workspace client:load>        (React island)            │
│  /studime/            → <StudiesHome client:load>                                │
│  /studime/krijo/      → <StudyWizard client:only>  ──► Web Worker (runner)       │
│  /studime/studim/     → <StudyView client:only>                                  │
│  /studime/raport/     → <StudyView mode="print">                                 │
└──────────────────────────────────────────────────────────────────────────────────┘
                 │ import (pure TypeScript, no DOM)
┌────────────────▼─────────────────────────────────────────────────────────────────┐
│ src/lib/mathematics   modular, number theory, modpow, matrices, bits, primes,    │
│                       secure + seeded randomness, trace vocabulary               │
│ src/lib/cryptography  12 ciphers, alphabet/blocks, cryptanalysis, registry        │
│ src/lib/workspaces    UI-independent workspace definitions: fields, operations,   │
│                       run() → {output, steps, viz}, exercises                     │
│ src/lib/statistics    descriptive statistics, log–log fit, frequency, IC, entropy │
│ src/lib/research      corpus, adapters, benchmark, runner, worker, conclusions,   │
│                       templates, formatting                                       │
│ src/lib/storage       IndexedDB study store and import validation                 │
│ src/lib/reports       CSV / JSON / Markdown export                                │
└──────────────────────────────────────────────────────────────────────────────────┘
```

The library layer (`src/lib`) has no dependency on React, Astro or the DOM, apart from `storage` (IndexedDB) and `reports/export.download`. The same code therefore runs in four places:

- the build, which renders the homepage specimen and the Biblioteka;
- the browser islands;
- the Web Worker;
- Node, for the tests and the reference-study script.

## Stack

| Concern | Choice |
| --- | --- |
| Framework | Astro 7 (static output), React 19 islands via `@astrojs/react` |
| Language | TypeScript, `strict` (`astro check` passes with 0 errors) |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite`), design tokens as CSS variables in `src/styles/global.css` |
| Fonts | Geist and JetBrains Mono (self-hosted through Fontsource) |
| Mathematics | KaTeX: server-side in `.astro` (`Math.astro`, `rehype-katex` for Markdown), client-side in `TeX` |
| Icons | `lucide-react` |
| Charts | Custom SVG components (`src/components/ui/charts.tsx`), no chart library |
| Storage | IndexedDB (studies), `localStorage` (theme only) |
| Tests | Vitest 5, `fake-indexeddb` |
| Hosting | Vercel, static (`vercel.json`) |

No external cryptographic library is used. Large-integer arithmetic uses native `BigInt`. Random keys use `crypto.getRandomValues`. A seeded PRNG is used only for reproducible workloads and measurement order, never for keys.

## Directory layout

```
src/
  pages/                 routes (see README)
  layouts/BaseLayout.astro
  components/
    ui/                  Header, Footer, Logo, Math, primitives (TeX, Alert, Disclosure…), TraceView, charts
    algorithms/          Workspace, Viz (per-algorithm visualisations), Cryptanalysis
    research/            StudyWizard, ResultsDashboard, ReportDocument, StudiesHome, StudyView
  content/biblioteka/    11 Markdown notes (content collection, schema in content.config.ts)
  lib/                   engine (above)
  styles/global.css      tokens, component classes, print stylesheet
public/
  brand/                 supplied logos (white for dark surfaces, gradient for light) and OG image
  studime/referenca.json bundled reference study (served to the study page)
scripts/
  run-reference-study.ts measures and writes research/referenca/*
  print-report.mjs       prints the report page to PDF with headless Edge/Chrome
research/referenca/      config.json, results.json, results.csv, report.md, report.pdf
tests/                   mathematics, ciphers, exercises, research
```

## Algorithm workspaces

The workspaces are driven by data:

- `src/lib/cryptography/registry.ts` holds each algorithm's metadata: coverage status, sources, formulas, key description, key space, complexity and limitations. It is the single source used by the pages, the studio and the reports.
- `src/lib/workspaces/defs/*.ts` define, for each algorithm:
  - the operations it offers (encrypt, decrypt, sign, share, reconstruct…);
  - its key fields;
  - a key generator;
  - its exercises, each with an exact expected output;
  - a `run(state)` function that returns a `RunResult`, which contains:
    - `output` and `facts`;
    - `steps`: the mathematical trace, as `TraceStep[]` with a title, explanation, monospace lines, an optional table, a tone and a provenance code;
    - `viz`: the data for the visualisation;
    - `reverse`: the state for the opposite operation.
- `Workspace.tsx` renders any definition generically. Input is computed live via `useDeferredValue`. The trace sits in a collapsible panel (`TraceView`). `Viz.tsx` maps each `viz.kind` to its own visualisation: letter mappings, a Hill pair stepper, the Playfair grid, Vigenère rows, XOR bits, square-and-multiply, Rabin roots, knapsack weights, Shamir polynomial and ElGamal table.
- `Cryptanalysis.tsx` provides the attack panels (see ALGORITHM_COVERAGE.md).
- Exercises can be deep-linked with `?ushtrim=<id>`. The test suite runs every exercise through the same `run()` and compares its output exactly (`tests/exercises.test.ts`).

## Research studio

```
StudyWizard (main thread)                      worker.ts (Web Worker)
  1 Informacioni   title, objective, question, hypothesis (free text + optional structured)
  2 Algoritmet     selection, templates
  3 Konfigurimi    lengths, source, seed, repetitions, warm-up, batch time, keys, metrics
  4 Ekzekutimi  ── postMessage(config) ──────►  ensureKeys → runStudy(config, onProgress)
                ◄─ progress (throttled) ──────     prepare/verify → calibrate → warm-up →
                ◄─ done {results, config} ────     shuffled repetitions → keygen → frequency
                   terminate() on cancel
  5 Rezultatet     ResultsDashboard (measured vs theoretical, chips "E matur" / "Teorike")
  6 Raporti        ReportDocument = buildReport(config, results)  → PDF / CSV / JSON
```

- **Adapters** (`research/adapters.ts`) give every algorithm the same experimental interface: `prepare`, `encrypt`, `decrypt`, `verify` and `serialize`, plus key generation and description. Each one uses the cipher implementation in `lib/cryptography`, so the studio measures the same code the workspaces show.
- **Runner** (`research/runner.ts`) builds the workloads, prepares and verifies each one, calibrates batch sizes, warms up, then measures in a seeded random order. After that it times key generation and computes frequencies. It is synchronous and pure, which lets the tests and Node run it directly. In the browser it runs in a module Web Worker so the UI stays responsive. Cancelling terminates the worker. A cancelled run produces no results, so nothing partial is presented as a finding.
- **Conclusions** (`research/conclusions.ts`) turn the configuration and results into the 11-section report with deterministic rules and Albanian templates. Every finding is tagged *eksperimentale*, *teorike* or *metodologjike*. See EXPERIMENTAL_METHODOLOGY.md.

## Storage and routing of studies

- `lib/storage/studies.ts` uses the IndexedDB database `laboratori-i-kriptografise`, object store `studime`, keyed by a UUID. It supports list, get, save, delete, rename, duplicate, repeat and import.
- `lib/storage/validate.ts` checks and clamps every imported or loaded configuration. It drops unknown algorithm IDs and accepts either a full exported record or a bare configuration, which is imported as a draft.
- The site is static, so study pages are client-only and read their ID from the query string:
  - `/studime/studim/?id=` (view)
  - `/studime/raport/?id=` (print)
  - `/studime/studim/?shembull=referenca` (bundled reference study)

  The spec's `/studime/[id]/` form is supported by a Vercel rewrite of `/studime/<uuid>`. `StudyView` also reads the ID from the path.
- Studies never leave the device unless the user exports them.

## Rendering, theme and print

- Dark is the default theme, and a light theme is available. Colours come from CSS variables under `[data-theme]`, mapped into Tailwind with `@theme inline`. An inline script in `<head>` applies the stored theme before first paint, so the page does not flash the wrong theme. `?tema=light|dark` overrides the theme for a single view.
- Charts read the theme through `useTheme()`. Their palette was validated for colour-vision deficiency on both surfaces. Every chart has a legend and a table view.
- PDF export uses the browser's print dialog on `/studime/raport/`. A print stylesheet switches to a white A4 layout and hides the navigation. `scripts/print-report.mjs` uses the same page in headless Edge/Chrome to produce `research/referenca/report.pdf`.

## Testing

`npm test` runs 167 tests in four files:

| File | Tests | Scope |
| --- | --- | --- |
| `tests/mathematics.test.ts` | 18 | congruences, Euclid/Bézout traces, modular exponentiation, matrices, CRT, primes, bits, randomness |
| `tests/ciphers.test.ts` | 59 | every cipher against Knowledge Base vectors (P, E, B), round trips, invalid keys, normalisation |
| `tests/exercises.test.ts` | 67 | every workspace exercise (43) produces its exact expected output; generated keys are valid |
| `tests/research.test.ts` | 23 | statistics, workloads, a full 12-algorithm study, hypotheses, report rules (no security ranking), CSV/Markdown export, IndexedDB CRUD and import, and the bundled reference study (valid, real samples, report regenerates identically) |

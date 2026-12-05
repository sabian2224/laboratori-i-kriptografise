/**
 * Runs the reference comparative study with the same engine the browser uses and writes:
 *   research/referenca/config.json   configuration including the generated keys
 *   research/referenca/results.json  every measurement
 *   research/referenca/results.csv   summary + raw samples + frequencies
 *   research/referenca/report.md     deterministic report
 *   public/studime/referenca.json    the study record served by the application
 *
 * Usage: npm run study:reference            (new keys)
 *        npm run study:reference -- --reuse (same keys as the stored config.json)
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALGORITHM_IDS } from '../src/lib/cryptography/registry';
import { ensureKeys, runStudy } from '../src/lib/research/runner';
import { STUDY_SCHEMA_VERSION, type StudyConfig, type StudyRecord } from '../src/lib/research/types';
import { studyCsv } from '../src/lib/reports/export';
import { reportMarkdown } from '../src/lib/reports/markdown';
import { validateConfig } from '../src/lib/storage/validate';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = resolve(root, 'research/referenca');
const configPath = resolve(outDir, 'config.json');

const base: StudyConfig = {
  version: STUDY_SCHEMA_VERSION,
  title: 'Studimi i referencës: 12 algoritmet e kursit mbi të njëjtin tekst shqip',
  objective:
    'Të maten koha e shifrimit dhe e deshifrimit, korrektësia e kthimit, gjatësitë pas përgatitjes dhe ndikimi në frekuenca për të 12 algoritmet e laboratorit, mbi të njëjtën ngarkesë shqipe në katër gjatësi.',
  question:
    'Si ndryshon koha për shkronjë kur veprimi kalon nga zëvendësimi i shkronjave te aritmetika me fuqizim modular, dhe cilat skema e ruajnë profilin e frekuencave të tekstit?',
  hypothesisText: 'Shifrimi afin është më i shpejtë se shifrimi Pohlig–Hellman për të njëjtin tekst.',
  hypothesis: { kind: 'faster', a: 'afine', b: 'pohlig-hellman', direction: 'encrypt' },
  templateId: null,
  algorithms: [...ALGORITHM_IDS],
  message: { source: 'corpus', text: '', lengths: [64, 256, 1024, 4096], seed: 2026 },
  keys: {},
  repetitions: 30,
  warmup: 5,
  minSampleMs: 2,
  metrics: ['koha', 'korrektesia', 'gjatesia', 'frekuenca', 'celesat', 'teorike'],
};

const reuse = process.argv.includes('--reuse') && existsSync(configPath);
const config = ensureKeys(reuse ? validateConfig(JSON.parse(readFileSync(configPath, 'utf8'))) : base);

console.log(`Studimi: ${config.title}`);
console.log(`Çelësat: ${reuse ? 'nga config.json' : 'të rinj (crypto.getRandomValues)'}`);
let lastPhase = '';
const results = runStudy(config, {
  onProgress: (e) => {
    if (e.phase !== lastPhase) {
      lastPhase = e.phase;
      process.stdout.write(`\n  ${e.phase} `);
    }
    if (e.phase === 'matja' && e.done % 5 === 0) process.stdout.write(`${e.done}/${e.total} `);
  },
});
console.log(`\nKohëzgjatja: ${(results.durationMs / 1000).toFixed(1)} s`);

const nowIso = results.finishedAt;
const record: StudyRecord = {
  id: 'referenca',
  version: STUDY_SCHEMA_VERSION,
  config,
  results,
  status: 'complete',
  createdAt: results.startedAt,
  updatedAt: nowIso,
  reference: true,
};

mkdirSync(outDir, { recursive: true });
mkdirSync(resolve(root, 'public/studime'), { recursive: true });
writeFileSync(configPath, JSON.stringify(config, null, 2) + '\n');
writeFileSync(resolve(outDir, 'results.json'), JSON.stringify(results, null, 2) + '\n');
writeFileSync(resolve(outDir, 'results.csv'), '﻿' + studyCsv(record));
writeFileSync(resolve(outDir, 'report.md'), reportMarkdown(record));
writeFileSync(resolve(root, 'public/studime/referenca.json'), JSON.stringify({ format: 'laboratori-i-kriptografise/studim', ...record }));

const failed = results.algorithms.filter((a) => a.error || a.lengths.some((l) => !l.correct));
if (failed.length) {
  console.error(`Kujdes: dështime te ${failed.map((a) => a.algorithm).join(', ')}`);
  process.exitCode = 1;
}
console.log('U shkruan: research/referenca/{config.json, results.json, results.csv, report.md} dhe public/studime/referenca.json');

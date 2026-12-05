import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { ALGORITHM_IDS } from '@/lib/cryptography/registry';
import { buildReport } from '@/lib/research/conclusions';
import { corpusSample, randomLetters } from '@/lib/research/corpus';
import { duration, num } from '@/lib/research/format';
import { buildWorkload, ensureKeys, runStudy } from '@/lib/research/runner';
import { configFromTemplate, emptyConfig, TEMPLATES } from '@/lib/research/templates';
import type { StudyConfig, StudyRecord, StudyResults, TimingResult } from '@/lib/research/types';
import { readFileSync } from 'node:fs';
import { samplesCsv, studyCsv, studyJson, summaryCsv } from '@/lib/reports/export';
import { reportMarkdown } from '@/lib/reports/markdown';
import { clearlyLower, logLogSlope, quantile, summarize } from '@/lib/statistics/descriptive';
import { entropyFromCounts, indexOfCoincidence, sameProfile } from '@/lib/statistics/frequency';
import { deleteStudy, duplicateStudy, getStudy, importStudy, listStudies, renameStudy, saveStudy } from '@/lib/storage/studies';
import { StudyImportError, validateImport } from '@/lib/storage/validate';

const fast = (over: Partial<StudyConfig> = {}): StudyConfig => ({
  ...emptyConfig(),
  title: 'Test',
  algorithms: [...ALGORITHM_IDS],
  message: { source: 'corpus', text: '', lengths: [24, 48, 96], seed: 7 },
  repetitions: 3,
  warmup: 0,
  minSampleMs: 0.5,
  metrics: ['koha', 'korrektesia', 'gjatesia', 'frekuenca', 'celesat', 'teorike'],
  ...over,
});

describe('statistikat përshkruese', () => {
  it('kuantilet tip 7 dhe përmbledhja', () => {
    expect(quantile([1, 2, 3, 4], 0.5)).toBe(2.5);
    expect(quantile([1, 2, 3, 4], 0.25)).toBe(1.75);
    const s = summarize([4, 1, 3, 2, 5]);
    expect(s).toMatchObject({ n: 5, mean: 3, median: 3, min: 1, max: 5, q1: 2, q3: 4, iqr: 2 });
    expect(s.std).toBeCloseTo(Math.sqrt(2.5), 10);
  });
  it('pjerrësia log–log njeh rritjen lineare dhe kuadratike', () => {
    const lin = logLogSlope([1, 2, 4, 8].map((x) => ({ x, y: 3 * x })));
    expect(lin?.slope).toBeCloseTo(1, 10);
    expect(lin?.r2).toBeCloseTo(1, 10);
    expect(logLogSlope([1, 2, 4].map((x) => ({ x, y: x * x })))?.slope).toBeCloseTo(2, 10);
    expect(logLogSlope([{ x: 1, y: 1 }])).toBeNull();
  });
  it('“qartësisht më i ulët” kërkon IQR pa mbivendosje', () => {
    expect(clearlyLower(summarize([1, 2, 3]), summarize([5, 6, 7]))).toBe(true);
    expect(clearlyLower(summarize([1, 6, 7]), summarize([5, 6, 7]))).toBe(false);
  });
  it('entropia, IC dhe profili', () => {
    expect(entropyFromCounts([1, 1, 1, 1])).toBeCloseTo(2, 10);
    expect(entropyFromCounts([5, 0])).toBe(0);
    expect(indexOfCoincidence([2, 0])).toBe(1);
    expect(sameProfile([3, 1, 2], [2, 3, 1])).toBe(true);
    expect(sameProfile([3, 1, 2], [2, 2, 2])).toBe(false);
  });
});

describe('ngarkesa', () => {
  it('është deterministe dhe vetëm A–Z', () => {
    expect(corpusSample(500, 3)).toBe(corpusSample(500, 3));
    expect(corpusSample(500, 3)).toMatch(/^[A-Z]{500}$/);
    expect(randomLetters(200, 9)).toBe(randomLetters(200, 9));
    expect(randomLetters(200, 9)).not.toBe(randomLetters(200, 10));
  });
  it('teksti i dhënë normalizohet dhe përsëritet deri në gjatësi', () => {
    const c = fast({ message: { source: 'custom', text: 'Çelësi ë!', lengths: [10], seed: 1 } });
    expect(buildWorkload(c, 10)).toBe('CELESIECEL');
  });
});

describe('ekzekutimi i studimit', () => {
  const config = ensureKeys(fast());
  const res = runStudy(config);

  it('prodhon rezultate për të gjitha algoritmet dhe gjatësitë', () => {
    expect(res.algorithms.map((a) => a.algorithm)).toEqual([...ALGORITHM_IDS]);
    for (const a of res.algorithms) {
      expect(a.error).toBeUndefined();
      expect(a.lengths.map((l) => l.letters)).toEqual([24, 48, 96]);
      for (const l of a.lengths) {
        expect(l.correct, `${a.algorithm} ${l.letters}: ${l.correctnessDetail}`).toBe(true);
        const e = l.encrypt as TimingResult;
        expect(e.samples).toHaveLength(3);
        expect(e.median).toBeGreaterThan(0);
        expect(e.batch).toBeGreaterThanOrEqual(1);
      }
      if (a.algorithm === 'vernam' || a.algorithm === 'shamir') expect(a.keygen).toBeUndefined();
      else expect(a.keygen?.samples.length).toBeGreaterThan(0);
      expect(a.frequency).toBeDefined();
    }
  });
  it('frekuencat: Cezari ruan profilin, Vigenère jo', () => {
    const get = (id: string) => res.algorithms.find((a) => a.algorithm === id);
    expect(get('cezar')?.frequency?.profilePreserved).toBe(true);
    expect(get('afine')?.frequency?.profilePreserved).toBe(true);
    expect(get('vernam')?.frequency?.kind).toBe('symbols32');
    expect(get('rsa')?.frequency?.kind).toBe('values');
  });
  it('Vernam përdor çelës të ri për çdo mesazh', () => {
    const v = res.algorithms.find((a) => a.algorithm === 'vernam');
    const keys = v?.lengths.map((l) => l.keyMaterial) ?? [];
    expect(new Set(keys).size).toBe(keys.length);
  });
  it('Hill dhe Playfair raportojnë mbushjen', () => {
    const odd = runStudy(fast({ algorithms: ['hill'], message: { source: 'corpus', text: '', lengths: [25], seed: 1 }, metrics: ['korrektesia'] }));
    expect(odd.algorithms[0].lengths[0].paddingAdded).toBe(1);
  });
  it('raporti nuk përmban renditje sigurie dhe ndan teorinë', () => {
    const r = buildReport(config, res);
    const text = JSON.stringify(r);
    expect(text).not.toMatch(/më i sigurt se|pikë sigurie|security score/i);
    expect(r.theory).toHaveLength(ALGORITHM_IDS.length);
    expect(r.limitations.some((l) => l.includes('nuk tregon nivelin e sigurisë'))).toBe(true);
    expect(r.comparative.some((c) => c.text.includes('pjerrësia log–log'))).toBe(true);
    expect(r.conclusions.at(-1)).toMatch(/asnjë renditje sigurie/);
  });
  it('eksportet CSV përmbajnë të gjitha matjet', () => {
    const lines = samplesCsv(res).trim().split('\r\n');
    const expected = ALGORITHM_IDS.length * 3 * 2 * 3 + res.algorithms.reduce((s, a) => s + (a.keygen?.samples.length ?? 0), 0);
    expect(lines.length - 1).toBe(expected);
    expect(summaryCsv(res).split('\r\n')[0]).toContain('mediana_us');
  });
  it('raporti Markdown ka seksionet në rend dhe asnjë renditje sigurie', () => {
    const md = reportMarkdown({ id: 'x', version: 1, config, results: res, status: 'complete', createdAt: '', updatedAt: '' });
    const heads = [...md.matchAll(/^## (\d+)\. /gm)].map((m) => Number(m[1]));
    expect(heads).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(md).not.toMatch(/më i sigurt se|pikë sigurie/i);
  });
});

describe('hipotezat', () => {
  const base = ensureKeys(fast({ algorithms: ['cezar', 'vigenere'] }));
  const res = runStudy(base);
  it('hipoteza e frekuencës vlerësohet nga rezultati', () => {
    const r = buildReport({ ...base, hypothesis: { kind: 'frequency-preserved', algorithm: 'cezar' } }, res);
    expect(r.hypothesis?.verdict).toBe('mbështetet');
    const r2 = buildReport({ ...base, hypothesis: { kind: 'frequency-preserved', algorithm: 'vigenere' } }, res);
    expect(r2.hypothesis?.verdict).toBe('nuk mbështetet');
  });
  it('hipoteza lineare me dy gjatësi mbetet e papërcaktuar', () => {
    const two = ensureKeys(fast({ algorithms: ['cezar'], message: { source: 'corpus', text: '', lengths: [32, 64], seed: 1 } }));
    const r = buildReport({ ...two, hypothesis: { kind: 'linear', algorithm: 'cezar' } }, runStudy(two));
    expect(r.hypothesis?.verdict).toBe('e papërcaktuar');
  });
  it('hipoteza e lirë nuk vlerësohet automatikisht', () => {
    const r = buildReport({ ...base, hypothesis: null, hypothesisText: 'Diçka' }, res);
    expect(r.hypothesis?.verdict).toBe('nuk vlerësohet automatikisht');
  });
  it('“më i shpejtë” me IQR të mbivendosura → e papërcaktuar', () => {
    const t = (xs: number[]): TimingResult => ({ ...summarize(xs), batch: 1, samples: xs, throughput: 1, perLetter: 1 });
    const fake: StudyResults = {
      ...res,
      algorithms: res.algorithms.map((a, i) => ({
        ...a,
        lengths: a.lengths.map((l) => ({ ...l, encrypt: t(i ? [1, 2, 3, 4] : [2, 3, 4, 5]) })),
      })),
    };
    const r = buildReport({ ...base, hypothesis: { kind: 'faster', a: 'cezar', b: 'vigenere', direction: 'encrypt' } }, fake);
    expect(r.hypothesis?.verdict).toBe('e papërcaktuar');
  });
});

describe('shabllonet', () => {
  it('çdo shabllon prodhon konfigurim të vlefshëm', () => {
    for (const t of TEMPLATES) {
      const c = configFromTemplate(t);
      expect(c.algorithms.length).toBeGreaterThan(0);
      expect(c.message.lengths.length).toBeGreaterThan(0);
      expect(validateImport(c, 'x', 'now').config.algorithms).toEqual(c.algorithms);
    }
  });
});

describe('formatimi', () => {
  it('njësitë e kohës', () => {
    expect(duration(0.5)).toMatch(/ns$/);
    expect(duration(12.3)).toMatch(/µs$/);
    expect(duration(1500)).toMatch(/ms$/);
    expect(num(1.5, 1)).toMatch(/1[,.]5/);
  });
});

describe('ruajtja lokale (IndexedDB)', () => {
  const rec = (id: string, title: string): StudyRecord => ({
    id,
    version: 1,
    config: { ...fast(), title },
    results: null,
    status: 'draft',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  });
  it('ruan, liston, riemërton, dyfishon dhe fshin', async () => {
    await saveStudy(rec('a', 'Alfa'));
    await saveStudy(rec('b', 'Beta'));
    expect((await listStudies()).map((s) => s.id).sort()).toEqual(['a', 'b']);
    await renameStudy('a', 'Alfa e re');
    expect((await getStudy('a'))?.config.title).toBe('Alfa e re');
    const copy = await duplicateStudy('a');
    expect(copy.id).not.toBe('a');
    expect(copy.config.title).toBe('Alfa e re (kopje)');
    await deleteStudy('b');
    expect((await listStudies()).map((s) => s.id)).not.toContain('b');
  });
  it('importon eksportin JSON dhe refuzon skedarë të pavlefshëm', async () => {
    const r = { ...rec('c', 'Gama'), results: runStudy(fast({ algorithms: ['cezar'], metrics: ['korrektesia'] })), status: 'complete' as const };
    const imported = await importStudy(studyJson(r));
    expect(imported.id).not.toBe('c');
    expect(imported.status).toBe('complete');
    expect(imported.results?.algorithms[0].algorithm).toBe('cezar');
    expect(studyCsv(imported)).toContain('Cezar');
    await expect(importStudy('{')).rejects.toThrow(/JSON/);
    expect(() => validateImport({ algorithms: ['xyz'], message: { lengths: [5] } }, 'x', 'n')).toThrow(StudyImportError);
    expect(() => validateImport({ algorithms: ['cezar'], message: { lengths: [] } }, 'x', 'n')).toThrow(/Gjatësitë/);
  });
});

describe('studimi i referencës', () => {
  const rec = validateImport(JSON.parse(readFileSync('public/studime/referenca.json', 'utf8')), 'referenca', 'now');
  it('kalon validimin dhe ka matje reale për çdo kombinim', () => {
    expect(rec.config.algorithms).toHaveLength(ALGORITHM_IDS.length);
    expect(rec.results?.algorithms).toHaveLength(ALGORITHM_IDS.length);
    for (const a of rec.results!.algorithms)
      for (const l of a.lengths) {
        expect(l.correct).toBe(true);
        expect(l.encrypt?.samples).toHaveLength(rec.config.repetitions);
        expect(l.encrypt!.median).toBeGreaterThan(0);
      }
  });
  it('raporti i ruajtur rigjenerohet njësoj nga të dhënat e papërpunuara', () => {
    const saved = readFileSync('research/referenca/report.md', 'utf8').replace(/\r\n/g, '\n');
    expect(reportMarkdown(rec).trim()).toBe(saved.trim());
  });
});

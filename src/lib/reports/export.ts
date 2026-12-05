/** CSV and JSON export of studies. Values are raw measurements in microseconds. */
import { ALGORITHMS } from '../cryptography/registry';
import type { StudyRecord, StudyResults } from '../research/types';

function cell(v: unknown): string {
  if (v === undefined || v === null) return '';
  const s = typeof v === 'number' ? (Number.isFinite(v) ? String(v) : '') : String(v);
  return /[",\n\r;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function rows(head: string[], body: unknown[][]): string {
  return [head, ...body].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
}

/** One row per algorithm × length × direction with summary statistics. */
export function summaryCsv(res: StudyResults): string {
  const head = [
    'algoritmi', 'shkronja', 'njesi', 'mbushje', 'simbole_dalje', 'bajte_dalje', 'korrekt', 'kthim_unik',
    'drejtimi', 'paketa', 'n', 'mediana_us', 'q1_us', 'q3_us', 'iqr_us', 'mesatarja_us', 'devijimi_us', 'min_us', 'max_us',
    'us_per_shkronje', 'shkronja_per_sekonde',
  ];
  const body: unknown[][] = [];
  for (const a of res.algorithms) {
    for (const l of a.lengths) {
      const base = [ALGORITHMS[a.algorithm].name, l.letters, l.units, l.paddingAdded, l.cipherSymbols, l.cipherBytes, l.correct ? 1 : 0, l.uniqueRecovery ?? ''];
      const dirs = [['shifrim', l.encrypt], ['deshifrim', l.decrypt]] as const;
      let any = false;
      for (const [d, t] of dirs) {
        if (!t) continue;
        any = true;
        body.push([...base, d, t.batch, t.n, t.median, t.q1, t.q3, t.iqr, t.mean, t.std, t.min, t.max, t.perLetter, t.throughput]);
      }
      if (!any) body.push([...base, '', '', '', '', '', '', '', '', '', '', '', '', '']);
    }
  }
  return rows(head, body);
}

/** Every raw sample: one row per repetition. */
export function samplesCsv(res: StudyResults): string {
  const head = ['algoritmi', 'shkronja', 'drejtimi', 'perseritja', 'paketa', 'us_per_veprim'];
  const body: unknown[][] = [];
  for (const a of res.algorithms) {
    for (const l of a.lengths) {
      for (const [d, t] of [['shifrim', l.encrypt], ['deshifrim', l.decrypt]] as const) {
        t?.samples.forEach((s, i) => body.push([ALGORITHMS[a.algorithm].name, l.letters, d, i + 1, t.batch, s]));
      }
    }
    if (a.keygen) a.keygen.samples.forEach((s, i) => body.push([ALGORITHMS[a.algorithm].name, '', 'gjenerim_celesi', i + 1, a.keygen?.batch, s]));
  }
  return rows(head, body);
}

export function frequencyCsv(res: StudyResults): string {
  const head = ['algoritmi', 'simboli', 'hapur', 'shifruar'];
  const body: unknown[][] = [];
  for (const a of res.algorithms) {
    const f = a.frequency;
    if (!f || !f.labels.length) continue;
    f.labels.forEach((lab, i) => body.push([ALGORITHMS[a.algorithm].name, lab, f.plainCounts[i] ?? 0, f.cipherCounts[i] ?? 0]));
  }
  return rows(head, body);
}

/** A combined CSV with three sections, for a single download. */
export function studyCsv(rec: StudyRecord): string {
  if (!rec.results) return rows(['mesazh'], [['Studimi nuk ka rezultate.']]);
  const meta = rows(['fusha', 'vlera'], [
    ['titulli', rec.config.title],
    ['data', rec.results.startedAt],
    ['mjedisi', rec.results.environment.userAgent],
    ['perseritje', rec.config.repetitions],
    ['fara', rec.config.message.seed],
  ]);
  return `${meta}\r\n${summaryCsv(rec.results)}\r\n${samplesCsv(rec.results)}\r\n${frequencyCsv(rec.results)}`;
}

export function studyJson(rec: StudyRecord): string {
  return JSON.stringify({ format: 'laboratori-i-kriptografise/studim', ...rec }, null, 2);
}

export function fileSlug(title: string): string {
  const s = title
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
  return s || 'studim';
}

/** Browser download helper. */
export function download(name: string, content: string, type: string): void {
  const blob = new Blob([type.startsWith('text/csv') ? '﻿' + content : content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

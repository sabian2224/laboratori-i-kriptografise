/**
 * One study: results dashboard and report. Loads a local study (?id=) or the bundled
 * reference study (?shembull=referenca). `mode="print"` renders the print layout for PDF.
 */
import { ChevronLeft, FileDown, FileJson, FileSpreadsheet, Printer, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { StudyRecord } from '@/lib/research/types';
import { download, fileSlug, studyCsv, studyJson } from '@/lib/reports/export';
import { getStudy, newId, saveStudy } from '@/lib/storage/studies';
import { validateImport } from '@/lib/storage/validate';
import { Alert } from '../ui/primitives';
import { ReportDocument } from './ReportDocument';
import { EnvironmentStrip, ResultsDashboard } from './ResultsDashboard';

async function load(): Promise<StudyRecord> {
  const q = new URLSearchParams(location.search);
  if (q.get('shembull') === 'referenca') {
    const res = await fetch('/studime/referenca.json');
    if (!res.ok) throw new Error('Studimi i referencës nuk u gjet.');
    const raw = await res.json();
    const rec = validateImport(raw, 'referenca', raw.updatedAt ?? new Date().toISOString());
    return { ...rec, createdAt: raw.createdAt ?? rec.createdAt, updatedAt: raw.updatedAt ?? rec.updatedAt, reference: true };
  }
  // /studime/studim/?id=… or a rewritten /studime/<id>/
  let id = q.get('id');
  if (!id) {
    const m = location.pathname.match(/^\/studime\/([^/]+)\/?$/);
    if (m && !['studim', 'raport', 'krijo'].includes(m[1])) id = decodeURIComponent(m[1]);
  }
  if (!id) throw new Error('Mungon identifikuesi i studimit.');
  const r = await getStudy(id);
  if (!r) throw new Error('Studimi nuk u gjet në këtë pajisje. Studimet ruhen vetëm lokalisht; importo skedarin JSON nëse e ke eksportuar.');
  return r;
}

export default function StudyView({ mode = 'view' }: { mode?: 'view' | 'print' }) {
  const [rec, setRec] = useState<StudyRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'rezultatet' | 'raporti'>('rezultatet');
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    load()
      .then((r) => {
        setRec(r);
        document.title = `${r.config.title} · Laboratori i Kriptografisë`;
        if (mode === 'print' && new URLSearchParams(location.search).get('printo')) setTimeout(() => window.print(), 600);
      })
      .catch((e) => setError(e instanceof Error ? e.message : String(e)));
  }, [mode]);

  if (error) return <Alert kind="error" title="Studimi nuk u hap">{error}</Alert>;
  if (!rec)
    return (
      <div className="space-y-3">
        <div className="skeleton h-8 w-1/2" />
        <div className="skeleton h-40" />
      </div>
    );

  const q = typeof location !== 'undefined' ? location.search : '';
  const printHref = `/studime/raport/${q}${q.includes('printo') ? '' : `${q ? '&' : '?'}printo=1`}`;

  if (mode === 'print') {
    return (
      <div className="report-print mx-auto max-w-[52rem]">
        <div className="no-print mb-6 flex flex-wrap items-center gap-2">
          <button type="button" className="btn btn-primary" onClick={() => window.print()}>
            <Printer aria-hidden="true" /> Printo / ruaj si PDF
          </button>
          <span className="text-sm text-muted">Në dialogun e printimit zgjidh “Ruaj si PDF”. Faqja printohet me sfond të bardhë.</span>
        </div>
        <ReportDocument record={rec} print />
      </div>
    );
  }

  const r = rec.results;
  return (
    <div className="space-y-6">
      <a href="/studime/" className="inline-flex items-center gap-1 text-sm text-muted hover:text-fg">
        <ChevronLeft className="h-4 w-4" aria-hidden="true" /> Studimet
      </a>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">{rec.reference ? 'Studimi i referencës' : 'Studim'}</p>
          <h1 className="mt-2 text-2xl font-semibold">{rec.config.title}</h1>
          {r && (
            <div className="mt-3">
              <EnvironmentStrip results={r} config={rec.config} />
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={printHref} target="_blank" rel="noopener" className="btn btn-primary">
            <FileDown aria-hidden="true" /> PDF
          </a>
          <button type="button" className="btn" onClick={() => download(`${fileSlug(rec.config.title)}.csv`, studyCsv(rec), 'text/csv;charset=utf-8')}>
            <FileSpreadsheet aria-hidden="true" /> CSV
          </button>
          <button type="button" className="btn" onClick={() => download(`${fileSlug(rec.config.title)}.json`, studyJson(rec), 'application/json')}>
            <FileJson aria-hidden="true" /> JSON
          </button>
          {rec.reference ? (
            <button
              type="button"
              className="btn"
              onClick={async () => {
                const nowIso = new Date().toISOString();
                const copy: StudyRecord = { ...rec, id: newId(), reference: undefined, results: null, status: 'draft', createdAt: nowIso, updatedAt: nowIso, config: { ...rec.config, title: `${rec.config.title} (në pajisjen time)` } };
                await saveStudy(copy);
                location.href = `/studime/krijo/?id=${copy.id}&perserit=1`;
              }}
            >
              <RefreshCw aria-hidden="true" /> Përsërite në këtë pajisje
            </button>
          ) : (
            <a href={`/studime/krijo/?id=${rec.id}&perserit=1`} className="btn">
              <RefreshCw aria-hidden="true" /> Përsërit
            </a>
          )}
        </div>
      </header>
      {note && <Alert kind="ok">{note}</Alert>}
      {rec.reference && (
        <Alert kind="info" title="Matje reale nga një mjedis tjetër">
          Ky studim u ekzekutua me skriptin <code className="font-mono">npm run study:reference</code> në Node.js, me të njëjtin motor matjeje që përdor shfletuesi. Konfigurimi, matjet e papërpunuara dhe raporti ndodhen në dosjen{' '}
          <code className="font-mono">research/referenca/</code> të projektit. Numrat vlejnë për atë pajisje.
        </Alert>
      )}
      {!r ? (
        <Alert kind="warn" title="Ky është draft">
          <a className="link" href={`/studime/krijo/?id=${rec.id}`} onClick={() => setNote(null)}>
            Vazhdo konfigurimin dhe ekzekutoje
          </a>
        </Alert>
      ) : (
        <>
          <div className="tabs" role="tablist">
            <button type="button" role="tab" aria-selected={tab === 'rezultatet'} onClick={() => setTab('rezultatet')}>
              Rezultatet
            </button>
            <button type="button" role="tab" aria-selected={tab === 'raporti'} onClick={() => setTab('raporti')}>
              Raporti
            </button>
          </div>
          {tab === 'rezultatet' ? (
            <ResultsDashboard config={rec.config} results={r} />
          ) : (
            <div className="card p-6 md:p-8">
              <ReportDocument record={rec} />
            </div>
          )}
        </>
      )}
    </div>
  );
}

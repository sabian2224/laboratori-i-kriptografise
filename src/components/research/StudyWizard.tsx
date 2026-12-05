/**
 * Research Studio: a six-step wizard. Execution happens in a Web Worker; results are
 * stored locally (IndexedDB) and a deterministic report is generated from them.
 */
import { ArrowLeft, ArrowRight, Check, ChevronRight, Dices, FileDown, FileJson, FileSpreadsheet, Play, Save, Square, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { normalizeLatin } from '@/lib/cryptography/alphabet';
import { ALGORITHM_IDS, ALGORITHMS, COVERAGE_LABEL, FAMILY_LABEL, type AlgorithmId } from '@/lib/cryptography/registry';
import { ADAPTERS } from '@/lib/research/adapters';
import { hypothesisLabel } from '@/lib/research/conclusions';
import { CORPUS_TITLE } from '@/lib/research/corpus';
import { duration } from '@/lib/research/format';
import { configFromTemplate, emptyConfig, OBJECTIVE_SUGGESTIONS, TEMPLATES } from '@/lib/research/templates';
import { METRICS, STUDY_SCHEMA_VERSION, type MetricId, type ProgressEvent, type StructuredHypothesis, type StudyConfig, type StudyRecord } from '@/lib/research/types';
import type { WorkerResponse } from '@/lib/research/worker';
import { download, fileSlug, studyCsv, studyJson } from '@/lib/reports/export';
import { getStudy, newId, saveStudy } from '@/lib/storage/studies';
import { WORKSPACES } from '@/lib/workspaces';
import { Alert } from '../ui/primitives';
import { ReportDocument } from './ReportDocument';
import { EnvironmentStrip, ResultsDashboard } from './ResultsDashboard';

const STEPS = ['Informacioni', 'Algoritmet', 'Konfigurimi', 'Ekzekutimi', 'Rezultatet', 'Raporti'];
const LENGTH_PRESETS = [64, 128, 256, 512, 1024, 2048, 4096, 8192];
const PHASE_LABEL: Record<ProgressEvent['phase'], string> = {
  përgatitja: 'Përgatitja dhe kontrolli i korrektësisë',
  kalibrimi: 'Kalibrimi i paketave',
  ngrohja: 'Ngrohja',
  matja: 'Matja',
  çelësat: 'Gjenerimi i çelësave',
  analiza: 'Frekuencat',
};

/** Plaintexts from the academic exercises (letter ciphers), usable as workloads. */
const EXERCISE_TEXTS: { label: string; text: string }[] = (() => {
  const out: { label: string; text: string }[] = [];
  const seen = new Set<string>();
  for (const id of ['cezar', 'afine', 'vigenere', 'hill', 'playfair'] as AlgorithmId[]) {
    for (const e of WORKSPACES[id].exercises) {
      const plain = e.state.op === 'encrypt' ? e.state.input : e.expected;
      const letters = normalizeLatin(plain).letters;
      if (letters.length < 4 || seen.has(letters)) continue;
      seen.add(letters);
      out.push({ label: `${e.source} · ${ALGORITHMS[id].name}`, text: plain });
    }
  }
  return out;
})();

function keyError(id: AlgorithmId, key: Record<string, string> | undefined): string | null {
  if (!key) return null;
  try {
    ADAPTERS[id].instantiate(key);
    return null;
  } catch (e) {
    return e instanceof Error ? e.message : String(e);
  }
}

function Stepper({ step, maxReached, onGo }: { step: number; maxReached: number; onGo: (i: number) => void }) {
  return (
    <ol className="flex flex-wrap items-center gap-1.5" aria-label="Hapat e studimit">
      {STEPS.map((s, i) => {
        const done = i < step;
        const active = i === step;
        const reachable = i <= maxReached && i !== 3;
        return (
          <li key={s} className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={!reachable || active}
              onClick={() => onGo(i)}
              aria-current={active ? 'step' : undefined}
              className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-sm transition-colors ${
                active ? 'border-accent/60 bg-accent-soft text-fg' : done ? 'border-line text-fg hover:bg-surface' : 'border-transparent text-faint'
              } disabled:cursor-default`}
            >
              <span className={`grid h-5 w-5 place-items-center rounded-full font-mono text-[0.7rem] ${active ? 'bg-accent text-white' : done ? 'bg-surface-2 text-fg' : 'bg-surface text-faint'}`}>
                {done ? <Check className="h-3 w-3" /> : i + 1}
              </span>
              <span className="hidden sm:inline">{s}</span>
            </button>
            {i < STEPS.length - 1 && <ChevronRight className="h-3.5 w-3.5 text-faint" aria-hidden="true" />}
          </li>
        );
      })}
    </ol>
  );
}

function HypothesisEditor({ value, onChange }: { value: StructuredHypothesis | null; onChange: (h: StructuredHypothesis | null) => void }) {
  const kind = value?.kind ?? 'none';
  const sel = (v: AlgorithmId, set: (x: AlgorithmId) => void, label: string) => (
    <label className="block">
      <span className="field-label">{label}</span>
      <select className="input" value={v} onChange={(e) => set(e.target.value as AlgorithmId)}>
        {ALGORITHM_IDS.map((id) => (
          <option key={id} value={id}>
            {ALGORITHMS[id].name}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <div className="card-inset space-y-3 p-4">
      <label className="block">
        <span className="field-label">Hipoteza e testueshme (opsionale)</span>
        <select
          className="input"
          value={kind}
          onChange={(e) => {
            const k = e.target.value;
            if (k === 'none') onChange(null);
            else if (k === 'faster') onChange({ kind: 'faster', a: 'afine', b: 'hill', direction: 'encrypt' });
            else if (k === 'linear') onChange({ kind: 'linear', algorithm: 'vigenere' });
            else if (k === 'frequency-preserved') onChange({ kind: 'frequency-preserved', algorithm: 'cezar' });
            else onChange({ kind: 'all-correct' });
          }}
        >
          <option value="none">Pa vlerësim automatik</option>
          <option value="faster">A është X më i shpejtë se Y?</option>
          <option value="linear">A rritet koha linearisht me gjatësinë?</option>
          <option value="frequency-preserved">A ruhet profili i frekuencave?</option>
          <option value="all-correct">A rikthejnë të gjitha saktë?</option>
        </select>
        <span className="field-help block">Me një hipotezë të strukturuar, raporti e vlerëson nga matjet dhe thotë kur provat nuk mjaftojnë.</span>
      </label>
      {value?.kind === 'faster' && (
        <div className="grid gap-3 sm:grid-cols-3">
          {sel(value.a, (a) => onChange({ ...value, a }), 'Algoritmi X')}
          {sel(value.b, (b) => onChange({ ...value, b }), 'Algoritmi Y')}
          <label className="block">
            <span className="field-label">Veprimi</span>
            <select className="input" value={value.direction} onChange={(e) => onChange({ ...value, direction: e.target.value as 'encrypt' | 'decrypt' })}>
              <option value="encrypt">Shifrimi</option>
              <option value="decrypt">Deshifrimi</option>
            </select>
          </label>
        </div>
      )}
      {(value?.kind === 'linear' || value?.kind === 'frequency-preserved') && sel(value.algorithm, (algorithm) => onChange({ ...value, algorithm }), 'Algoritmi')}
      {value && <p className="text-xs text-muted">Formulimi: {hypothesisLabel(value)}</p>}
    </div>
  );
}

function hypothesisAlgorithms(h: StructuredHypothesis | null): AlgorithmId[] {
  if (!h) return [];
  if (h.kind === 'faster') return [h.a, h.b];
  if (h.kind === 'linear' || h.kind === 'frequency-preserved') return [h.algorithm];
  return [];
}

export default function StudyWizard() {
  const [config, setConfig] = useState<StudyConfig>(emptyConfig);
  const [step, setStep] = useState(0);
  const [maxReached, setMaxReached] = useState(0);
  const [draftId, setDraftId] = useState<string | null>(null);
  const [record, setRecord] = useState<StudyRecord | null>(null);
  const [progress, setProgress] = useState<ProgressEvent | null>(null);
  const [runError, setRunError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [lengthInput, setLengthInput] = useState('');
  const worker = useRef<Worker | null>(null);
  const top = useRef<HTMLDivElement>(null);

  // ?shabllon=<id> or ?id=<study> (edit a draft or repeat a study)
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const t = TEMPLATES.find((x) => x.id === q.get('shabllon'));
    if (t) setConfig(configFromTemplate(t));
    const id = q.get('id');
    if (id) {
      getStudy(id)
        .then((r) => {
          if (!r) return;
          setConfig(structuredClone(r.config));
          if (r.status === 'draft') setDraftId(r.id);
          else setConfig((c) => ({ ...c, title: q.get('perserit') ? `${r.config.title} (përsëritje)` : c.title }));
          setMaxReached(2);
          setStep(q.get('perserit') ? 2 : 0);
        })
        .catch(() => {});
    }
    return () => worker.current?.terminate();
  }, []);

  const go = (i: number) => {
    setStep(i);
    setMaxReached((m) => Math.max(m, i));
    top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const patch = (p: Partial<StudyConfig>) => setConfig((c) => ({ ...c, ...p }));
  const patchMsg = (p: Partial<StudyConfig['message']>) => setConfig((c) => ({ ...c, message: { ...c.message, ...p } }));

  const keyErrors = useMemo(() => Object.fromEntries(config.algorithms.map((id) => [id, keyError(id, config.keys[id])])), [config.algorithms, config.keys]);
  const customLetters = normalizeLatin(config.message.text).letters;
  const issues: string[][] = [
    config.title.trim() ? [] : ['Shkruaj një titull.'],
    config.algorithms.length ? [] : ['Zgjidh të paktën një algoritëm.'],
    [
      ...(config.message.lengths.length ? [] : ['Zgjidh të paktën një gjatësi.']),
      ...((config.message.source === 'custom' || config.message.source === 'exercise') && !customLetters ? ['Teksti nuk ka shkronja A–Z.'] : []),
      ...(config.metrics.length ? [] : ['Zgjidh të paktën një metrikë.']),
      ...Object.entries(keyErrors)
        .filter(([, e]) => e)
        .map(([id, e]) => `${ALGORITHMS[id as AlgorithmId].name}: ${e}`),
    ],
  ];

  const tasks = config.metrics.includes('koha') ? config.algorithms.length * config.message.lengths.length * 2 : 0;
  const estimateMs = tasks * config.repetitions * Math.max(config.minSampleMs, 0.5) * 1.15 + tasks * (config.warmup + 4) * config.minSampleMs + 300;

  const saveDraft = async () => {
    const id = draftId ?? newId();
    const nowIso = new Date().toISOString();
    await saveStudy({ id, version: STUDY_SCHEMA_VERSION, config, results: null, status: 'draft', createdAt: nowIso, updatedAt: nowIso });
    setDraftId(id);
    setSaved('Drafti u ruajt në këtë pajisje.');
    setTimeout(() => setSaved(null), 2500);
  };

  const run = () => {
    setRunError(null);
    setRecord(null);
    setProgress({ phase: 'përgatitja', done: 0, total: 1, label: 'Nisja e procesit të punës…' });
    go(3);
    worker.current?.terminate();
    const w = new Worker(new URL('../../lib/research/worker.ts', import.meta.url), { type: 'module' });
    worker.current = w;
    w.onmessage = async (e: MessageEvent<WorkerResponse>) => {
      const m = e.data;
      if (m.type === 'progress') setProgress(m.event);
      else if (m.type === 'error') {
        setRunError(m.message);
        setProgress(null);
        w.terminate();
      } else if (m.type === 'done') {
        w.terminate();
        worker.current = null;
        const nowIso = new Date().toISOString();
        const rec: StudyRecord = {
          id: draftId ?? newId(),
          version: STUDY_SCHEMA_VERSION,
          config: m.config,
          results: m.results,
          status: 'complete',
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        setConfig(m.config);
        try {
          await saveStudy(rec);
        } catch {
          setSaved('Rezultatet nuk u ruajtën lokalisht (IndexedDB i padisponueshëm). Eksporto JSON për t’i mbajtur.');
        }
        setDraftId(null);
        setRecord(rec);
        setProgress(null);
        go(4);
      }
    };
    w.onerror = (ev) => {
      setRunError(ev.message || 'Procesi i punës dështoi.');
      setProgress(null);
    };
    w.postMessage({ type: 'run', config });
  };

  const cancel = () => {
    worker.current?.terminate();
    worker.current = null;
    setProgress(null);
    setRunError('Ekzekutimi u anulua. Asnjë rezultat i pjesshëm nuk u ruajt.');
  };

  const toggleAlgo = (id: AlgorithmId) =>
    setConfig((c) => {
      const has = c.algorithms.includes(id);
      const algorithms = has ? c.algorithms.filter((x) => x !== id) : ALGORITHM_IDS.filter((x) => x === id || c.algorithms.includes(x));
      return { ...c, algorithms };
    });

  const toggleMetric = (id: MetricId) => setConfig((c) => ({ ...c, metrics: c.metrics.includes(id) ? c.metrics.filter((m) => m !== id) : [...c.metrics, id] }));

  return (
    <div ref={top} className="scroll-mt-20 space-y-6">
      <div className="no-print">
        <Stepper step={step} maxReached={record ? 5 : Math.min(maxReached, 2)} onGo={go} />
      </div>

      {/* ------------------------------------------------------------ 1. information */}
      {step === 0 && (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <section className="card space-y-5 p-5">
            <h2 className="text-lg font-semibold">Pyetja e studimit</h2>
            <label className="block">
              <span className="field-label">Titulli</span>
              <input className="input" value={config.title} onChange={(e) => patch({ title: e.target.value })} placeholder="p.sh. Koha e shifrimit te Hill dhe shifra afine" />
            </label>
            <div>
              <label className="block">
                <span className="field-label">Qëllimi</span>
                <textarea className="input" rows={2} value={config.objective} onChange={(e) => patch({ objective: e.target.value })} />
              </label>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {OBJECTIVE_SUGGESTIONS.map((s) => (
                  <button key={s.label} type="button" className="chip cursor-pointer hover:text-fg" onClick={() => patch({ objective: s.text })}>
                    + {s.label}
                  </button>
                ))}
              </div>
            </div>
            <label className="block">
              <span className="field-label">Pyetja kërkimore</span>
              <textarea className="input" rows={2} value={config.question} onChange={(e) => patch({ question: e.target.value })} placeholder="Një pyetje që cakton veprimin, njësinë dhe hyrjet." />
              <span className="field-help block">“Cili algoritëm është më i miri?” nuk testohet; “Si ndryshon koha e shifrimit të Hill kur dyfishohet gjatësia?” po.</span>
            </label>
            <label className="block">
              <span className="field-label">Hipoteza</span>
              <textarea className="input" rows={2} value={config.hypothesisText} onChange={(e) => patch({ hypothesisText: e.target.value })} />
            </label>
            <HypothesisEditor value={config.hypothesis} onChange={(h) => patch({ hypothesis: h, hypothesisText: config.hypothesisText || (h ? hypothesisLabel(h) : '') })} />
          </section>
          <aside className="space-y-3">
            <p className="eyebrow">Shabllone</p>
            <p className="text-sm text-muted">Një shabllon plotëson të gjitha hapat; çdo fushë mund të ndryshohet më pas.</p>
            <div className="space-y-2">
              {TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setConfig(configFromTemplate(t));
                    setMaxReached(2);
                  }}
                  className={`card block w-full p-4 text-left transition-colors hover:border-faint/60 ${config.templateId === t.id ? 'border-accent/60' : ''}`}
                >
                  <span className="text-sm font-medium">{t.title}</span>
                  <span className="mt-0.5 block text-xs text-muted">{t.summary}</span>
                </button>
              ))}
            </div>
          </aside>
        </div>
      )}

      {/* ------------------------------------------------------------ 2. algorithms */}
      {step === 1 && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">Zgjidh algoritmet</h2>
              <p className="text-sm text-muted">Një algoritëm për një studim përshkrues, disa për krahasim. Të gjithë marrin të njëjtën ngarkesë.</p>
            </div>
            <div className="flex gap-2">
              <button type="button" className="btn btn-sm" onClick={() => patch({ algorithms: [...ALGORITHM_IDS] })}>
                Të gjithë
              </button>
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => patch({ algorithms: [] })}>
                Asnjë
              </button>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ALGORITHM_IDS.map((id) => {
              const a = ALGORITHMS[id];
              const on = config.algorithms.includes(id);
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleAlgo(id)}
                  className={`card relative flex flex-col p-4 text-left transition-colors ${on ? 'border-accent/70 bg-accent-soft' : 'hover:border-faint/60'}`}
                >
                  <span className={`absolute right-3 top-3 grid h-5 w-5 place-items-center rounded-md border ${on ? 'border-accent bg-accent text-white' : 'border-line'}`}>{on && <Check className="h-3.5 w-3.5" />}</span>
                  <span className="text-xs text-muted">{FAMILY_LABEL[a.family]}</span>
                  <span className="mt-0.5 pr-6 text-sm font-semibold">{a.name}</span>
                  <span className="mt-1 text-xs text-muted">{a.tagline}</span>
                  <span className="mt-3 text-[0.7rem] text-faint">
                    {COVERAGE_LABEL[a.coverage]} · njësia: {a.unit}
                  </span>
                </button>
              );
            })}
          </div>
          {hypothesisAlgorithms(config.hypothesis).some((h) => !config.algorithms.includes(h)) && (
            <Alert kind="warn" title="Hipoteza përmend algoritme që nuk janë zgjedhur">
              <button type="button" className="link" onClick={() => patch({ algorithms: ALGORITHM_IDS.filter((x) => config.algorithms.includes(x) || hypothesisAlgorithms(config.hypothesis).includes(x)) })}>
                Shtoji në studim
              </button>
            </Alert>
          )}
        </section>
      )}

      {/* ------------------------------------------------------------ 3. configuration */}
      {step === 2 && (
        <div className="grid gap-5 lg:grid-cols-2">
          <section className="card space-y-5 p-5">
            <h2 className="text-lg font-semibold">Mesazhi</h2>
            <div className="segmented flex-wrap" role="group" aria-label="Burimi i mesazhit">
              {(
                [
                  ['corpus', 'Korpusi shqip'],
                  ['random', 'Shkronja të rastësishme'],
                  ['exercise', 'Ushtrim akademik'],
                  ['custom', 'Teksti im'],
                ] as const
              ).map(([v, l]) => (
                <button key={v} type="button" aria-pressed={config.message.source === v} onClick={() => patchMsg({ source: v, text: v === 'exercise' ? EXERCISE_TEXTS[0]?.text ?? '' : v === 'custom' ? config.message.text : '' })}>
                  {l}
                </button>
              ))}
            </div>
            {config.message.source === 'corpus' && <p className="text-sm text-muted">{CORPUS_TITLE}: tekst origjinal shqip rreth 3 000 shkronja. Fara cakton pikën e fillimit; mesazhet më të gjata e përsërisin ciklikisht.</p>}
            {config.message.source === 'random' && <p className="text-sm text-muted">Shkronja uniforme A–Z nga një gjenerator me farë, i riprodhueshëm. Mungon struktura e gjuhës, ndaj frekuencat nuk kanë kuptim gjuhësor.</p>}
            {config.message.source === 'exercise' && (
              <label className="block">
                <span className="field-label">Ushtrimi</span>
                <select className="input" value={config.message.text} onChange={(e) => patchMsg({ text: e.target.value })}>
                  {EXERCISE_TEXTS.map((x) => (
                    <option key={x.label} value={x.text}>
                      {x.label}: {x.text}
                    </option>
                  ))}
                </select>
                <span className="field-help block">Teksti i shkurtër përsëritet derisa të arrijë gjatësinë e zgjedhur.</span>
              </label>
            )}
            {config.message.source === 'custom' && (
              <label className="block">
                <span className="field-label">Teksti</span>
                <textarea className="input" rows={4} value={config.message.text} onChange={(e) => patchMsg({ text: e.target.value })} />
                <span className="field-help block">{customLetters.length} shkronja A–Z pas normalizimit. Përsëritet deri në gjatësinë e zgjedhur.</span>
              </label>
            )}
            <div>
              <span className="field-label">Gjatësitë (shkronja)</span>
              <div className="flex flex-wrap gap-1.5">
                {[...new Set([...LENGTH_PRESETS, ...config.message.lengths])]
                  .sort((a, b) => a - b)
                  .map((L) => {
                    const on = config.message.lengths.includes(L);
                    return (
                      <button
                        key={L}
                        type="button"
                        aria-pressed={on}
                        className={`chip chip-mono h-7 cursor-pointer px-2.5 text-xs ${on ? 'chip-accent' : 'hover:text-fg'}`}
                        onClick={() => patchMsg({ lengths: on ? config.message.lengths.filter((x) => x !== L) : [...config.message.lengths, L].sort((a, b) => a - b) })}
                      >
                        {L}
                      </button>
                    );
                  })}
                <form
                  className="flex"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const L = Math.round(Number(lengthInput));
                    if (L >= 2 && L <= 100000 && !config.message.lengths.includes(L)) patchMsg({ lengths: [...config.message.lengths, L].sort((a, b) => a - b) });
                    setLengthInput('');
                  }}
                >
                  <input className="input input-mono h-7 min-h-0 w-20 py-0 text-xs" inputMode="numeric" placeholder="tjetër" value={lengthInput} onChange={(e) => setLengthInput(e.target.value)} aria-label="Shto gjatësi" />
                </form>
              </div>
              <p className="field-help">Tri ose më shumë gjatësi lejojnë vlerësimin e rritjes. Hill shton X kur gjatësia është tek.</p>
            </div>
            <Alert kind="info" title="Normalizimi">
              Teksti kthehet në shkronja A–Z: Ç → C, Ë → E, shenjat diakritike hiqen, hapësirat dhe pikësimi hiqen. Pastaj çdo algoritëm përgatit njësitë e veta: çifte me mbushje X (Hill, Playfair, ku edhe J → I), 5 bitë për shkronjë (Vernam), një
              shkronjë për bllok (Pohlig–Hellman, RSA, Rabin, ElGamal me P = indeksi + 1), çifte me 5 bitë (çanta e shpinës). Përgatitja bëhet jashtë matjes.
            </Alert>
          </section>

          <section className="space-y-5">
            <div className="card space-y-4 p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-semibold">Çelësat</h2>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setConfig((c) => ({ ...c, keys: Object.fromEntries(c.algorithms.map((id) => [id, ADAPTERS[id].generateKey()])) }))}
                >
                  <Dices aria-hidden="true" /> Gjenero të gjithë
                </button>
              </div>
              <p className="text-sm text-muted">Çelësat bosh gjenerohen automatikisht me crypto.getRandomValues para ekzekutimit dhe ruhen me studimin.</p>
              <div className="space-y-3">
                {config.algorithms.map((id) => {
                  const k = config.keys[id];
                  const err = keyErrors[id];
                  return (
                    <div key={id} className="card-inset p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium">{ALGORITHMS[id].name}</span>
                        <div className="flex gap-1">
                          <button type="button" className="btn btn-sm btn-ghost" onClick={() => setConfig((c) => ({ ...c, keys: { ...c.keys, [id]: ADAPTERS[id].generateKey() } }))}>
                            <Dices aria-hidden="true" /> Gjenero
                          </button>
                          {k && (
                            <button
                              type="button"
                              className="btn btn-sm btn-ghost btn-icon"
                              aria-label="Hiq çelësin"
                              onClick={() =>
                                setConfig((c) => {
                                  const keys = { ...c.keys };
                                  delete keys[id];
                                  return { ...c, keys };
                                })
                              }
                            >
                              <X aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>
                      {id === 'vernam' ? (
                        <p className="mt-1 text-xs text-muted">Çelës i ri i rastësishëm për çdo mesazh; nuk ripërdoret.</p>
                      ) : k ? (
                        <div className="mt-2 grid gap-2 sm:grid-cols-2">
                          {Object.entries(k).map(([f, v]) => (
                            <label key={f} className="flex items-center gap-2">
                              <span className="w-12 shrink-0 font-mono text-xs text-muted">{f}</span>
                              <input
                                className="input input-mono h-8 min-h-0 py-1"
                                value={v}
                                aria-invalid={Boolean(err)}
                                onChange={(e) => setConfig((c) => ({ ...c, keys: { ...c.keys, [id]: { ...(c.keys[id] ?? {}), [f]: e.target.value } } }))}
                              />
                            </label>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-1 text-xs text-faint">Do të gjenerohet automatikisht.</p>
                      )}
                      {err && <p className="mt-2 text-xs text-bad">{err}</p>}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="card space-y-4 p-5">
              <h2 className="text-lg font-semibold">Metrikat</h2>
              <div className="space-y-2">
                {METRICS.map((m) => (
                  <label key={m.id} className="flex cursor-pointer items-start gap-3 rounded-lg p-2 hover:bg-surface">
                    <input type="checkbox" className="mt-1 accent-[var(--accent)]" checked={config.metrics.includes(m.id)} onChange={() => toggleMetric(m.id)} />
                    <span>
                      <span className="text-sm font-medium">{m.label}</span>
                      <span className={`chip ml-2 ${m.kind === 'teorike' ? 'chip-accent' : 'chip-data'}`}>{m.kind}</span>
                      <span className="block text-xs text-muted">{m.description}</span>
                    </span>
                  </label>
                ))}
              </div>
              <label className="block">
                <span className="field-label">Përsëritje</span>
                <input type="number" min={3} max={500} className="input input-mono w-32" value={config.repetitions} onChange={(e) => patch({ repetitions: Math.max(3, Math.min(500, Number(e.target.value) || 3)) })} />
                <span className="field-help block">Çdo përsëritje mat çdo kombinim algoritëm × gjatësi × drejtim një herë. Me më pak se 10 përsëritje shpërndarja është e paqëndrueshme.</span>
              </label>
              <details className="disclosure rounded-lg border border-line">
                <summary className="px-3 py-2 text-sm">
                  <ChevronRight className="chev h-4 w-4 text-muted" aria-hidden="true" /> Opsione të avancuara
                </summary>
                <div className="grid gap-3 border-t border-line p-3 sm:grid-cols-3">
                  <label className="block">
                    <span className="field-label">Ngrohje (paketa)</span>
                    <input type="number" min={0} max={50} className="input input-mono" value={config.warmup} onChange={(e) => patch({ warmup: Math.max(0, Math.min(50, Number(e.target.value) || 0)) })} />
                  </label>
                  <label className="block">
                    <span className="field-label">Paketa min. (ms)</span>
                    <input type="number" min={0.5} max={50} step={0.5} className="input input-mono" value={config.minSampleMs} onChange={(e) => patch({ minSampleMs: Math.max(0.5, Math.min(50, Number(e.target.value) || 2)) })} />
                  </label>
                  <label className="block">
                    <span className="field-label">Fara</span>
                    <input type="number" min={0} className="input input-mono" value={config.message.seed} onChange={(e) => patchMsg({ seed: Math.max(0, Math.floor(Number(e.target.value) || 0)) })} />
                  </label>
                  <p className="text-xs text-muted sm:col-span-3">
                    Veprimet e shpejta përsëriten në paketë derisa paketa të zgjasë të paktën kaq milisekonda; koha për veprim = kohëzgjatja / madhësia e paketës. Fara cakton ngarkesën dhe rendin e rastësishëm të matjeve.
                  </p>
                </div>
              </details>
            </div>
          </section>
        </div>
      )}

      {/* ------------------------------------------------------------ 4. execution */}
      {step === 3 && (
        <section className="card mx-auto max-w-2xl space-y-5 p-6">
          <h2 className="text-lg font-semibold">Ekzekutimi</h2>
          {progress && (
            <>
              <p className="text-sm text-muted">Eksperimenti po ekzekutohet në një proces të veçantë pune; ndërfaqja mbetet e lirë. Rezultatet ruhen vetëm kur përfundon.</p>
              <div>
                <div className="mb-1.5 flex justify-between text-sm">
                  <span>{PHASE_LABEL[progress.phase]}</span>
                  <span className="font-mono text-muted">
                    {progress.done}/{progress.total}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-surface" role="progressbar" aria-valuemin={0} aria-valuemax={progress.total} aria-valuenow={progress.done}>
                  <div className="h-full rounded-full bg-data transition-[width] duration-200" style={{ width: `${(progress.done / Math.max(1, progress.total)) * 100}%` }} />
                </div>
                <p className="mt-1.5 font-mono text-xs text-faint">{progress.label}</p>
              </div>
              <ol className="grid grid-cols-3 gap-1.5 text-xs sm:grid-cols-6">
                {(Object.keys(PHASE_LABEL) as ProgressEvent['phase'][]).map((p) => (
                  <li key={p} className={`rounded-md border px-2 py-1 text-center ${p === progress.phase ? 'border-data/50 text-data' : 'border-line text-faint'}`}>
                    {p}
                  </li>
                ))}
              </ol>
              <button type="button" className="btn btn-danger" onClick={cancel}>
                <Square aria-hidden="true" /> Anulo
              </button>
            </>
          )}
          {runError && (
            <>
              <Alert kind="error" title="Eksperimenti nuk përfundoi">
                {runError}
              </Alert>
              <div className="flex gap-2">
                <button type="button" className="btn" onClick={() => go(2)}>
                  <ArrowLeft aria-hidden="true" /> Kthehu te konfigurimi
                </button>
                <button type="button" className="btn btn-primary" onClick={run}>
                  <Play aria-hidden="true" /> Provo sërish
                </button>
              </div>
            </>
          )}
        </section>
      )}

      {/* ------------------------------------------------------------ 5. results */}
      {step === 4 && record?.results && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">{record.config.title}</h2>
              <div className="mt-2">
                <EnvironmentStrip results={record.results} config={record.config} />
              </div>
            </div>
            <a href={`/studime/studim/?id=${record.id}`} className="btn btn-sm">
              Hape te Studimet e mia
            </a>
          </div>
          <ResultsDashboard config={record.config} results={record.results} />
        </section>
      )}

      {/* ------------------------------------------------------------ 6. report */}
      {step === 5 && record?.results && (
        <section className="space-y-4">
          <div className="no-print flex flex-wrap gap-2">
            <a href={`/studime/raport/?id=${record.id}&printo=1`} target="_blank" rel="noopener" className="btn btn-primary">
              <FileDown aria-hidden="true" /> PDF
            </a>
            <button type="button" className="btn" onClick={() => download(`${fileSlug(record.config.title)}.csv`, studyCsv(record), 'text/csv;charset=utf-8')}>
              <FileSpreadsheet aria-hidden="true" /> CSV
            </button>
            <button type="button" className="btn" onClick={() => download(`${fileSlug(record.config.title)}.json`, studyJson(record), 'application/json')}>
              <FileJson aria-hidden="true" /> JSON
            </button>
          </div>
          <div className="card p-6 md:p-8">
            <ReportDocument record={record} />
          </div>
        </section>
      )}

      {/* ------------------------------------------------------------ navigation */}
      {step !== 3 && (
        <div className="no-print flex flex-wrap items-center gap-3 border-t border-line pt-5">
          {step > 0 && step !== 4 && (
            <button type="button" className="btn" onClick={() => go(step - 1)}>
              <ArrowLeft aria-hidden="true" /> Prapa
            </button>
          )}
          {step === 4 && (
            <button type="button" className="btn" onClick={() => go(2)}>
              <ArrowLeft aria-hidden="true" /> Ndrysho konfigurimin
            </button>
          )}
          {step < 3 && (
            <button type="button" className="btn btn-ghost" onClick={saveDraft}>
              <Save aria-hidden="true" /> Ruaj draftin
            </button>
          )}
          {saved && <span className="text-sm text-muted">{saved}</span>}
          <div className="ml-auto flex items-center gap-3">
            {step <= 2 && issues[step].length > 0 && <span className="text-sm text-warn">{issues[step][0]}</span>}
            {step === 2 && issues[2].length === 0 && config.metrics.includes('koha') && <span className="text-sm text-muted">Kohëzgjatja e pritur ≈ {duration(estimateMs * 1000)}</span>}
            {step < 2 && (
              <button
                type="button"
                className="btn btn-primary"
                disabled={issues[step].length > 0}
                onClick={() => {
                  if (step === 0) {
                    const extra = hypothesisAlgorithms(config.hypothesis).filter((x) => !config.algorithms.includes(x));
                    if (extra.length) patch({ algorithms: ALGORITHM_IDS.filter((x) => config.algorithms.includes(x) || extra.includes(x)) });
                  }
                  go(step + 1);
                }}
              >
                Vazhdo <ArrowRight aria-hidden="true" />
              </button>
            )}
            {step === 2 && (
              <button type="button" className="btn btn-primary" disabled={issues.flat().length > 0} onClick={run}>
                <Play aria-hidden="true" /> Ekzekuto studimin
              </button>
            )}
            {step === 4 && (
              <button type="button" className="btn btn-primary" onClick={() => go(5)}>
                Raporti <ArrowRight aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

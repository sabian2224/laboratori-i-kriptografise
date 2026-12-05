/**
 * Algorithm workspace island: input, key configuration, live result, visualisation,
 * step-by-step mathematics, academic exercises and (where supported) cryptanalysis.
 */
import { ArrowLeftRight, BookOpenCheck, Calculator, CircleCheck, CircleX, Dices, FlaskConical, RotateCcw, ShieldAlert } from 'lucide-react';
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { ALGORITHMS, type AlgorithmId } from '@/lib/cryptography/registry';
import { isMathInputError } from '@/lib/mathematics/trace';
import { WORKSPACES } from '@/lib/workspaces';
import type { FieldDef, RunResult, WorkspaceState } from '@/lib/workspaces/types';
import { Alert, CopyButton, Disclosure, SourceChip } from '../ui/primitives';
import { TraceView } from '../ui/TraceView';
import { Cryptanalysis } from './Cryptanalysis';
import { Viz } from './Viz';

type Tab = 'lab' | 'ushtrime' | 'analiza';

interface Outcome {
  result?: RunResult;
  error?: { message: string; evidence?: string; field?: string };
}

function compute(id: AlgorithmId, s: WorkspaceState): Outcome {
  try {
    return { result: WORKSPACES[id].run(s) };
  } catch (e) {
    if (isMathInputError(e)) return { error: { message: e.message, evidence: e.evidence, field: e.field } };
    return { error: { message: e instanceof Error ? e.message : String(e) } };
  }
}

function MatrixInput({ value, onChange, invalid, id }: { value: string; onChange: (v: string) => void; invalid: boolean; id: string }) {
  const cells = value.trim().split(/[\s,;]+/);
  const get = (i: number) => cells[i] ?? '';
  const set = (i: number, v: string) => {
    const next = [0, 1, 2, 3].map((j) => (j === i ? v.trim() : get(j)));
    onChange(next.join(' '));
  };
  return (
    <div className="inline-flex items-center gap-2" id={id}>
      <span className="font-mono text-sm text-muted">A =</span>
      <div className="relative grid grid-cols-2 gap-1.5 px-2.5 py-1.5 before:absolute before:inset-y-0 before:left-0 before:w-2 before:rounded-l-md before:border before:border-r-0 before:border-muted after:absolute after:inset-y-0 after:right-0 after:w-2 after:rounded-r-md after:border after:border-l-0 after:border-muted">
        {[0, 1, 2, 3].map((i) => (
          <input
            key={i}
            className="input input-mono h-9 w-16 text-center"
            inputMode="numeric"
            value={get(i)}
            aria-label={`Elementi ${i < 2 ? 1 : 2},${(i % 2) + 1}`}
            aria-invalid={invalid}
            onChange={(e) => set(i, e.target.value)}
          />
        ))}
      </div>
    </div>
  );
}

function Field({ f, value, onChange, invalid }: { f: FieldDef; value: string; onChange: (v: string) => void; invalid: boolean }) {
  const id = `f-${f.name}`;
  let control: React.ReactNode;
  switch (f.kind) {
    case 'select':
      control = (
        <select id={id} className="input" value={value} onChange={(e) => onChange(e.target.value)}>
          {f.options?.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      );
      break;
    case 'matrix2':
      control = <MatrixInput id={id} value={value} onChange={onChange} invalid={invalid} />;
      break;
    case 'textarea':
      control = <textarea id={id} className="input input-mono" rows={2} value={value} placeholder={f.placeholder} aria-invalid={invalid} spellCheck={false} onChange={(e) => onChange(e.target.value)} />;
      break;
    default:
      control = (
        <input
          id={id}
          className={`input ${f.kind === 'text' ? '' : 'input-mono'}`}
          inputMode={f.kind === 'int' ? 'numeric' : undefined}
          value={value}
          placeholder={f.placeholder}
          aria-invalid={invalid}
          spellCheck={false}
          autoComplete="off"
          onChange={(e) => onChange(e.target.value)}
        />
      );
  }
  return (
    <div className={f.kind === 'textarea' || f.kind === 'matrix2' ? 'sm:col-span-2' : ''}>
      <label htmlFor={id} className="field-label">
        {f.label}
      </label>
      {control}
      {f.help && <p className="field-help">{f.help}</p>}
    </div>
  );
}

export default function Workspace({ id }: { id: AlgorithmId }) {
  const def = WORKSPACES[id];
  const meta = ALGORITHMS[id];
  const [tab, setTab] = useState<Tab>('lab');
  const [state, setState] = useState<WorkspaceState>(def.defaults);
  const [exercise, setExercise] = useState<string | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const deferred = useDeferredValue(state);
  const out = useMemo(() => compute(id, deferred), [id, deferred]);
  const op = def.operations.find((o) => o.id === state.op) ?? def.operations[0];
  const ex = def.exercises.find((e) => e.id === exercise);

  // deep link: ?ushtrim=<id>
  useEffect(() => {
    const q = new URLSearchParams(location.search).get('ushtrim');
    const e = q && def.exercises.find((x) => x.id === q);
    if (e) {
      setState(structuredClone(e.state));
      setExercise(e.id);
    }
  }, [def]);

  const visible = def.fields.filter((f) => (!f.ops || f.ops.includes(state.op)) && (!f.when || f.when.values.includes(state.params[f.when.field] ?? '')));
  const setParam = (name: string, v: string) => setState((s) => ({ ...s, params: { ...s.params, [name]: v } }));
  const loadExercise = (eid: string) => {
    const e = def.exercises.find((x) => x.id === eid);
    if (!e) return;
    setState(structuredClone(e.state));
    setExercise(e.id);
    setTab('lab');
    const u = new URL(location.href);
    u.searchParams.set('ushtrim', e.id);
    history.replaceState(null, '', u);
    top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const clearExercise = () => {
    setExercise(null);
    const u = new URL(location.href);
    u.searchParams.delete('ushtrim');
    history.replaceState(null, '', u);
  };

  const r = out.result;
  const matches = ex && r ? r.output === ex.expected : null;

  return (
    <div ref={top} className="scroll-mt-20">
      <div className="tabs mb-5" role="tablist" aria-label="Pjesët e hapësirës së punës">
        <button type="button" role="tab" aria-selected={tab === 'lab'} onClick={() => setTab('lab')}>
          <Calculator aria-hidden="true" /> Laboratori
        </button>
        <button type="button" role="tab" aria-selected={tab === 'ushtrime'} onClick={() => setTab('ushtrime')}>
          <BookOpenCheck aria-hidden="true" /> Ushtrime akademike <span className="chip chip-mono h-5">{def.exercises.length}</span>
        </button>
        {meta.hasCryptanalysis && (
          <button type="button" role="tab" aria-selected={tab === 'analiza'} onClick={() => setTab('analiza')}>
            <ShieldAlert aria-hidden="true" /> Kriptanaliza
          </button>
        )}
      </div>

      {tab === 'lab' && (
        <div className="space-y-5">
          {ex && (
            <div className="card-inset flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
              <SourceChip code={ex.source} />
              <span className="font-medium">{ex.title}</span>
              <span className="text-muted">Pritet:</span>
              <span className="font-mono text-data">{ex.expected}</span>
              {matches !== null && (
                <span className={`chip ${matches ? 'chip-ok' : 'chip-warn'}`}>
                  {matches ? <CircleCheck className="h-3.5 w-3.5" /> : <CircleX className="h-3.5 w-3.5" />}
                  {matches ? 'Përputhet' : 'Hyrja ndryshoi'}
                </span>
              )}
              <button type="button" className="btn btn-sm btn-ghost ml-auto" onClick={clearExercise}>
                Mbyll
              </button>
            </div>
          )}

          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
            {/* ------------------------------------------------ inputs */}
            <section className="card space-y-5 p-5" aria-label="Hyrja dhe çelësi">
              {def.operations.length > 1 && (
                <div className="segmented" role="group" aria-label="Veprimi">
                  {def.operations.map((o) => (
                    <button key={o.id} type="button" aria-pressed={o.id === state.op} onClick={() => setState((s) => ({ ...s, op: o.id }))}>
                      {o.label}
                    </button>
                  ))}
                </div>
              )}
              {op.inputKind !== 'none' && (
                <div>
                  <label htmlFor="ws-input" className="field-label">
                    {op.inputLabel}
                  </label>
                  <textarea
                    id="ws-input"
                    className={`input ${op.inputKind === 'text' ? 'text-[0.95rem]' : 'input-mono'}`}
                    rows={3}
                    value={state.input}
                    placeholder={op.inputPlaceholder}
                    spellCheck={false}
                    onChange={(e) => setState((s) => ({ ...s, input: e.target.value }))}
                  />
                </div>
              )}
              {visible.length > 0 && (
                <div className="grid gap-4 sm:grid-cols-2">
                  {visible.map((f) => (
                    <Field key={f.name} f={f} value={state.params[f.name] ?? ''} invalid={out.error?.field === f.name} onChange={(v) => setParam(f.name, v)} />
                  ))}
                </div>
              )}
              <div className="flex flex-wrap gap-2 border-t border-line pt-4">
                <button type="button" className="btn btn-sm" onClick={() => setState((s) => ({ ...s, params: { ...s.params, ...def.generate(s) } }))}>
                  <Dices aria-hidden="true" /> Gjenero çelës të vlefshëm
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-ghost"
                  onClick={() => {
                    setState(structuredClone(def.defaults));
                    clearExercise();
                  }}
                >
                  <RotateCcw aria-hidden="true" /> Rivendos
                </button>
              </div>
            </section>

            {/* ------------------------------------------------ result */}
            <section className="space-y-4" aria-live="polite" aria-label="Rezultati">
              {out.error ? (
                <Alert kind="error" title="Hyrja nuk plotëson kushtet">
                  <p>{out.error.message}</p>
                  {out.error.evidence && <p className="mt-1.5 font-mono text-[0.8rem] text-fg">{out.error.evidence}</p>}
                </Alert>
              ) : r ? (
                <>
                  <div className="card p-5">
                    <div className="mb-2 flex items-center gap-2">
                      <span className="eyebrow">{r.outputLabel}</span>
                      <div className="ml-auto flex gap-1">
                        <CopyButton text={r.output} />
                        {r.reverse && (
                          <button type="button" className="btn btn-sm btn-ghost" onClick={() => r.reverse && setState(r.reverse)} title="Përdor rezultatin si hyrje për veprimin e kundërt">
                            <ArrowLeftRight aria-hidden="true" /> Kthe
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="output-box min-h-[1.6em] text-lg">{r.output || <span className="text-faint">—</span>}</p>
                  </div>
                  {r.facts.length > 0 && (
                    <div className="card p-5">
                      <dl className="kv">
                        {r.facts.map((f) => (
                          <div key={f.label} className="contents">
                            <dt>{f.label}</dt>
                            <dd>{f.value}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  )}
                  {r.notes.map((n, i) => (
                    <Alert key={i} kind={/ripërdor|kujdes|nuk është|paralajm/i.test(n) ? 'warn' : 'info'}>
                      {n}
                    </Alert>
                  ))}
                </>
              ) : null}
            </section>
          </div>

          {r && r.viz.kind !== 'none' && (
            <section className="card p-5" aria-label="Vizualizimi">
              <h3 className="mb-4 flex items-center gap-2 text-sm font-medium">
                <FlaskConical className="h-4 w-4 text-muted" aria-hidden="true" /> Vizualizimi
              </h3>
              <Viz viz={r.viz} />
            </section>
          )}

          {r && (
            <Disclosure title="Hapat matematikorë" meta={`${r.steps.length} hapa`} defaultOpen>
              <TraceView steps={r.steps} />
            </Disclosure>
          )}
        </div>
      )}

      {tab === 'ushtrime' && (
        <div className="space-y-3">
          <p className="max-w-3xl text-sm text-muted">
            Ushtrime nga fletoret e fotografuara (P), provimet (E) dhe biseda e praktikës (B), sipas bazës së njohurive. Rezultati i pritur verifikohet nga testet automatike të projektit.
          </p>
          <div className="grid gap-3 md:grid-cols-2">
            {def.exercises.map((e) => {
              const res = compute(id, e.state);
              const ok = res.result?.output === e.expected;
              return (
                <article key={e.id} className="card flex flex-col p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <SourceChip code={e.source} />
                    <h3 className="text-sm font-semibold">{e.title}</h3>
                  </div>
                  <p className="mt-2 text-sm text-muted">{e.description}</p>
                  <dl className="kv mt-3">
                    <dt>Pritet</dt>
                    <dd className="text-data">{e.expected}</dd>
                  </dl>
                  {e.note && <p className="mt-2 text-xs text-faint">{e.note}</p>}
                  <div className="mt-auto flex items-center gap-2 pt-4">
                    <button type="button" className="btn btn-sm" onClick={() => loadExercise(e.id)}>
                      Hap në laborator
                    </button>
                    <span className={`chip ml-auto ${ok ? 'chip-ok' : 'chip-bad'}`}>{ok ? 'I verifikuar' : 'Mospërputhje'}</span>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'analiza' && (
        <div className="space-y-5">
          <Cryptanalysis id={id} />
        </div>
      )}
    </div>
  );
}

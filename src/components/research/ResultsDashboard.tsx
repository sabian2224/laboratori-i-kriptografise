/** Results dashboard: measured results first, theoretical properties separately. */
import { CircleCheck, CircleX } from 'lucide-react';
import { useState } from 'react';
import { ALGORITHMS } from '@/lib/cryptography/registry';
import { duration, num, pct, rate } from '@/lib/research/format';
import type { StudyConfig, StudyResults } from '@/lib/research/types';
import { logLogSlope } from '@/lib/statistics/descriptive';
import { BarChart, GrowthChart, HBarChart, IntervalChart } from '../ui/charts';

function Section({ title, kind, children, lead }: { title: string; kind: 'eksperimentale' | 'teorike'; lead?: string; children: React.ReactNode }) {
  return (
    <section className="card avoid-break p-5">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-base font-semibold">{title}</h3>
        <span className={`chip ${kind === 'eksperimentale' ? 'chip-data' : 'chip-accent'}`}>{kind === 'eksperimentale' ? 'E matur' : 'Teorike, jo e matur'}</span>
      </div>
      {lead && <p className="mt-1 max-w-3xl text-sm text-muted">{lead}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function EnvironmentStrip({ results, config }: { results: StudyResults; config: StudyConfig }) {
  const e = results.environment;
  return (
    <div className="flex flex-wrap gap-1.5 text-xs">
      <span className="chip">{e.runtime === 'browser' ? 'Shfletues' : 'Node.js'}</span>
      {e.platform && <span className="chip">{e.platform}</span>}
      {e.hardwareConcurrency && <span className="chip">{e.hardwareConcurrency} bërthama logjike</span>}
      <span className="chip chip-mono">ora ≈ {num(e.timerResolutionUs, 3)} µs</span>
      {config.metrics.includes('koha') && <span className="chip chip-mono">{config.repetitions} përsëritje</span>}
      <span className="chip chip-mono">fara {config.message.seed}</span>
      <span className="chip chip-mono">{duration(results.durationMs * 1000)}</span>
      <span className="chip chip-mono">v{e.appVersion}</span>
    </div>
  );
}

export function ResultsDashboard({ config, results, print = false }: { config: StudyConfig; results: StudyResults; print?: boolean }) {
  const ok = results.algorithms.filter((a) => !a.error);
  const failed = results.algorithms.filter((a) => a.error);
  const lengths = ok[0]?.lengths.map((l) => l.letters) ?? [];
  const Lmax = lengths[lengths.length - 1];
  const timed = config.metrics.includes('koha') && ok.some((a) => a.lengths[0]?.encrypt);
  const freqAlgos = ok.filter((a) => a.frequency);
  const [freqSel, setFreqSel] = useState(freqAlgos[0]?.algorithm);
  const fa = freqAlgos.find((a) => a.algorithm === freqSel) ?? freqAlgos[0];

  return (
    <div className="space-y-5">
      {failed.map((f) => (
        <div key={f.algorithm} className="alert alert-error">
          <CircleX aria-hidden="true" />
          <div>
            <p className="font-medium">{ALGORITHMS[f.algorithm].name} nuk u ekzekutua</p>
            <p className="text-muted">{f.error}</p>
          </div>
        </div>
      ))}

      <Section title="Korrektësia e kthimit" kind="eksperimentale" lead="Deshifrimi krahasohet me hyrjen e përgatitur (pas normalizimit dhe mbushjes). Për Rabin kontrollohet që mesazhi të jetë ndër rrënjët.">
        <div className="overflow-x-auto rounded-lg border border-line">
          <table className="table">
            <thead>
              <tr>
                <th>Algoritmi</th>
                {lengths.map((L) => (
                  <th key={L} className="num">
                    {L} shkr.
                  </th>
                ))}
                <th>Shënim</th>
              </tr>
            </thead>
            <tbody>
              {ok.map((a) => (
                <tr key={a.algorithm}>
                  <td>{ALGORITHMS[a.algorithm].name}</td>
                  {a.lengths.map((l) => (
                    <td key={l.letters} className="num">
                      {l.correct ? (
                        <span className="inline-flex items-center gap-1 text-ok">
                          <CircleCheck className="h-3.5 w-3.5" aria-hidden="true" /> po
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-bad">
                          <CircleX className="h-3.5 w-3.5" aria-hidden="true" /> jo
                        </span>
                      )}
                    </td>
                  ))}
                  <td className="text-xs text-muted">
                    {a.lengths[a.lengths.length - 1]?.uniqueRecovery !== undefined
                      ? `Kandidat unik në ${pct(a.lengths[a.lengths.length - 1].uniqueRecovery ?? 0)} e blloqeve`
                      : a.lengths.some((l) => l.paddingAdded)
                        ? `Mbushje: ${a.lengths.map((l) => l.paddingAdded).join(' / ')}`
                        : ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      {timed && (
        <Section
          title="Koha e veprimeve"
          kind="eksperimentale"
          lead={`Koha mediane për shkronjë hyrëse në ${Lmax} shkronja. Shifrimi dhe deshifrimi janë matur veç; normalizimi, gjurmët dhe vizatimi nuk përfshihen.`}
        >
          <IntervalChart
            title={`Koha për shkronjë në ${Lmax} shkronja`}
            seriesLabels={['Shifrimi', 'Deshifrimi']}
            rows={ok.map((a) => {
              const l = a.lengths[a.lengths.length - 1];
              const per = (t: typeof l.encrypt) => (t ? { median: t.median / l.letters, q1: t.q1 / l.letters, q3: t.q3 / l.letters, min: t.min / l.letters, max: t.max / l.letters } : null);
              return { label: ALGORITHMS[a.algorithm].name, values: [per(l.encrypt), per(l.decrypt)] };
            })}
            format={duration}
            axisLabel="Koha për shkronjë"
          />
          <div className="mt-5 overflow-x-auto rounded-lg border border-line">
            <table className="table table-mono">
              <thead>
                <tr>
                  <th className="font-sans">Algoritmi</th>
                  <th className="num">Shkronja</th>
                  <th className="num">Shifrimi: mediana</th>
                  <th className="num">IQR</th>
                  <th className="num">Deshifrimi: mediana</th>
                  <th className="num">IQR</th>
                  <th className="num">Rendimenti (shifrim)</th>
                  <th className="num">Paketa</th>
                </tr>
              </thead>
              <tbody>
                {ok.flatMap((a) =>
                  a.lengths.map((l, i) => (
                    <tr key={`${a.algorithm}-${l.letters}`}>
                      <td className="font-sans">{i === 0 ? ALGORITHMS[a.algorithm].name : ''}</td>
                      <td className="num">{l.letters}</td>
                      <td className="num">{l.encrypt ? duration(l.encrypt.median) : '—'}</td>
                      <td className="num text-muted">{l.encrypt ? `${duration(l.encrypt.q1)}–${duration(l.encrypt.q3)}` : '—'}</td>
                      <td className="num">{l.decrypt ? duration(l.decrypt.median) : '—'}</td>
                      <td className="num text-muted">{l.decrypt ? `${duration(l.decrypt.q1)}–${duration(l.decrypt.q3)}` : '—'}</td>
                      <td className="num">{l.encrypt ? rate(l.encrypt.throughput) : '—'}</td>
                      <td className="num text-muted">{l.encrypt ? `${l.encrypt.batch}×` : '—'}</td>
                    </tr>
                  )),
                )}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-faint">
            Mesatarja, devijimi standard, minimumi, maksimumi dhe çdo matje e veçantë gjenden në eksportin CSV. “Paketa” është numri i veprimeve në një matje.
          </p>
        </Section>
      )}

      {timed && lengths.length >= 2 && (
        <Section title="Rritja me gjatësinë" kind="eksperimentale" lead="Koha mediane e shifrimit (shkallë log–log). Vija me pika është përafrimi linear në log–log; pjerrësia afër 1 tregon rritje afërsisht lineare.">
          <div className={`grid gap-4 ${print ? 'grid-cols-3' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>
            {ok.map((a) => {
              const pts = a.lengths.filter((l) => l.encrypt).map((l) => ({ x: l.letters, y: l.encrypt!.median, q1: l.encrypt!.q1, q3: l.encrypt!.q3 }));
              const fit = logLogSlope(pts.map((p) => ({ x: p.x, y: p.y })));
              return (
                <div key={a.algorithm} className="card-inset p-3">
                  <div className="mb-1 flex items-baseline justify-between gap-2">
                    <span className="text-sm font-medium">{ALGORITHMS[a.algorithm].name}</span>
                    {fit && <span className="font-mono text-xs text-muted">b = {num(fit.slope, 2)}</span>}
                  </div>
                  <GrowthChart points={pts} format={duration} title={`Rritja e kohës për ${ALGORITHMS[a.algorithm].name}`} fit={fit} />
                </div>
              );
            })}
          </div>
          {lengths.length < 3 && <p className="mt-3 text-xs text-warn">Me vetëm dy gjatësi pjerrësia është tregues i kufizuar.</p>}
        </Section>
      )}

      {config.metrics.includes('gjatesia') && (
        <Section title="Gjatësitë dhe përfaqësimi" kind="eksperimentale" lead={`Për mesazhin më të gjatë (${Lmax} shkronja). Bajtët i referohen serializimit tekstual të daljes (UTF-8).`}>
          <div className="overflow-x-auto rounded-lg border border-line">
            <table className="table">
              <thead>
                <tr>
                  <th>Algoritmi</th>
                  <th className="num">Njësi pas përgatitjes</th>
                  <th className="num">Mbushje</th>
                  <th className="num">Dalja</th>
                  <th className="num">Bajtë</th>
                  <th className="num">Bajtë / shkronjë</th>
                  <th>Fillimi i daljes</th>
                </tr>
              </thead>
              <tbody>
                {ok.map((a) => {
                  const l = a.lengths[a.lengths.length - 1];
                  return (
                    <tr key={a.algorithm}>
                      <td>{ALGORITHMS[a.algorithm].name}</td>
                      <td className="num font-mono">
                        {l.units} {l.unitLabel}
                      </td>
                      <td className="num font-mono">{l.paddingAdded}</td>
                      <td className="num font-mono">
                        {l.cipherSymbols} {l.cipherSymbolLabel}
                      </td>
                      <td className="num font-mono">{l.cipherBytes}</td>
                      <td className="num font-mono">{num(l.cipherBytes / l.letters, 2)}</td>
                      <td className="max-w-[16rem] truncate font-mono text-xs text-muted">{l.cipherPreview}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Section>
      )}

      {freqAlgos.length > 0 && fa?.frequency && (
        <Section title="Frekuenca dhe entropia" kind="eksperimentale" lead={`Mbi mesazhin më të gjatë (${Lmax} shkronja). Entropia dhe IC përshkruajnë vetëm këtë kampion; nuk janë masë sigurie.`}>
          <div className="overflow-x-auto rounded-lg border border-line">
            <table className="table">
              <thead>
                <tr>
                  <th>Algoritmi</th>
                  <th className="num">IC hapur → shifruar</th>
                  <th className="num">Entropia (bit)</th>
                  <th>Profili i renditur</th>
                </tr>
              </thead>
              <tbody>
                {freqAlgos.map((a) => {
                  const f = a.frequency!;
                  return (
                    <tr key={a.algorithm}>
                      <td>{ALGORITHMS[a.algorithm].name}</td>
                      <td className="num font-mono">
                        {num(f.plainIc, 4)} → {num(f.cipherIc, 4)}
                      </td>
                      <td className="num font-mono">
                        {num(f.plainEntropy, 3)} → {num(f.cipherEntropy, 3)}
                        <span className="text-faint"> / {num(Math.log2(f.categories || 1), 2)}</span>
                      </td>
                      <td className="text-sm">
                        {f.kind === 'symbols32' ? (
                          <span className="text-muted">bitë 1: {pct(f.bitBalance ?? 0)}</span>
                        ) : f.profilePreserved ? (
                          <span className="chip chip-warn">ruhet</span>
                        ) : (
                          <span className="chip">ndryshon</span>
                        )}
                        {f.kind === 'values' && <span className="ml-2 text-xs text-muted">{f.distinctValues} vlera të ndryshme</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {freqAlgos.some((a) => a.frequency?.kind !== 'values') && (
            <div className="mt-5 space-y-3">
              {!print && (
                <label className="flex items-center gap-2 text-sm">
                  <span className="text-muted">Histogrami për</span>
                  <select className="input w-auto" value={fa.algorithm} onChange={(e) => setFreqSel(e.target.value as typeof fa.algorithm)}>
                    {freqAlgos
                      .filter((a) => a.frequency?.kind !== 'values')
                      .map((a) => (
                        <option key={a.algorithm} value={a.algorithm}>
                          {ALGORITHMS[a.algorithm].name}
                        </option>
                      ))}
                  </select>
                </label>
              )}
              {fa.frequency.kind !== 'values' && (
                <BarChart
                  title={`Frekuencat për ${ALGORITHMS[fa.algorithm].name}`}
                  labels={fa.frequency.labels}
                  series={[
                    { label: 'Teksti i hapur', values: fa.frequency.plainCounts.map((c) => c / Lmax), color: 'b' },
                    {
                      label: fa.frequency.kind === 'symbols32' ? 'Dalja (vlera 5-bitëshe)' : 'Teksti i shifruar',
                      values: (() => {
                        const tot = fa.frequency.cipherCounts.reduce((s, x) => s + x, 0) || 1;
                        return fa.frequency.cipherCounts.map((c) => c / tot);
                      })(),
                      color: 'a',
                    },
                  ]}
                  format={(v) => `${num(v * 100, 1)}%`}
                />
              )}
            </div>
          )}
        </Section>
      )}

      {config.metrics.includes('celesat') && ok.some((a) => a.keygen) && (
        <Section title="Gjenerimi i çelësave" kind="eksperimentale" lead="Koha mediane për të gjeneruar dhe validuar një çelës të ri, e matur veç nga veprimet me mesazh.">
          <HBarChart
            title="Koha e gjenerimit të çelësit"
            rows={ok.filter((a) => a.keygen).map((a) => ({ label: ALGORITHMS[a.algorithm].name, value: a.keygen!.median }))}
            format={duration}
            log
          />
        </Section>
      )}

      {config.metrics.includes('teorike') && (
        <Section title="Vetitë teorike" kind="teorike" lead="Nga baza e njohurive (f. 29). Këto nuk janë matur në këtë eksperiment.">
          <div className="overflow-x-auto rounded-lg border border-line">
            <table className="table">
              <thead>
                <tr>
                  <th>Algoritmi</th>
                  <th>Kompleksiteti</th>
                  <th>Hapësira e çelësave</th>
                  <th>Veti ose kufizim</th>
                </tr>
              </thead>
              <tbody>
                {results.algorithms.map((a) => {
                  const m = ALGORITHMS[a.algorithm];
                  return (
                    <tr key={a.algorithm}>
                      <td className="whitespace-nowrap">{m.name}</td>
                      <td className="text-muted">{m.complexity}</td>
                      <td className="text-muted">{m.keyspace}</td>
                      <td className="text-muted">{m.limitation}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Section>
      )}
    </div>
  );
}

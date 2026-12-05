/** The deterministic Albanian report, on screen and in print (PDF via the browser's print dialog). */
import { useMemo } from 'react';
import { buildReport, type Verdict } from '@/lib/research/conclusions';
import { dateTime } from '@/lib/research/format';
import type { StudyRecord } from '@/lib/research/types';
import { ResultsDashboard } from './ResultsDashboard';

const VERDICT: Record<Verdict, string> = {
  mbështetet: 'chip-ok',
  'nuk mbështetet': 'chip-bad',
  'e papërcaktuar': 'chip-warn',
  'nuk vlerësohet automatikisht': '',
};

function H({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <h2 className="flex items-baseline gap-3 text-lg font-semibold">
      <span className="font-mono text-xs text-faint">{String(n).padStart(2, '0')}</span>
      {children}
    </h2>
  );
}

export function ReportDocument({ record, print = false }: { record: StudyRecord; print?: boolean }) {
  const { config, results } = record;
  const report = useMemo(() => (results ? buildReport(config, results) : null), [config, results]);
  if (!results || !report) return <p className="text-sm text-muted">Studimi nuk ka ende rezultate.</p>;
  let n = 0;
  const sec = () => ++n;

  return (
    <article className="space-y-9">
      <header className="border-b border-line pb-6">
        <div className="flex items-center gap-3">
          <img src={print ? '/brand/logo-gradient-96.png' : '/brand/logo-white-96.png'} width={28} height={28} alt="" className={print ? '' : 'logo-dark'} />
          {!print && <img src="/brand/logo-gradient-96.png" width={28} height={28} alt="" className="logo-light" />}
          <span className="text-sm font-medium">Laboratori i Kriptografisë</span>
          <span className="ml-auto text-xs text-muted">Raport studimi · {dateTime(results.finishedAt)}</span>
        </div>
        <p className="eyebrow mt-8">Titulli</p>
        <h1 className="mt-1 text-2xl font-semibold">{report.title}</h1>
        {record.reference && <p className="mt-2 text-sm text-muted">Studim reference i ekzekutuar në Node.js me të njëjtin motor matjeje që përdor shfletuesi.</p>}
      </header>

      <section className="avoid-break space-y-2">
        <H n={sec()}>Qëllimi</H>
        <p className="text-[0.95rem]">{report.objective || <span className="text-muted">Nuk u dha.</span>}</p>
      </section>

      <section className="avoid-break space-y-2">
        <H n={sec()}>Pyetja kërkimore</H>
        <p className="text-[0.95rem]">{report.question || <span className="text-muted">Nuk u dha.</span>}</p>
      </section>

      <section className="avoid-break space-y-2">
        <H n={sec()}>Hipoteza</H>
        {report.hypothesis ? (
          <div className="card-inset space-y-2 p-4">
            <p className="text-[0.95rem]">{report.hypothesis.text}</p>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className={`chip ${VERDICT[report.hypothesis.verdict]}`}>{report.hypothesis.verdict}</span>
              <span className="text-muted">{report.hypothesis.reason}</span>
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted">Studimi nuk formuloi hipotezë; është përshkrues.</p>
        )}
      </section>

      <section className="space-y-2">
        <H n={sec()}>Metodologjia</H>
        <ul className="list-disc space-y-1.5 pl-5 text-sm">
          {report.methodology.map((m, i) => (
            <li key={i}>{m}</li>
          ))}
        </ul>
      </section>

      <section className="avoid-break space-y-2">
        <H n={sec()}>Algoritmet</H>
        <div className="overflow-x-auto rounded-lg border border-line">
          <table className="table">
            <thead>
              <tr>
                <th>Algoritmi</th>
                <th>Statusi në kurs</th>
                <th>Burimet</th>
                <th>Çelësi</th>
                <th>Përfaqësimi</th>
              </tr>
            </thead>
            <tbody>
              {report.algorithms.map((a) => (
                <tr key={a.id}>
                  <td className="whitespace-nowrap">{a.name}</td>
                  <td className="text-muted">{a.coverage}</td>
                  <td className="font-mono text-xs text-muted">{a.sources}</td>
                  <td className="font-mono text-xs">{a.key}</td>
                  <td className="text-xs text-muted">{a.representation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="avoid-break space-y-2">
        <H n={sec()}>Parametrat</H>
        <dl className="kv card-inset p-4">
          {report.parameters.map((p) => (
            <div key={p.label} className="contents">
              <dt>{p.label}</dt>
              <dd className="break-words">{p.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="space-y-3">
        <H n={sec()}>Rezultatet</H>
        {report.results.length > 0 && (
          <ul className="list-disc space-y-1.5 pl-5 text-sm">
            {report.results.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        )}
        <ResultsDashboard config={config} results={results} print={print} />
      </section>

      <section className="space-y-2">
        <H n={sec()}>Analiza krahasuese</H>
        <ul className="space-y-2 text-sm">
          {report.comparative.map((c, i) => (
            <li key={i} className="flex gap-3">
              <span className={`chip mt-0.5 shrink-0 ${c.basis === 'eksperimentale' ? 'chip-data' : c.basis === 'teorike' ? 'chip-accent' : ''}`}>{c.basis}</span>
              <span>{c.text}</span>
            </li>
          ))}
          {!report.comparative.length && <li className="text-muted">Metrikat e zgjedhura nuk lejojnë krahasim.</li>}
        </ul>
      </section>

      <section className="avoid-break space-y-2">
        <H n={sec()}>Kufizimet</H>
        <ul className="list-disc space-y-1.5 pl-5 text-sm">
          {report.limitations.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ul>
      </section>

      <section className="avoid-break space-y-2">
        <H n={sec()}>Konkluzionet</H>
        <ul className="list-disc space-y-1.5 pl-5 text-sm">
          {report.conclusions.map((c, i) => (
            <li key={i}>{c}</li>
          ))}
        </ul>
      </section>

      <footer className="border-t border-line pt-4 text-xs text-faint">
        Raport i gjeneruar automatikisht nga rregulla deterministe mbi matjet. Konfigurimi, çelësat dhe të gjitha matjet ndodhen në eksportin JSON; studimi mund të përsëritet nga “Studimet e mia”.
      </footer>
    </article>
  );
}

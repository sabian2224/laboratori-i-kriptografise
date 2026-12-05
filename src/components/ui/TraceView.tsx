/** Generic renderer for mathematical traces (TraceStep[]). */
import { useState } from 'react';
import type { Cell, TraceStep } from '@/lib/mathematics/trace';
import { SourceChip } from './primitives';

const ROW_LIMIT = 40;

const cellText = (c: Cell) => (typeof c === 'bigint' ? c.toString() : String(c));

const TONE: Record<string, string> = {
  check: 'border-l-ok',
  warn: 'border-l-warn',
  error: 'border-l-bad',
  neutral: 'border-l-line',
};

function StepTable({ head, rows, caption }: { head: string[]; rows: Cell[][]; caption?: string }) {
  const [all, setAll] = useState(false);
  const shown = all ? rows : rows.slice(0, ROW_LIMIT);
  const numericCol = head.map((_, j) => rows.length > 0 && rows.every((r) => typeof r[j] === 'number' || typeof r[j] === 'bigint'));
  return (
    <div className="mt-2">
      <div className="overflow-x-auto rounded-lg border border-line">
        <table className="table table-mono">
          <thead>
            <tr>
              {head.map((h, i) => (
                <th key={i} className={numericCol[i] ? 'num' : ''}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((r, i) => (
              <tr key={i}>
                {r.map((c, j) => (
                  <td key={j} className={typeof c === 'number' || typeof c === 'bigint' ? 'num' : ''}>
                    {cellText(c)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > ROW_LIMIT && (
        <button type="button" className="btn btn-sm btn-ghost mt-1.5" onClick={() => setAll((v) => !v)}>
          {all ? 'Shfaq më pak' : `Shfaq të gjitha ${rows.length} rreshtat`}
        </button>
      )}
      {caption && <p className="mt-1.5 text-xs text-muted">{caption}</p>}
    </div>
  );
}

export function TraceView({ steps }: { steps: TraceStep[] }) {
  if (!steps.length) return <p className="text-sm text-muted">Nuk ka hapa për këtë hyrje.</p>;
  return (
    <ol className="space-y-4">
      {steps.map((s, i) => (
        <li key={i} className={`border-l-2 pl-4 ${TONE[s.tone ?? 'neutral']}`}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs text-faint">{String(i + 1).padStart(2, '0')}</span>
            <h4 className="text-sm font-medium">{s.title}</h4>
            {s.source && <SourceChip code={s.source} />}
          </div>
          {s.detail && <p className="mt-1 text-[0.8125rem] leading-relaxed text-muted">{s.detail}</p>}
          {s.lines && s.lines.length > 0 && (
            <pre className="calc mt-2 overflow-x-auto rounded-lg border border-line-soft bg-canvas px-3 py-2">{s.lines.join('\n')}</pre>
          )}
          {s.table && <StepTable {...s.table} />}
        </li>
      ))}
    </ol>
  );
}

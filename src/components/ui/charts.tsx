/**
 * Lightweight SVG charts (no chart library). Palette: --chart-a (cyan) and --chart-b (violet),
 * validated for both themes; every chart has a legend for ≥ 2 series, hover tooltips and a table view.
 */
import { useId, useState } from 'react';

export interface Series {
  label: string;
  values: number[];
  color: 'a' | 'b' | 'muted';
}

const COLOR = { a: 'var(--chart-a)', b: 'var(--chart-b)', muted: 'var(--faint)' };

export function Legend({ items }: { items: { label: string; color: Series['color']; shape?: 'bar' | 'dot' | 'line' }[] }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
      {items.map((s) => (
        <span key={s.label} className="inline-flex items-center gap-1.5">
          <span
            className={s.shape === 'line' ? 'h-0.5 w-3.5' : s.shape === 'dot' ? 'h-2 w-2 rounded-full' : 'h-2.5 w-2.5 rounded-[3px]'}
            style={{ background: COLOR[s.color] }}
          />
          {s.label}
        </span>
      ))}
    </div>
  );
}

function niceMax(v: number): number {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const m = v / p;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
}

/** Grouped vertical bars over categorical labels (e.g. letter frequencies). */
export function BarChart({
  labels,
  series,
  height = 180,
  format = (v: number) => String(v),
  title,
  yLabel,
}: {
  labels: string[];
  series: Series[];
  height?: number;
  format?: (v: number) => string;
  title: string;
  yLabel?: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const W = Math.max(480, labels.length * (series.length > 1 ? 30 : 24) + 48);
  const H = height;
  const pad = { l: 36, r: 8, t: 10, b: 22 };
  const max = niceMax(Math.max(0, ...series.flatMap((s) => s.values)));
  const band = (W - pad.l - pad.r) / labels.length;
  const gap = 2;
  const bw = Math.max(2, (band - 4) / series.length - gap);
  const y = (v: number) => pad.t + (H - pad.t - pad.b) * (1 - v / max);
  const ticks = [0, max / 2, max];
  const id = useId();

  return (
    <figure className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {series.length > 1 ? <Legend items={series.map((s) => ({ label: s.label, color: s.color }))} /> : <span className="text-xs text-muted">{series[0]?.label}</span>}
        <button type="button" className="btn btn-sm btn-ghost" onClick={() => setTable((t) => !t)} aria-controls={id}>
          {table ? 'Shfaq grafikun' : 'Shfaq tabelën'}
        </button>
      </div>
      {table ? (
        <div id={id} className="max-h-72 overflow-auto rounded-lg border border-line">
          <table className="table table-mono">
            <caption className="sr-only">{title}</caption>
            <thead>
              <tr>
                <th>Simboli</th>
                {series.map((s) => (
                  <th key={s.label} className="num">
                    {s.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {labels.map((l, i) => (
                <tr key={l}>
                  <td>{l}</td>
                  {series.map((s) => (
                    <td key={s.label} className="num">
                      {format(s.values[i] ?? 0)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div id={id} className="relative overflow-x-auto">
          <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ minWidth: Math.min(W, 560), maxWidth: W }} role="img" aria-label={title}>
            {ticks.map((t) => (
              <g key={t}>
                <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="var(--chart-grid)" strokeWidth={1} />
                <text x={pad.l - 6} y={y(t)} dy="0.32em" textAnchor="end" fontSize={10} fill="var(--faint)" fontFamily="var(--font-mono)">
                  {format(t)}
                </text>
              </g>
            ))}
            {yLabel && (
              <text x={4} y={pad.t - 2} fontSize={10} fill="var(--faint)">
                {yLabel}
              </text>
            )}
            {labels.map((l, i) => {
              const x0 = pad.l + i * band + 2;
              return (
                <g key={l}>
                  {hover === i && <rect x={pad.l + i * band} y={pad.t} width={band} height={H - pad.t - pad.b} fill="var(--surface)" />}
                  {series.map((s, si) => {
                    const v = s.values[i] ?? 0;
                    const top = y(v);
                    const h = Math.max(0, H - pad.b - top);
                    const r = Math.min(3, bw / 2, h);
                    const x = x0 + si * (bw + gap);
                    return h > 0 ? (
                      <path
                        key={s.label}
                        d={`M${x},${H - pad.b} V${top + r} Q${x},${top} ${x + r},${top} H${x + bw - r} Q${x + bw},${top} ${x + bw},${top + r} V${H - pad.b} Z`}
                        fill={COLOR[s.color]}
                      />
                    ) : null;
                  })}
                  <text x={pad.l + i * band + band / 2} y={H - 6} textAnchor="middle" fontSize={10} fill="var(--muted)" fontFamily="var(--font-mono)">
                    {l}
                  </text>
                  <rect
                    x={pad.l + i * band}
                    y={0}
                    width={band}
                    height={H}
                    fill="transparent"
                    onMouseEnter={() => setHover(i)}
                    onMouseLeave={() => setHover(null)}
                  />
                </g>
              );
            })}
            <line x1={pad.l} x2={W - pad.r} y1={H - pad.b} y2={H - pad.b} stroke="var(--line)" />
          </svg>
          {hover !== null && (
            <div className="pointer-events-none absolute right-2 top-0 rounded-md border border-line bg-raised px-2.5 py-1.5 text-xs shadow-lg">
              <div className="font-mono font-medium">{labels[hover]}</div>
              {series.map((s) => (
                <div key={s.label} className="flex items-center gap-1.5 text-muted">
                  <span className="h-2 w-2 rounded-sm" style={{ background: COLOR[s.color] }} />
                  {s.label}: <span className="font-mono text-fg">{format(s.values[hover] ?? 0)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </figure>
  );
}

/** Horizontal rows with a median dot and an IQR bar per series (dot-and-interval plot). */
export interface IntervalRow {
  label: string;
  values: ({ median: number; q1: number; q3: number; min: number; max: number } | null)[];
}

export function IntervalChart({
  rows,
  seriesLabels,
  format,
  title,
  log = true,
  axisLabel,
}: {
  rows: IntervalRow[];
  seriesLabels: string[];
  format: (v: number) => string;
  title: string;
  log?: boolean;
  axisLabel: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const colors: Series['color'][] = ['a', 'b'];
  const all = rows.flatMap((r) => r.values.filter(Boolean).flatMap((v) => [v!.q1, v!.q3, v!.median])).filter((v) => v > 0);
  const lo = all.length ? Math.min(...all) : 1;
  const hi = all.length ? Math.max(...all) : 10;
  const W = 920;
  const labelW = 230;
  const rowH = 30;
  const H = rows.length * rowH + 30;
  const lmin = log ? Math.floor(Math.log10(lo)) : 0;
  const lmax = log ? Math.max(lmin + 1, Math.ceil(Math.log10(hi))) : 0;
  const linMax = niceMax(hi);
  const x = (v: number) => {
    const t = log ? (Math.log10(Math.max(v, 10 ** lmin)) - lmin) / Math.max(1, lmax - lmin) : v / linMax;
    return labelW + t * (W - labelW - 16);
  };
  const ticks = log ? Array.from({ length: lmax - lmin + 1 }, (_, i) => 10 ** (lmin + i)) : [0, linMax / 2, linMax];

  return (
    <figure className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Legend items={seriesLabels.map((l, i) => ({ label: l, color: colors[i], shape: 'dot' as const }))} />
        <button type="button" className="btn btn-sm btn-ghost" onClick={() => setTable((t) => !t)}>
          {table ? 'Shfaq grafikun' : 'Shfaq tabelën'}
        </button>
      </div>
      {table ? (
        <div className="overflow-x-auto rounded-lg border border-line">
          <table className="table table-mono">
            <caption className="sr-only">{title}</caption>
            <thead>
              <tr>
                <th>Algoritmi</th>
                {seriesLabels.map((s) => (
                  <th key={s} className="num">
                    {s}: mediana (Q1–Q3)
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.label}>
                  <td className="font-sans">{r.label}</td>
                  {r.values.map((v, i) => (
                    <td key={i} className="num">
                      {v ? `${format(v.median)} (${format(v.q1)}–${format(v.q3)})` : '—'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="relative overflow-x-auto">
          <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ minWidth: 560, maxWidth: W }} role="img" aria-label={title}>
            {ticks.map((t) => (
              <g key={t}>
                <line x1={x(t)} x2={x(t)} y1={4} y2={H - 22} stroke="var(--chart-grid)" />
                <text x={x(t)} y={H - 8} textAnchor="middle" fontSize={10} fill="var(--faint)" fontFamily="var(--font-mono)">
                  {format(t)}
                </text>
              </g>
            ))}
            {rows.map((r, i) => {
              const cy = 4 + i * rowH + rowH / 2;
              return (
                <g key={r.label} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
                  <rect x={0} y={4 + i * rowH} width={W} height={rowH} fill={hover === i ? 'var(--surface)' : 'transparent'} />
                  <text x={0} y={cy} dy="0.32em" fontSize={12.5} fill="var(--fg)">
                    {r.label.length > 34 ? `${r.label.slice(0, 33)}…` : r.label}
                  </text>
                  {r.values.map((v, si) => {
                    if (!v) return null;
                    const yy = cy + (r.values.length > 1 ? (si - 0.5) * 9 : 0);
                    return (
                      <g key={si}>
                        <line x1={x(v.q1)} x2={x(v.q3)} y1={yy} y2={yy} stroke={COLOR[colors[si]]} strokeWidth={3} strokeLinecap="round" opacity={0.55} />
                        <circle cx={x(v.median)} cy={yy} r={4.5} fill={COLOR[colors[si]]} stroke="var(--bg2)" strokeWidth={2} />
                      </g>
                    );
                  })}
                </g>
              );
            })}
          </svg>
          {hover !== null && (
            <div className="pointer-events-none absolute right-2 top-1 rounded-md border border-line bg-raised px-2.5 py-1.5 text-xs shadow-lg">
              <div className="font-medium">{rows[hover].label}</div>
              {rows[hover].values.map((v, i) =>
                v ? (
                  <div key={i} className="flex items-center gap-1.5 text-muted">
                    <span className="h-2 w-2 rounded-full" style={{ background: COLOR[colors[i]] }} />
                    {seriesLabels[i]}: <span className="font-mono text-fg">{format(v.median)}</span>
                    <span className="font-mono">({format(v.q1)}–{format(v.q3)})</span>
                  </div>
                ) : null,
              )}
            </div>
          )}
          <p className="mt-1 text-xs text-faint">{axisLabel}{log ? ' · shkallë logaritmike' : ''}. Pika = mediana, vija = intervali ndërkuartilor.</p>
        </div>
      )}
    </figure>
  );
}

/** Small log–log line chart (one series) for growth with message length. */
export function GrowthChart({
  points,
  format,
  title,
  fit,
}: {
  points: { x: number; y: number; q1?: number; q3?: number }[];
  format: (v: number) => string;
  title: string;
  fit?: { slope: number; intercept: number } | null;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 260;
  const H = 150;
  const pad = { l: 46, r: 10, t: 10, b: 22 };
  if (!points.length) return null;
  const xs = points.map((p) => Math.log10(p.x));
  const ysAll = points.flatMap((p) => [p.y, p.q1 ?? p.y, p.q3 ?? p.y]).filter((v) => v > 0).map(Math.log10);
  const x0 = Math.min(...xs) - 0.1;
  const x1 = Math.max(...xs) + 0.1;
  const y0 = Math.floor(Math.min(...ysAll));
  const y1 = Math.max(Math.ceil(Math.max(...ysAll)), y0 + 1);
  const sx = (lx: number) => pad.l + ((lx - x0) / (x1 - x0)) * (W - pad.l - pad.r);
  const sy = (ly: number) => pad.t + (1 - (ly - y0) / (y1 - y0)) * (H - pad.t - pad.b);
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${sx(Math.log10(p.x))},${sy(Math.log10(p.y))}`).join(' ');
  const yTicks = Array.from({ length: y1 - y0 + 1 }, (_, i) => y0 + i);
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={title}>
        {yTicks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={sy(t)} y2={sy(t)} stroke="var(--chart-grid)" />
            <text x={pad.l - 5} y={sy(t)} dy="0.32em" textAnchor="end" fontSize={9} fill="var(--faint)" fontFamily="var(--font-mono)">
              {format(10 ** t)}
            </text>
          </g>
        ))}
        {points.map((p) => (
          <text key={p.x} x={sx(Math.log10(p.x))} y={H - 6} textAnchor="middle" fontSize={9} fill="var(--faint)" fontFamily="var(--font-mono)">
            {p.x}
          </text>
        ))}
        {fit && (
          <line
            x1={sx(x0 + 0.1)}
            x2={sx(x1 - 0.1)}
            y1={sy(fit.intercept + fit.slope * (x0 + 0.1))}
            y2={sy(fit.intercept + fit.slope * (x1 - 0.1))}
            stroke="var(--faint)"
            strokeDasharray="3 3"
          />
        )}
        {points.map((p, i) =>
          p.q1 !== undefined && p.q3 !== undefined ? (
            <line key={`r${i}`} x1={sx(xs[i])} x2={sx(xs[i])} y1={sy(Math.log10(p.q1))} y2={sy(Math.log10(p.q3))} stroke="var(--chart-a)" strokeWidth={3} opacity={0.45} strokeLinecap="round" />
          ) : null,
        )}
        <path d={path} fill="none" stroke="var(--chart-a)" strokeWidth={2} />
        {points.map((p, i) => (
          <g key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
            <circle cx={sx(xs[i])} cy={sy(Math.log10(p.y))} r={4} fill="var(--chart-a)" stroke="var(--bg2)" strokeWidth={2} />
            <circle cx={sx(xs[i])} cy={sy(Math.log10(p.y))} r={12} fill="transparent" />
          </g>
        ))}
      </svg>
      {hover !== null && (
        <div className="pointer-events-none absolute left-12 top-0 rounded-md border border-line bg-raised px-2 py-1 text-xs shadow-lg">
          <span className="font-mono">{points[hover].x}</span> shkronja: <span className="font-mono">{format(points[hover].y)}</span>
        </div>
      )}
    </div>
  );
}

/** Single-series horizontal bars (e.g. key generation time). */
export function HBarChart({ rows, format, title, log = false }: { rows: { label: string; value: number }[]; format: (v: number) => string; title: string; log?: boolean }) {
  const [table, setTable] = useState(false);
  const W = 860;
  const labelW = 250;
  const rowH = 26;
  const H = rows.length * rowH + 6;
  const vals = rows.map((r) => r.value).filter((v) => v > 0);
  const lmin = log ? Math.floor(Math.log10(Math.min(...vals))) : 0;
  const lmax = log ? Math.ceil(Math.log10(Math.max(...vals))) : 0;
  const max = niceMax(Math.max(...vals, 0));
  const w = (v: number) => {
    const t = log ? (Math.log10(v) - lmin + 0.15) / (lmax - lmin + 0.15 || 1) : v / max;
    return Math.max(2, t * (W - labelW - 110));
  };
  return (
    <figure className="space-y-2">
      <div className="flex justify-end">
        <button type="button" className="btn btn-sm btn-ghost" onClick={() => setTable((t) => !t)}>
          {table ? 'Shfaq grafikun' : 'Shfaq tabelën'}
        </button>
      </div>
      {table ? (
        <table className="table table-mono">
          <caption className="sr-only">{title}</caption>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label}>
                <td className="font-sans">{r.label}</td>
                <td className="num">{format(r.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ maxWidth: W }} role="img" aria-label={title}>
          {rows.map((r, i) => {
            const y = 3 + i * rowH;
            const bw = w(r.value);
            return (
              <g key={r.label}>
                <title>{`${r.label}: ${format(r.value)}`}</title>
                <text x={0} y={y + rowH / 2} dy="0.32em" fontSize={12} fill="var(--fg)">
                  {r.label}
                </text>
                <rect x={labelW} y={y + 6} width={bw} height={rowH - 12} rx={3} fill="var(--chart-a)" />
                <text x={labelW + bw + 6} y={y + rowH / 2} dy="0.32em" fontSize={11} fill="var(--muted)" fontFamily="var(--font-mono)">
                  {format(r.value)}
                </text>
              </g>
            );
          })}
        </svg>
      )}
      {log && !table && <p className="text-xs text-faint">Shkallë logaritmike: gjatësia e shiritit ndjek rendin e madhësisë.</p>}
    </figure>
  );
}

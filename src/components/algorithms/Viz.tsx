/** Algorithm-specific visualisations of a computed result (RunResult.viz). */
import { useEffect, useState } from 'react';
import { LATIN } from '@/lib/cryptography/alphabet';
import type { Viz as VizT } from '@/lib/workspaces/types';
import type { Matrix2 } from '@/lib/mathematics/matrix';

const mod = (a: number, m: number) => ((a % m) + m) % m;

function Mapping({ to, used, caption }: { to: (x: number) => number; used: Set<string>; caption: string }) {
  return (
    <div>
      <div className="overflow-x-auto">
        <div className="inline-grid gap-y-1 font-mono text-[0.8rem]" style={{ gridTemplateColumns: `repeat(26, minmax(1.55rem, 1fr))` }}>
          {[...LATIN].map((c) => (
            <span key={`t${c}`} className={`grid h-7 place-items-center rounded-t-md ${used.has(c) ? 'bg-surface text-fg' : 'text-faint'}`}>
              {c}
            </span>
          ))}
          {[...LATIN].map((c) => (
            <span key={`a${c}`} className={`grid h-3 place-items-center text-[0.6rem] ${used.has(c) ? 'text-muted' : 'text-line'}`}>
              ↓
            </span>
          ))}
          {[...LATIN].map((c, i) => (
            <span key={`b${c}`} className={`grid h-7 place-items-center rounded-b-md ${used.has(c) ? 'bg-data-soft font-medium text-data' : 'text-faint'}`}>
              {LATIN[to(i)]}
            </span>
          ))}
        </div>
      </div>
      <p className="mt-2 text-xs text-muted">{caption}</p>
    </div>
  );
}

function Mat({ m, label }: { m: Matrix2; label?: string }) {
  return (
    <div className="inline-flex items-center gap-2">
      {label && <span className="font-mono text-sm text-muted">{label} =</span>}
      <div className="relative grid grid-cols-2 gap-x-3 gap-y-0.5 px-2.5 py-1 font-mono text-sm before:absolute before:inset-y-0 before:left-0 before:w-1.5 before:rounded-l before:border before:border-r-0 before:border-muted after:absolute after:inset-y-0 after:right-0 after:w-1.5 after:rounded-r after:border after:border-l-0 after:border-muted">
        {m.flat().map((v, i) => (
          <span key={i} className="text-right">
            {v}
          </span>
        ))}
      </div>
    </div>
  );
}

function Col({ v, tone = 'fg' }: { v: [number, number] | number[]; tone?: 'fg' | 'data' | 'muted' }) {
  const cls = tone === 'data' ? 'text-data' : tone === 'muted' ? 'text-muted' : '';
  return (
    <div className={`relative grid gap-y-0.5 px-2 py-1 font-mono text-sm ${cls} before:absolute before:inset-y-0 before:left-0 before:w-1 before:rounded-l before:border before:border-r-0 before:border-muted after:absolute after:inset-y-0 after:right-0 after:w-1 after:rounded-r after:border after:border-l-0 after:border-muted`}>
      {v.map((x, i) => (
        <span key={i} className="text-right">
          {x}
        </span>
      ))}
    </div>
  );
}

function Stepper({ count, index, onChange, render }: { count: number; index: number; onChange: (i: number) => void; render: (i: number) => string }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {Array.from({ length: Math.min(count, 60) }, (_, i) => (
        <button
          key={i}
          type="button"
          onClick={() => onChange(i)}
          className={`chip chip-mono h-7 cursor-pointer px-2 text-xs ${i === index ? 'chip-accent' : 'hover:text-fg'}`}
          aria-pressed={i === index}
        >
          {render(i)}
        </button>
      ))}
      {count > 60 && <span className="chip">+{count - 60}</span>}
    </div>
  );
}

export function Viz({ viz }: { viz: VizT }) {
  const [sel, setSel] = useState(0);
  const key = JSON.stringify(viz, (_k, v) => (typeof v === 'bigint' ? v.toString() : v)).length;
  useEffect(() => setSel(0), [viz.kind, key]);

  switch (viz.kind) {
    case 'caesar': {
      const used = new Set(viz.rows.map((r) => r.input));
      const shift = viz.direction === 'encrypt' ? viz.k : -viz.k;
      return <Mapping to={(x) => mod(x + shift, 26)} used={used} caption={`${viz.direction === 'encrypt' ? 'E' : 'D'}(x) = x ${shift >= 0 ? '+' : '−'} ${Math.abs(shift)} mod 26. Të theksuara janë shkronjat që shfaqen në hyrje.`} />;
    }
    case 'affine': {
      const used = new Set(viz.rows.map((r) => r.input));
      const f = viz.direction === 'encrypt' ? (x: number) => mod(viz.a * x + viz.b, 26) : (y: number) => mod(viz.aInv * (y - viz.b), 26);
      const cap =
        viz.direction === 'encrypt'
          ? `E(x) = ${viz.a}x + ${viz.b} mod 26. Meqë PMP(${viz.a}, 26) = 1, çdo shkronjë merr pamje të ndryshme: pasqyrimi është bijeksion.`
          : `D(y) = ${viz.aInv}(y − ${viz.b}) mod 26, ku ${viz.aInv} = ${viz.a}⁻¹ mod 26.`;
      return <Mapping to={f} used={used} caption={cap} />;
    }
    case 'hill': {
      const r = viz.rows[sel];
      if (!r) return <Empty />;
      return (
        <div className="space-y-4">
          <Stepper count={viz.rows.length} index={sel} onChange={setSel} render={(i) => viz.rows[i].pair} />
          <div className="flex flex-wrap items-center gap-3">
            <Mat m={viz.active} label={viz.direction === 'encrypt' ? 'A' : 'A⁻¹'} />
            <span className="text-muted">·</span>
            <Col v={r.column} />
            <span className="text-muted">=</span>
            <Col v={r.raw} tone="muted" />
            <span className="text-muted">≡</span>
            <Col v={r.reduced} tone="data" />
            <span className="font-mono text-sm text-muted">mod 26 →</span>
            <span className="font-mono text-lg tracking-widest text-data">{r.output}</span>
          </div>
          <p className="text-xs text-muted">
            Çifti {r.pair} shkruhet si vektor kolonë ({r.column.join(', ')})ᵀ dhe shumëzohet nga e majta me {viz.direction === 'encrypt' ? 'matricën A' : 'inversen A⁻¹'}.
          </p>
        </div>
      );
    }
    case 'playfair': {
      const p = viz.pairs[sel];
      const at = (rc: [number, number], r: number, c: number) => rc[0] === r && rc[1] === c;
      const ruleText: Record<string, string> = {
        rresht: viz.direction === 'encrypt' ? 'I njëjti rresht: secila shkronjë merr fqinjin djathtas (ciklik).' : 'I njëjti rresht: secila shkronjë merr fqinjin majtas.',
        kolonë: viz.direction === 'encrypt' ? 'E njëjta kolonë: secila shkronjë merr shkronjën poshtë (ciklik).' : 'E njëjta kolonë: secila shkronjë merr shkronjën sipër.',
        drejtkëndësh: 'Drejtkëndësh: secila shkronjë merr shkronjën në rreshtin e vet dhe në kolonën e tjetrës.',
      };
      return (
        <div className="grid gap-5 md:grid-cols-[auto_1fr]">
          <div className="grid w-fit grid-cols-5 gap-1 font-mono">
            {viz.grid.flatMap((row, r) =>
              row.map((ch, c) => {
                const src = p && (at(p.p1, r, c) || at(p.p2, r, c));
                const dst = p && (at(p.q1, r, c) || at(p.q2, r, c));
                return (
                  <span
                    key={`${r}${c}`}
                    className={`grid h-10 w-10 place-items-center rounded-md border text-sm ${
                      src && dst ? 'border-accent bg-accent-soft text-data' : src ? 'border-accent bg-accent-soft text-fg' : dst ? 'border-data/50 bg-data-soft text-data' : 'border-line text-muted'
                    }`}
                  >
                    {ch === 'I' ? 'I/J' : ch}
                  </span>
                );
              }),
            )}
          </div>
          <div className="space-y-3">
            <Stepper count={viz.pairs.length} index={sel} onChange={setSel} render={(i) => viz.pairs[i].pair} />
            {p && (
              <div className="space-y-1.5 text-sm">
                <p>
                  <span className="font-mono text-fg">{p.pair}</span> <span className="text-muted">→</span>{' '}
                  <span className="font-mono text-data">{p.output}</span>
                </p>
                <p className="text-muted">{ruleText[p.rule]}</p>
                <p className="text-xs text-faint">Kuadratet me kornizë vjollcë janë shkronjat e hyrjes; ato cian janë dalja.</p>
              </div>
            )}
          </div>
        </div>
      );
    }
    case 'vigenere': {
      const rows = viz.rows.slice(0, 48);
      return (
        <div className="space-y-2">
          <div className="overflow-x-auto">
            <table className="font-mono text-sm">
              <tbody>
                {[
                  ['j', rows.map((r) => String(r.j)), 'text-faint text-[0.65rem]'],
                  [viz.direction === 'encrypt' ? 'M' : 'C', rows.map((r) => r.input), 'text-fg'],
                  ['K', rows.map((r) => r.keyLetter), 'text-accent-fg'],
                  [viz.direction === 'encrypt' ? 'C' : 'M', rows.map((r) => r.output), 'text-data font-medium'],
                ].map(([lab, cells, cls]) => (
                  <tr key={lab as string}>
                    <th className="pr-3 text-left text-xs font-normal text-muted">{lab as string}</th>
                    {(cells as string[]).map((c, i) => (
                      <td key={i} className={`h-7 w-7 text-center ${cls as string} ${Number(rows[i]?.j) % 2 ? '' : 'bg-surface/60'}`}>
                        {c}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted">
            Çelësi përsëritet nën tekst; shkronja j zhvendoset me shkronjën e çelësit në pozicionin j mod L. E njëjta shkronjë e hapur mund të japë dalje të ndryshme.
            {viz.rows.length > 48 && ` Shfaqen 48 nga ${viz.rows.length} shkronjat.`}
          </p>
        </div>
      );
    }
    case 'vernam': {
      const rows = viz.rows.slice(0, 24);
      const Bits = ({ s, tone }: { s: string; tone: string }) => (
        <span className="inline-flex gap-px">
          {[...s].map((b, i) => (
            <span key={i} className={`grid h-6 w-4 place-items-center rounded-[3px] text-[0.75rem] ${b === '1' ? `${tone} bg-surface` : 'text-faint'}`}>
              {b}
            </span>
          ))}
        </span>
      );
      return (
        <div className="space-y-2">
          <div className="overflow-x-auto">
            <table className="font-mono text-sm">
              <tbody>
                {[
                  [viz.inputLabel, (r: (typeof rows)[number]) => r.a, 'text-fg'],
                  ['k', (r: (typeof rows)[number]) => r.b, 'text-accent-fg'],
                  [viz.outputLabel, (r: (typeof rows)[number]) => r.out, 'text-data'],
                ].map(([lab, get, tone]) => (
                  <tr key={lab as string}>
                    <th className="pr-3 text-left text-xs font-normal text-muted">{lab as string}</th>
                    {rows.map((r) => (
                      <td key={r.i} className="pr-2.5">
                        <Bits s={(get as (r: (typeof rows)[number]) => string)(r)} tone={tone as string} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted">Biti i daljes është 1 vetëm kur dy bitët sipër tij ndryshojnë (0⊕0 = 1⊕1 = 0). XOR-i me të njëjtin çelës e kthen mesazhin.</p>
        </div>
      );
    }
    case 'modpow': {
      const t = viz.traces[sel]?.trace;
      if (!t) return <Empty />;
      return (
        <div className="space-y-4">
          {viz.traces.length > 1 && <Stepper count={viz.traces.length} index={sel} onChange={setSel} render={(i) => viz.traces[i].label} />}
          <p className="font-mono text-sm">
            {t.x.toString()}
            <sup>{t.c.toString()}</sup> mod {t.n.toString()} · {t.c.toString()} = <span className="text-accent-fg">{t.binary}</span>₂
          </p>
          <div className="flex flex-wrap items-stretch gap-1.5">
            {t.rows.map((r, i) => (
              <div key={i} className={`min-w-[4.5rem] rounded-lg border px-2.5 py-2 ${r.bit ? 'border-accent/50 bg-accent-soft' : 'border-line bg-surface'}`}>
                <div className="font-mono text-xs text-muted">bit {r.bit}</div>
                <div className="mt-1 font-mono text-[0.7rem] text-faint">{r.multiplied ? 'katror · x' : 'katror'}</div>
                <div className="mt-0.5 font-mono text-sm text-data">{r.after.toString()}</div>
              </div>
            ))}
          </div>
          <p className="text-xs text-muted">
            Bitët lexohen nga e majta. Për çdo bit vlera ngrihet në katror; kur biti është 1 shumëzohet edhe me {t.x.toString()}. Rezultati: <span className="font-mono text-data">{t.result.toString()}</span>.
          </p>
        </div>
      );
    }
    case 'rabin': {
      const d = viz.decryptions[sel];
      if (!d) return <Empty />;
      return (
        <div className="space-y-4">
          {viz.decryptions.length > 1 && <Stepper count={viz.decryptions.length} index={sel} onChange={setSel} render={(i) => viz.decryptions[i].C.toString()} />}
          <div className="flex flex-wrap gap-6 text-sm">
            <p>
              <span className="text-muted">mod {viz.p}: </span>
              <span className="font-mono">±{d.rootsP.map(String).join(', ')}</span>
            </p>
            <p>
              <span className="text-muted">mod {viz.q}: </span>
              <span className="font-mono">±{d.rootsQ.map(String).join(', ')}</span>
            </p>
          </div>
          <div className="grid w-fit grid-cols-2 gap-2">
            {d.combos.map((c, i) => (
              <div key={i} className={`rounded-lg border px-3 py-2 font-mono text-sm ${c.r < 26n ? 'border-data/50 bg-data-soft' : 'border-line bg-surface'}`}>
                <div className="text-xs text-muted">
                  u = {c.u.toString()}, v = {c.v.toString()}
                </div>
                <div className="mt-0.5 text-data">r = {c.r.toString()}</div>
                {c.r < 26n && <div className="text-xs text-muted">shkronja {LATIN[Number(c.r)]}</div>}
              </div>
            ))}
          </div>
          <p className="text-xs text-muted">Katër kombinimet e rrënjëve japin, me teoremën kineze të mbetjeve, katër rrënjë katrore të C modulo n = p·q. Me kuti cian: kandidatët brenda intervalit 0–25.</p>
        </div>
      );
    }
    case 'knapsack': {
      return (
        <div className="space-y-4">
          <div>
            <p className="eyebrow mb-1.5">Vargu sekret W (superrritës)</p>
            <div className="flex flex-wrap gap-1.5">
              {viz.W.map((w, i) => (
                <span key={i} className="chip chip-mono">
                  w{i + 1} = {w}
                </span>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            {viz.blocks.slice(0, 12).map((b, i) => (
              <div key={i} className="flex flex-wrap items-center gap-3 font-mono text-sm">
                <span className="w-24 text-muted">C = {b.C}</span>
                <span className="w-24 text-muted">T = {b.T}</span>
                <span className="inline-flex gap-px">
                  {b.bits.map((x, j) => (
                    <span key={j} className={`grid h-6 w-5 place-items-center rounded-[3px] text-xs ${j === 4 ? 'mr-1.5' : ''} ${x ? 'bg-accent-soft text-accent-fg' : 'bg-surface text-faint'}`}>
                      {x}
                    </span>
                  ))}
                </span>
                <span className="text-data">{b.symbols}</span>
              </div>
            ))}
          </div>
          <p className="text-xs text-muted">Bitët 1 tregojnë peshat e zgjedhura nga algoritmi lakmitar, nga pesha më e madhe drejt më të voglës. Pesë bitët e parë japin simbolin e parë, pesë të tjerët të dytin.</p>
        </div>
      );
    }
    case 'shamir':
      return <ShamirPlot viz={viz} />;
    case 'elgamal':
      return (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <span className="chip chip-mono">q = {viz.q}</span>
            <span className="chip chip-mono">g = {viz.g}</span>
            <span className="chip chip-mono chip-data">y = gᵃ = {viz.y}</span>
            {viz.a && <span className="chip chip-mono chip-accent">a = {viz.a} (sekret)</span>}
          </div>
          <div className="overflow-x-auto rounded-lg border border-line">
            <table className="table table-mono">
              <thead>
                <tr>
                  <th className="num">P</th>
                  {viz.rows.some((r) => r.k) && <th className="num">k</th>}
                  <th className="num">C₁ = gᵏ</th>
                  <th className="num">S = yᵏ = C₁ᵃ</th>
                  <th className="num">C₂ = P·S</th>
                </tr>
              </thead>
              <tbody>
                {viz.rows.slice(0, 20).map((r, i) => (
                  <tr key={i}>
                    <td className="num">{r.P}</td>
                    {viz.rows.some((x) => x.k) && <td className="num text-accent-fg">{r.k}</td>}
                    <td className="num text-data">{r.C1}</td>
                    <td className="num">{r.S}</td>
                    <td className="num text-data">{r.C2}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted">Dërguesi dhe marrësi arrijnë të njëjtin S nga anë të ndryshme: dërguesi si yᵏ, marrësi si C₁ᵃ. Një k i ri për çdo mesazh e bën shifrimin probabilistik.</p>
        </div>
      );
    default:
      return <Empty />;
  }
}

function Empty() {
  return <p className="text-sm text-muted">Nuk ka vizualizim për këtë veprim.</p>;
}

function ShamirPlot({ viz }: { viz: Extract<VizT, { kind: 'shamir' }> }) {
  const W = 520;
  const H = 240;
  const pad = { l: 34, r: 12, t: 12, b: 26 };
  const maxX = Math.max(5, ...viz.groups.flatMap((g) => g.points.map((p) => p.x))) + 1;
  const sx = (x: number) => pad.l + (x / maxX) * (W - pad.l - pad.r);
  const sy = (y: number) => pad.t + (1 - y / (viz.p - 1)) * (H - pad.t - pad.b);
  const colors = ['var(--chart-a)', 'var(--chart-b)'];
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        {viz.groups.map((g, i) => (
          <span key={g.label} className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ background: colors[i] }} />
            {g.label}: sekreti s = <span className="font-mono text-fg">{g.secret}</span>
          </span>
        ))}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" className="max-w-xl" role="img" aria-label="Pjesët e Shamir-it në planin modulo p">
        {[0, Math.floor((viz.p - 1) / 2), viz.p - 1].map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={sy(t)} y2={sy(t)} stroke="var(--chart-grid)" />
            <text x={pad.l - 6} y={sy(t)} dy="0.32em" textAnchor="end" fontSize={10} fill="var(--faint)" fontFamily="var(--font-mono)">
              {t}
            </text>
          </g>
        ))}
        {Array.from({ length: maxX + 1 }, (_, x) => (
          <text key={x} x={sx(x)} y={H - 8} textAnchor="middle" fontSize={10} fill={x === 0 ? 'var(--fg)' : 'var(--faint)'} fontFamily="var(--font-mono)">
            {x}
          </text>
        ))}
        <line x1={sx(0)} x2={sx(0)} y1={pad.t} y2={H - pad.b} stroke="var(--line)" />
        {viz.groups.map((g, gi) => (
          <g key={g.label}>
            {g.points.map((p) => (
              <g key={`${p.x}`}>
                <line x1={sx(0)} y1={sy(g.secret)} x2={sx(p.x)} y2={sy(p.y)} stroke={colors[gi]} strokeOpacity={0.18} strokeDasharray="2 3" />
                <circle cx={sx(p.x)} cy={sy(p.y)} r={5} fill={colors[gi]} stroke="var(--bg2)" strokeWidth={2}>
                  <title>{`(${p.x}, ${p.y})`}</title>
                </circle>
              </g>
            ))}
            <rect x={sx(0) - 6} y={sy(g.secret) - 6} width={12} height={12} rx={2} fill="none" stroke={colors[gi]} strokeWidth={2}>
              <title>{`P(0) = ${g.secret}`}</title>
            </rect>
          </g>
        ))}
      </svg>
      <p className="text-xs text-muted">
        Pikat janë pjesët (x, y) në ℤ<sub>{viz.p}</sub>. Katrori në x = 0 është sekreti P(0), i gjetur me interpolim Lagranzhi. Polinomi modulo p nuk është kurbë e vazhdueshme, ndaj vijat
        vetëm lidhin pjesët me sekretin.
      </p>
    </div>
  );
}

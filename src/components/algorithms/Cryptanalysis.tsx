/** Educational cryptanalysis panels (KB: weaknesses discussed in the course and in the technical notes). */
import { useMemo, useState } from 'react';
import { LATIN, normalizeLatin } from '@/lib/cryptography/alphabet';
import { affine, affineRecoverKey, pairsFromStrings } from '@/lib/cryptography/affine';
import { caesar } from '@/lib/cryptography/caesar';
import { affineBruteForce, caesarBruteForce, corpusIc, letterStats, vernamKeyReuseDemo, vigenereKeyGuess, vigenerePeriods } from '@/lib/cryptography/cryptanalysis';
import { hill, hillRecoverKey } from '@/lib/cryptography/hill';
import { playfair } from '@/lib/cryptography/playfair';
import { generateVernamKey, lettersToBits, bitsToSymbols } from '@/lib/cryptography/vernam';
import { vigenere } from '@/lib/cryptography/vigenere';
import type { AlgorithmId } from '@/lib/cryptography/registry';
import { isMathInputError } from '@/lib/mathematics/trace';
import { corpusSample, referenceFrequencies } from '@/lib/research/corpus';
import { num } from '@/lib/research/format';
import { BarChart } from '../ui/charts';
import { Alert, Segmented } from '../ui/primitives';
import { TraceView } from '../ui/TraceView';

function errText(e: unknown) {
  if (isMathInputError(e)) return `${e.message}${e.evidence ? ` (${e.evidence})` : ''}`;
  return e instanceof Error ? e.message : String(e);
}

function TextIn({ label, value, onChange, rows = 3, help }: { label: string; value: string; onChange: (v: string) => void; rows?: number; help?: string }) {
  return (
    <label className="block">
      <span className="field-label">{label}</span>
      <textarea className="input input-mono" rows={rows} value={value} onChange={(e) => onChange(e.target.value)} spellCheck={false} />
      {help && <span className="field-help block">{help}</span>}
    </label>
  );
}

function Panel({ title, children, lead }: { title: string; lead?: string; children: React.ReactNode }) {
  return (
    <section className="card p-5">
      <h3 className="text-base font-semibold">{title}</h3>
      {lead && <p className="mt-1 max-w-3xl text-sm text-muted">{lead}</p>}
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

/** Letter frequencies of a text against the laboratory corpus profile. */
export function FrequencyPanel({ text, title = 'Analiza e frekuencës' }: { text: string; title?: string }) {
  const s = useMemo(() => letterStats(text), [text]);
  const ref = useMemo(() => referenceFrequencies(), []);
  const n = s.letters.length;
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="chip chip-mono">N = {n}</span>
        <span className="chip chip-mono">IC = {n > 1 ? num(s.ic, 4) : '—'}</span>
        <span className="chip chip-mono">Ĥ = {n ? num(s.entropy, 3) : '—'} bit</span>
        <span className="text-muted">IC i korpusit shqip ≈ {num(corpusIc(), 4)}, uniform ≈ 0,0385</span>
      </div>
      <BarChart
        title={title}
        labels={[...LATIN]}
        series={[
          { label: 'Teksti i analizuar', values: s.table.counts.map((c) => (n ? c / n : 0)), color: 'a' },
          { label: 'Korpusi shqip (referencë)', values: ref, color: 'b' },
        ]}
        format={(v) => `${num(v * 100, 1)}%`}
      />
    </div>
  );
}

function CaesarAttack() {
  const sample = useMemo(() => caesar(corpusSample(140, 11), { k: 7 }, 'encrypt').output, []);
  const [c, setC] = useState(sample);
  const ranked = useMemo(() => caesarBruteForce(c).sort((a, b) => a.chi2 - b.chi2), [c]);
  return (
    <>
      <Panel title="Forca brutale: 26 çelësa" lead="Hapësira e çelësave është 26, ndaj mjafton të provohen të gjitha zhvendosjet. Kandidatët renditen me χ² ndaj frekuencave të korpusit shqip; renditja është ndihmë, jo provë, sidomos për tekste të shkurtra.">
        <TextIn label="Teksti i shifruar" value={c} onChange={setC} help="Shembulli është tekst nga korpusi i laboratorit i shifruar me k = 7." />
        <div className="overflow-x-auto rounded-lg border border-line">
          <table className="table table-mono">
            <thead>
              <tr>
                <th>Çelësi</th>
                <th className="num">χ²</th>
                <th>Teksti i deshifruar</th>
              </tr>
            </thead>
            <tbody>
              {ranked.map((r, i) => (
                <tr key={r.label} className={i === 0 ? 'bg-data-soft' : ''}>
                  <td className="whitespace-nowrap">{r.label}</td>
                  <td className="num">{num(r.chi2, 1)}</td>
                  <td className={i === 0 ? 'text-data' : 'text-muted'}>{r.text.slice(0, 64)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      <Panel title="Frekuencat ruhen" lead="Cezari vetëm rietiketon shkronjat: histogrami i tekstit të shifruar është histogrami i tekstit të hapur i zhvendosur me k.">
        <FrequencyPanel text={c} />
      </Panel>
    </>
  );
}

function AffineAttack() {
  const [mode, setMode] = useState<'known' | 'brute'>('known');
  const [plain, setPlain] = useState('GEZ');
  const [cipher, setCipher] = useState('PTQNBGETRCBC');
  const sample = useMemo(() => affine(corpusSample(160, 5), { a: 7, b: 3 }, 'encrypt').output, []);
  const [bc, setBc] = useState(sample);
  const rec = useMemo(() => {
    try {
      return { ok: affineRecoverKey(pairsFromStrings(plain, cipher)) };
    } catch (e) {
      return { err: errText(e) };
    }
  }, [plain, cipher]);
  const ranked = useMemo(() => (mode === 'brute' ? affineBruteForce(bc).sort((a, b) => a.chi2 - b.chi2).slice(0, 10) : []), [bc, mode]);
  return (
    <>
      <Segmented
        label="Sulmi"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'known', label: 'Tekst i njohur (P11–P13)' },
          { value: 'brute', label: 'Forca brutale (312 çelësa)' },
        ]}
      />
      {mode === 'known' ? (
        <Panel title="Nxjerrja e çelësit nga një fillim i njohur" lead="Si në fletore: dy çifte (x, y) japin dy kongruenca. Zbritja eliminon b; a gjendet me kongruencë lineare dhe çdo kandidat provohet te të gjitha çiftet.">
          <div className="grid gap-4 md:grid-cols-2">
            <TextIn label="Fillimi i njohur i tekstit të hapur" value={plain} onChange={setPlain} rows={2} />
            <TextIn label="Teksti i shifruar" value={cipher} onChange={setCipher} rows={2} />
          </div>
          {'err' in rec ? (
            <Alert kind="error">{rec.err}</Alert>
          ) : (
            <>
              <Alert kind={rec.ok?.unique ? 'ok' : 'warn'} title={rec.ok?.unique ? 'Çelësi u gjet në mënyrë unike' : 'Çelësi nuk është unik me këto të dhëna'}>
                {rec.ok?.keys.map((k) => `(a, b) = (${k.a}, ${k.b})`).join(' · ') || 'Asnjë çelës i vlefshëm.'}
              </Alert>
              <TraceView steps={rec.ok?.steps ?? []} />
            </>
          )}
        </Panel>
      ) : (
        <Panel title="Provo të gjithë çelësat" lead="12 vlera të vlefshme për a (PMP(a, 26) = 1) × 26 vlera për b = 312 çelësa. Shfaqen 10 kandidatët me χ² më të ulët.">
          <TextIn label="Teksti i shifruar" value={bc} onChange={setBc} help="Shembulli: tekst nga korpusi i shifruar me (a, b) = (7, 3)." />
          <div className="overflow-x-auto rounded-lg border border-line">
            <table className="table table-mono">
              <thead>
                <tr>
                  <th>Çelësi</th>
                  <th className="num">χ²</th>
                  <th>Teksti</th>
                </tr>
              </thead>
              <tbody>
                {ranked.map((r, i) => (
                  <tr key={r.label} className={i === 0 ? 'bg-data-soft' : ''}>
                    <td className="whitespace-nowrap">{r.label}</td>
                    <td className="num">{num(r.chi2, 1)}</td>
                    <td className={i === 0 ? 'text-data' : 'text-muted'}>{r.text.slice(0, 56)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <FrequencyPanel text={bc} />
        </Panel>
      )}
    </>
  );
}

function VigenereAttack() {
  const [key, setKey] = useState('MALI');
  const sample = useMemo(() => corpusSample(600, 21), []);
  const generated = useMemo(() => {
    try {
      return vigenere(sample, { keyword: key }, 'encrypt').output;
    } catch {
      return '';
    }
  }, [sample, key]);
  const [own, setOwn] = useState<string | null>(null);
  const c = own ?? generated;
  const periods = useMemo(() => vigenerePeriods(c, 12), [c]);
  const ref = corpusIc();
  const best = useMemo(() => {
    // smallest L whose average IC comes within 85% of the language IC
    const good = periods.find((p) => p.avgIc >= ref * 0.85);
    return good?.L ?? periods.slice().sort((a, b) => b.avgIc - a.avgIc)[0]?.L ?? 1;
  }, [periods, ref]);
  const [L, setL] = useState<number | null>(null);
  const useL = L ?? best;
  const guess = useMemo(() => (normalizeLatin(c).letters.length >= useL * 2 ? vigenereKeyGuess(c, useL) : null), [c, useL]);
  return (
    <>
      <Panel
        title="Dobësia e çelësit të përsëritur"
        lead="Çelësi me gjatësi L përsëritet, ndaj shkronjat në pozicionet j, j + L, j + 2L, … shifrohen me të njëjtën zhvendosje. Secila kolonë është një shifër e Cezarit. IC mesatar i kolonave rritet drejt IC-së së gjuhës kur L është periudha e saktë ose shumëfish i saj."
      >
        <div className="grid gap-4 md:grid-cols-[14rem_1fr]">
          <label className="block">
            <span className="field-label">Çelësi për shembullin</span>
            <input className="input input-mono" value={key} onChange={(e) => (setKey(e.target.value), setOwn(null), setL(null))} />
            <span className="field-help block">Teksti: 600 shkronja nga korpusi i laboratorit.</span>
          </label>
          <TextIn label="Teksti i shifruar" value={c} onChange={(v) => (setOwn(v), setL(null))} rows={3} />
        </div>
        <BarChart
          title="IC mesatar sipas gjatësisë së supozuar L"
          labels={periods.map((p) => String(p.L))}
          series={[{ label: 'IC mesatar i kolonave për çdo L', values: periods.map((p) => (Number.isFinite(p.avgIc) ? p.avgIc : 0)), color: 'a' }]}
          format={(v) => num(v, 3)}
          height={160}
        />
        <p className="text-xs text-muted">IC i korpusit shqip ≈ {num(ref, 4)}; tekst i rastësishëm uniform ≈ 0,0385.</p>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm">
            <span className="text-muted">L</span>
            <input type="number" min={1} max={12} className="input input-mono w-20" value={useL} onChange={(e) => setL(Math.max(1, Math.min(12, Number(e.target.value) || 1)))} />
          </label>
          <span className="text-sm text-muted">Sugjerimi: L = {best}</span>
        </div>
        {guess && (
          <div className="card-inset space-y-2 p-4">
            <p className="text-sm">
              Çelësi i hamendësuar: <span className="font-mono text-data">{guess.key}</span>
            </p>
            <p className="output-box text-sm text-muted">{guess.plaintext.slice(0, 180)}…</p>
            <p className="text-xs text-faint">Për çdo kolonë u zgjodh zhvendosja me χ² më të ulët ndaj korpusit. Me tekste të shkurtra hamendja mund të gabojë.</p>
          </div>
        )}
      </Panel>
      <Panel title="Frekuencat e shpërndara" lead="Krahasuar me Cezarin, histogrami është më i rrafshët: e njëjta shkronjë e hapur shifrohet me L zhvendosje të ndryshme.">
        <FrequencyPanel text={c} />
      </Panel>
    </>
  );
}

function HillAttack() {
  const [plain, setPlain] = useState('HELPME');
  const [matrix, setMatrix] = useState('3 3 2 5');
  const derived = useMemo(() => {
    try {
      const m = matrix.trim().split(/[\s,]+/).map(Number);
      return hill(plain, { matrix: [[m[0], m[1]], [m[2], m[3]]] }, 'encrypt').output;
    } catch {
      return '';
    }
  }, [plain, matrix]);
  const [own, setOwn] = useState<string | null>(null);
  const cipher = own ?? derived;
  const rec = useMemo(() => {
    try {
      return { ok: hillRecoverKey(plain, cipher) };
    } catch (e) {
      return { err: errText(e) };
    }
  }, [plain, cipher]);
  return (
    <Panel
      title="Sulmi me tekst të njohur"
      lead="Hill është linear: nëse njihen dy çifte kolonash P = [p₁ p₂] dhe C = [c₁ c₂] me C ≡ A·P, atëherë A ≡ C·P⁻¹ (mod 26), me kusht që PMP(|P|, 26) = 1. Nëse përcaktori i çifteve është çift ose shumëfish i 13, duhen çifte të tjera."
    >
      <div className="grid gap-4 md:grid-cols-3">
        <TextIn label="Teksti i hapur i njohur" value={plain} onChange={(v) => (setPlain(v), setOwn(null))} rows={2} />
        <label className="block">
          <span className="field-label">Matrica sekrete (për shembullin)</span>
          <input className="input input-mono" value={matrix} onChange={(e) => (setMatrix(e.target.value), setOwn(null))} />
          <span className="field-help block">a b c d sipas rreshtave.</span>
        </label>
        <TextIn label="Teksti i shifruar përkatës" value={cipher} onChange={setOwn} rows={2} />
      </div>
      {'err' in rec ? <Alert kind="error">{rec.err}</Alert> : <TraceView steps={rec.ok?.steps ?? []} />}
    </Panel>
  );
}

function PlayfairAttack() {
  const sample = useMemo(() => {
    try {
      return playfair(corpusSample(300, 4), { keyword: 'SANITARI' }, 'encrypt').output;
    } catch {
      return '';
    }
  }, []);
  const [c, setC] = useState(sample);
  const stats = useMemo(() => {
    const l = normalizeLatin(c).letters;
    const counts = new Map<string, number>();
    let doubles = 0;
    for (let i = 0; i + 1 < l.length; i += 2) {
      const d = l.slice(i, i + 2);
      if (d[0] === d[1]) doubles++;
      counts.set(d, (counts.get(d) ?? 0) + 1);
    }
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);
    return { pairs: Math.floor(l.length / 2), top, doubles, hasJ: l.includes('J') };
  }, [c]);
  return (
    <>
      <Panel
        title="Statistika e çifteve"
        lead="Playfair shifron çifte, ndaj frekuencat e shkronjave të vetme ndryshojnë, por frekuencat e çifteve (digrameve) mbeten. Disa veti strukturore e tradhtojnë shifrën: asnjë çift nuk ka dy shkronja të njëjta dhe shkronja J nuk shfaqet."
      >
        <TextIn label="Teksti i shifruar" value={c} onChange={setC} help="Shembulli: tekst nga korpusi i shifruar me fjalën-çelës SANITARI (E3.2)." />
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="chip chip-mono">{stats.pairs} çifte</span>
          <span className={`chip chip-mono ${stats.doubles ? 'chip-warn' : 'chip-ok'}`}>çifte me shkronja të njëjta: {stats.doubles}</span>
          <span className={`chip chip-mono ${stats.hasJ ? 'chip-warn' : 'chip-ok'}`}>{stats.hasJ ? 'përmban J' : 'pa J'}</span>
        </div>
        <BarChart
          title="Çiftet më të shpeshta"
          labels={stats.top.map(([d]) => d)}
          series={[{ label: 'Numri i shfaqjeve të çiftit', values: stats.top.map(([, n]) => n), color: 'a' }]}
          height={150}
        />
      </Panel>
      <Panel title="Frekuencat e shkronjave">
        <FrequencyPanel text={c} />
      </Panel>
    </>
  );
}

function VernamAttack() {
  const [m1, setM1] = useState('SULMONIAGIM');
  const [m2, setM2] = useState('TERHIQUNITE');
  const [seed, setSeed] = useState(0);
  const r = useMemo(() => {
    const a = normalizeLatin(m1).letters;
    const b = normalizeLatin(m2).letters;
    const n = Math.min(a.length, b.length);
    if (!n) return null;
    const b1 = lettersToBits(a.slice(0, n));
    const b2 = lettersToBits(b.slice(0, n));
    const key = generateVernamKey(b1.length);
    return { ...vernamKeyReuseDemo(b1, b2, key), key, n, a: a.slice(0, n), b: b.slice(0, n) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m1, m2, seed]);
  const g = (s: string) => s.match(/.{1,5}/g)?.join(' ') ?? '';
  return (
    <>
      <Alert kind="warn" title="Demonstrim i një dobësie">
        Këtu i njëjti çelës përdoret qëllimisht për dy mesazhe. Ky është gabimi që e prish Vernam-in; nuk është mënyra si përdoret OTP-ja.
      </Alert>
      <Panel title="Ripërdorimi i çelësit: C₁ ⊕ C₂ = M₁ ⊕ M₂" lead="Çelësi anulohet: (M₁ ⊕ k) ⊕ (M₂ ⊕ k) = M₁ ⊕ M₂. Kush njeh ose hamendëson M₁ merr k = C₁ ⊕ M₁ dhe pastaj M₂ = C₂ ⊕ k.">
        <div className="grid gap-4 md:grid-cols-2">
          <TextIn label="Mesazhi M₁ (i njohur nga sulmuesi)" value={m1} onChange={setM1} rows={1} />
          <TextIn label="Mesazhi M₂ (sekret)" value={m2} onChange={setM2} rows={1} />
        </div>
        <button type="button" className="btn btn-sm" onClick={() => setSeed((s) => s + 1)}>
          Gjenero çelës tjetër
        </button>
        {r && (
          <div className="overflow-x-auto rounded-lg border border-line">
            <table className="table table-mono">
              <tbody>
                {[
                  ['k (i ripërdorur)', g(r.key)],
                  ['C₁ = M₁ ⊕ k', g(r.c1)],
                  ['C₂ = M₂ ⊕ k', g(r.c2)],
                  ['C₁ ⊕ C₂', g(r.c1c2)],
                  ['M₁ ⊕ M₂', g(r.m1m2)],
                  ['k = C₁ ⊕ M₁', g(r.recoveredKey)],
                  ['M₂ = C₂ ⊕ k', `${g(r.recoveredM2)}  →  ${bitsToSymbols(r.recoveredM2).join('')}`],
                ].map(([a, b]) => (
                  <tr key={a}>
                    <td className="whitespace-nowrap font-sans text-muted">{a}</td>
                    <td className={a.startsWith('M₂ =') ? 'text-data' : ''}>{b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {r && (
          <Alert kind={r.equal ? 'warn' : 'error'}>
            {r.equal ? `C₁ ⊕ C₂ përputhet me M₁ ⊕ M₂ bit për bit (${r.n} shkronja). Sulmuesi nuk ka nevojë për çelësin.` : 'Mospërputhje e papritur.'}
          </Alert>
        )}
      </Panel>
      <Panel title="Kur Vernam është One-Time Pad">
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted">
          <li>Çelësi është po aq i gjatë sa mesazhi.</li>
          <li>Çelësi zgjidhet uniformisht rastësisht (këtu me crypto.getRandomValues), jo nga një fjalë ose një gjenerator i parashikueshëm.</li>
          <li>Çelësi përdoret vetëm një herë dhe pastaj shkatërrohet.</li>
          <li>Çelësi mbetet sekret dhe shpërndahet në mënyrë të sigurt.</li>
        </ul>
        <p className="text-sm text-muted">
          Vetëm kur plotësohen të katër kushtet, teksti i shifruar nuk jep asnjë informacion për mesazhin përtej gjatësisë së tij (fshehtësi e përsosur, Shannon). OTP-ja nuk mbron integritetin: një bit i ndryshuar në C ndryshon të njëjtin bit në M.
        </p>
      </Panel>
    </>
  );
}

export function Cryptanalysis({ id }: { id: AlgorithmId }) {
  switch (id) {
    case 'cezar':
      return <CaesarAttack />;
    case 'afine':
      return <AffineAttack />;
    case 'vigenere':
      return <VigenereAttack />;
    case 'hill':
      return <HillAttack />;
    case 'playfair':
      return <PlayfairAttack />;
    case 'vernam':
      return <VernamAttack />;
    default:
      return <p className="text-sm text-muted">Për këtë algoritëm nuk ka modul kriptanalize.</p>;
  }
}

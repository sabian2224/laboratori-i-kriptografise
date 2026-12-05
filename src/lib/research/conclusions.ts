/**
 * Deterministic report generation. Every sentence is produced by a rule from measured
 * results or from the documented theoretical properties; nothing is invented.
 * - "Clearly faster" requires non-overlapping interquartile ranges.
 * - Growth with length is estimated by a log–log slope and needs ≥ 3 lengths to be judged.
 * - Speed is never presented as security.
 */
import { ALGORITHMS, COVERAGE_LABEL, type AlgorithmId } from '../cryptography/registry';
import { clearlyLower, logLogSlope, type Summary } from '../statistics/descriptive';
import { duration, num, pct, rate } from './format';
import { METRICS, type AlgorithmResult, type StructuredHypothesis, type StudyConfig, type StudyResults } from './types';

export type Verdict = 'mbështetet' | 'nuk mbështetet' | 'e papërcaktuar' | 'nuk vlerësohet automatikisht';

export interface Finding {
  text: string;
  basis: 'eksperimentale' | 'teorike' | 'metodologjike';
}

export interface Report {
  title: string;
  objective: string;
  question: string;
  hypothesis: { text: string; verdict: Verdict; reason: string } | null;
  methodology: string[];
  algorithms: { id: AlgorithmId; name: string; coverage: string; sources: string; key: string; representation: string }[];
  parameters: { label: string; value: string }[];
  results: string[];
  comparative: Finding[];
  theory: { id: AlgorithmId; name: string; complexity: string; keyspace: string; limitation: string }[];
  limitations: string[];
  conclusions: string[];
}

const name = (id: AlgorithmId) => ALGORITHMS[id].name;
const largest = (r: AlgorithmResult) => r.lengths[r.lengths.length - 1];

function describeHypothesis(h: StructuredHypothesis): string {
  switch (h.kind) {
    case 'faster':
      return `${name(h.a)} është më i shpejtë se ${name(h.b)} në ${h.direction === 'encrypt' ? 'shifrim' : 'deshifrim'}.`;
    case 'linear':
      return `Koha e shifrimit të ${name(h.algorithm)} rritet afërsisht linearisht me gjatësinë e mesazhit.`;
    case 'frequency-preserved':
      return `${name(h.algorithm)} ruan profilin e renditur të frekuencave të shkronjave.`;
    case 'all-correct':
      return 'Të gjitha algoritmet e zgjedhura rikthejnë saktë hyrjen e përgatitur.';
  }
}

export function hypothesisLabel(h: StructuredHypothesis): string {
  return describeHypothesis(h);
}

function growth(r: AlgorithmResult, dir: 'encrypt' | 'decrypt') {
  const pts = r.lengths.filter((l) => l[dir]).map((l) => ({ x: l.letters, y: (l[dir] as Summary).median }));
  return { fit: logLogSlope(pts), points: pts.length };
}

function evaluate(h: StructuredHypothesis, res: StudyResults): { verdict: Verdict; reason: string } {
  const get = (id: AlgorithmId) => res.algorithms.find((a) => a.algorithm === id);
  switch (h.kind) {
    case 'faster': {
      const A = get(h.a);
      const B = get(h.b);
      const ta = A && largest(A)?.[h.direction];
      const tb = B && largest(B)?.[h.direction];
      if (!ta || !tb) return { verdict: 'e papërcaktuar', reason: 'Koha nuk u mat për të dy algoritmet; metrika “Koha” duhet të jetë e zgjedhur.' };
      const L = largest(A as AlgorithmResult).letters;
      const desc = `Në ${L} shkronja, mediana ishte ${duration(ta.median)} për ${name(h.a)} dhe ${duration(tb.median)} për ${name(h.b)}`;
      if (clearlyLower(ta, tb)) return { verdict: 'mbështetet', reason: `${desc}; intervalet ndërkuartilore nuk mbivendosen.` };
      if (clearlyLower(tb, ta)) return { verdict: 'nuk mbështetet', reason: `${desc}; koha ishte qartësisht më e ulët për ${name(h.b)}.` };
      return { verdict: 'e papërcaktuar', reason: `${desc}; intervalet ndërkuartilore mbivendosen, ndaj dallimi nuk është i qartë.` };
    }
    case 'linear': {
      const A = get(h.algorithm);
      if (!A || !A.lengths[0]?.encrypt) return { verdict: 'e papërcaktuar', reason: 'Koha e shifrimit nuk u mat për këtë algoritëm.' };
      const g = growth(A, 'encrypt');
      if (g.points < 3 || !g.fit) return { verdict: 'e papërcaktuar', reason: `U testuan ${g.points} gjatësi; për të gjykuar rritjen duhen të paktën tri.` };
      const b = g.fit.slope;
      const txt = `Pjerrësia log–log është ${num(b, 2)} (R² = ${num(g.fit.r2, 3)}) mbi ${g.points} gjatësi.`;
      if (b >= 0.85 && b <= 1.15 && g.fit.r2 >= 0.9) return { verdict: 'mbështetet', reason: `${txt} Vlera afër 1 tregon rritje afërsisht lineare.` };
      return { verdict: 'nuk mbështetet', reason: `${txt} Rritja nuk është afërsisht lineare në këtë interval (pritet 0,85–1,15 me R² ≥ 0,9).` };
    }
    case 'frequency-preserved': {
      const A = get(h.algorithm);
      if (!A?.frequency) return { verdict: 'e papërcaktuar', reason: 'Metrika “Frekuenca” nuk u zgjodh ose algoritmi nuk u ekzekutua.' };
      return A.frequency.profilePreserved
        ? { verdict: 'mbështetet', reason: 'Numrat e renditur të shfaqjeve janë identikë në tekstin e hapur dhe në atë të shifruar.' }
        : { verdict: 'nuk mbështetet', reason: 'Profili i renditur i frekuencave ndryshon pas shifrimit.' };
    }
    case 'all-correct': {
      const all = res.algorithms.flatMap((a) => a.lengths);
      if (!all.length) return { verdict: 'e papërcaktuar', reason: 'Nuk ka rezultate.' };
      const ok = all.filter((l) => l.correct).length;
      return ok === all.length
        ? { verdict: 'mbështetet', reason: `Kontrolli i kthimit kaloi në ${ok} nga ${all.length} raste.` }
        : { verdict: 'nuk mbështetet', reason: `Kontrolli i kthimit kaloi vetëm në ${ok} nga ${all.length} raste.` };
    }
  }
}

export function buildReport(config: StudyConfig, res: StudyResults): Report {
  const ok = res.algorithms.filter((a) => !a.error);
  const lengths = [...new Set(config.message.lengths)].sort((a, b) => a - b);
  const Lmax = lengths[lengths.length - 1];
  const timed = config.metrics.includes('koha');
  const srcLabel = { corpus: 'korpusi shqip i laboratorit', random: 'shkronja të rastësishme me farë', custom: 'tekst i dhënë nga përdoruesi', exercise: 'ushtrim akademik' }[config.message.source];

  /* ---------------- hypothesis ---------------- */
  let hypothesis: Report['hypothesis'] = null;
  if (config.hypothesis) {
    const ev = evaluate(config.hypothesis, res);
    hypothesis = { text: config.hypothesisText || describeHypothesis(config.hypothesis), ...ev };
  } else if (config.hypothesisText.trim()) {
    hypothesis = {
      text: config.hypothesisText.trim(),
      verdict: 'nuk vlerësohet automatikisht',
      reason: 'Hipoteza është formuluar lirshëm. Lidhja e saj me rezultatet duhet arsyetuar nga autori i studimit.',
    };
  }

  /* ---------------- methodology ---------------- */
  const methodology: string[] = [
    `Ngarkesa: ${srcLabel}, e normalizuar në alfabetin A–Z (Ç→C, Ë→E; hapësirat dhe pikësimi hiqen). Gjatësitë: ${lengths.join(', ')} shkronja. Të gjitha algoritmet marrin të njëjtat shkronja; përgatitja specifike (çifte, bitë, blloqe, mbushje) bëhet pas kësaj dhe jashtë matjes.`,
    `Çelësat u gjeneruan me crypto.getRandomValues dhe u ruajtën në konfigurim për përsëritje. Vernam merr çelës të ri për çdo mesazh; ElGamal dhe Shamir përdorin rastësi të re në çdo shifrim, e cila përfshihet në kohën e shifrimit.`,
  ];
  if (timed) {
    methodology.push(
      `Koha u mat me performance.now() (rezolucioni i vëzhguar ${num(res.environment.timerResolutionUs, 3)} µs). Çdo veprim u përsërit në një paketë derisa paketa të zgjaste të paktën ${config.minSampleMs} ms; koha për veprim është kohëzgjatja e paketës pjesëtuar me madhësinë e saj.`,
      `Para matjes u bënë ${config.warmup} paketa ngrohjeje. U regjistruan ${config.repetitions} përsëritje për çdo kombinim algoritëm × gjatësi × drejtim. ${res.measurementOrder}`,
      'Raportohen mediana, intervali ndërkuartilor (IQR), mesatarja, devijimi standard, minimumi dhe maksimumi. Gjurmët matematikore, normalizimi dhe paraqitja grafike nuk hyjnë në kohën e matur.',
    );
  }
  if (config.metrics.includes('celesat')) methodology.push('Gjenerimi i çelësit (përfshirë validimin dhe parallogaritjen, p.sh. inverset) u mat veç, me deri në 15 përsëritje.');
  if (config.metrics.includes('frekuenca')) methodology.push(`Frekuencat u llogaritën mbi mesazhin më të gjatë (${Lmax} shkronja): f(s) = numri i s / N, entropia empirike Ĥ = −Σ f·log₂ f dhe indeksi i koincidencës IC = Σ nᵢ(nᵢ − 1) / (N(N − 1)).`);

  /* ---------------- algorithms & parameters ---------------- */
  const algorithms = res.algorithms.map((a) => {
    const m = ALGORITHMS[a.algorithm];
    return {
      id: a.algorithm,
      name: m.name,
      coverage: COVERAGE_LABEL[m.coverage],
      sources: [...m.notebookSources, ...m.examSources].join(', ') || '—',
      key: a.keyDescription,
      representation: a.representation,
    };
  });
  const parameters = [
    { label: 'Burimi i mesazhit', value: srcLabel },
    { label: 'Gjatësitë (shkronja)', value: lengths.join(', ') },
    { label: 'Fara', value: String(config.message.seed) },
    { label: 'Përsëritje', value: timed ? String(config.repetitions) : '—' },
    { label: 'Ngrohje', value: timed ? `${config.warmup} paketa` : '—' },
    { label: 'Kohëzgjatja minimale e paketës', value: timed ? `${config.minSampleMs} ms` : '—' },
    { label: 'Metrikat', value: config.metrics.map((m) => METRICS.find((x) => x.id === m)?.label ?? m).join(', ') },
    { label: 'Mjedisi', value: `${res.environment.userAgent}${res.environment.platform ? ` · ${res.environment.platform}` : ''}` },
    { label: 'Bërthama logjike', value: res.environment.hardwareConcurrency ? String(res.environment.hardwareConcurrency) : '—' },
    { label: 'Kohëzgjatja e eksperimentit', value: duration(res.durationMs * 1000) },
  ];

  /* ---------------- results summary ---------------- */
  const results: string[] = [];
  const failed = res.algorithms.filter((a) => a.error);
  for (const f of failed) results.push(`${name(f.algorithm)} nuk u ekzekutua: ${f.error}`);
  if (timed && ok.length) {
    for (const a of ok) {
      const l = largest(a);
      if (l?.encrypt && l.decrypt) {
        results.push(
          `${name(a.algorithm)} · ${l.letters} shkronja: shifrimi ${duration(l.encrypt.median)} (IQR ${duration(l.encrypt.q1)}–${duration(l.encrypt.q3)}), deshifrimi ${duration(l.decrypt.median)} (IQR ${duration(l.decrypt.q1)}–${duration(l.decrypt.q3)}); rendimenti i shifrimit ${rate(l.encrypt.throughput)} shkronja.`,
        );
      }
    }
  }

  /* ---------------- comparative analysis ---------------- */
  const comparative: Finding[] = [];
  let speedSummary = '';
  if (timed && ok.length >= 2) {
    for (const dir of ['encrypt', 'decrypt'] as const) {
      const rows = ok
        .map((a) => ({ a, t: largest(a)?.[dir] }))
        .filter((x): x is { a: AlgorithmResult; t: NonNullable<typeof x.t> } => Boolean(x.t))
        .sort((x, y) => x.t.perLetter - y.t.perLetter);
      if (rows.length < 2) continue;
      const f = rows[0];
      const s = rows[rows.length - 1];
      const ratio = s.t.median / f.t.median;
      const verb = dir === 'encrypt' ? 'shifrimit' : 'deshifrimit';
      const head = `Në ${Lmax} shkronja, koha mediane e ${verb} për shkronjë ishte më e ulët te ${name(f.a.algorithm)} (${duration(f.t.perLetter)}) dhe më e lartë te ${name(s.a.algorithm)} (${duration(s.t.perLetter)}), rreth ${times(ratio)} herë më shumë.`;
      const second = rows[1];
      const text =
        head +
        (clearlyLower(f.t, second.t)
          ? ` Edhe ndaj algoritmit të dytë në renditje (${name(second.a.algorithm)}) dallimi është i qartë: intervalet ndërkuartilore nuk mbivendosen.`
          : ` Dallimi ndaj algoritmit të dytë në renditje (${name(second.a.algorithm)}) nuk është i qartë: intervalet ndërkuartilore mbivendosen.`);
      if (dir === 'encrypt') speedSummary = head;
      comparative.push({ text, basis: 'eksperimentale' });
    }
  }
  if (timed) {
    for (const a of ok) {
      const l = largest(a);
      if (!l?.encrypt || !l.decrypt) continue;
      const r = l.decrypt.median / l.encrypt.median;
      if ((r >= 1.5 && clearlyLower(l.encrypt, l.decrypt)) || (r <= 1 / 1.5 && clearlyLower(l.decrypt, l.encrypt))) {
        const slower = r > 1 ? 'deshifrimi' : 'shifrimi';
        let why = '';
        const k = a.key;
        if (a.algorithm === 'rsa' && k.e) {
          const phi = (BigInt(k.p) - 1n) * (BigInt(k.q) - 1n);
          const d = modInv(BigInt(k.e), phi);
          why = ` Eksponenti publik e ka ${BigInt(k.e).toString(2).length} bitë, ndërsa d ka ${d.toString(2).length} bitë; numri i katrorëve dhe shumëzimeve ndjek gjatësinë e eksponentit.`;
        } else if (a.algorithm === 'pohlig-hellman' && k.e) {
          const d = modInv(BigInt(k.e), BigInt(k.p) - 1n);
          why = ` e ka ${BigInt(k.e).toString(2).length} bitë dhe d ka ${d.toString(2).length} bitë.`;
        } else if (a.algorithm === 'rabin' && r > 1) why = ' Shifrimi është një katror; kthimi kërkon dy fuqizime, kontroll të rrënjëve dhe katër kombinime CRT.';
        else if (a.algorithm === 'shamir')
          why = r > 1 ? ' Rindërtimi kërkon inverse modulare për peshat e Lagranzhit.' : ' Krijimi i pjesëve gjeneron koeficientë të rinj me crypto.getRandomValues dhe vlerëson polinomin në pesë pika; rindërtimi përdor tri pjesë.';
        else if (a.algorithm === 'elgamal' && r < 1) why = ' Shifrimi bën dy fuqizime dhe gjeneron k; deshifrimi bën një fuqizim dhe një invers.';
        else if (a.algorithm === 'canta' && r > 1) why = ' Deshifrimi shumëzon me h, zbërthen shumën me algoritmin lakmitar mbi dhjetë pesha dhe rindërton dy simbole.';
        comparative.push({ text: `${name(a.algorithm)}: ${slower} ishte rreth ${times(Math.max(r, 1 / r))} herë më i ngadaltë.${why}`, basis: 'eksperimentale' });
      }
    }
    if (lengths.length >= 2) {
      for (const a of ok) {
        const g = growth(a, 'encrypt');
        if (!g.fit) continue;
        const b = g.fit.slope;
        let cls = 'afërsisht lineare';
        if (b < 0.85) cls = 'nën-lineare në këtë interval (kostot fikse peshojnë më shumë te mesazhet e shkurtra)';
        if (b > 1.15) cls = 'mbi-lineare në këtë interval';
        comparative.push({
          text: `${name(a.algorithm)}: pjerrësia log–log e kohës së shifrimit ndaj gjatësisë është ${num(b, 2)} (R² = ${num(g.fit.r2, 3)}), pra rritje ${cls}${g.points < 3 ? '; me vetëm dy gjatësi ky është tregues i kufizuar' : ''}.`,
          basis: 'eksperimentale',
        });
      }
    }
  }
  {
    const all = ok.flatMap((a) => a.lengths.map((l) => ({ a, l })));
    const pass = all.filter((x) => x.l.correct).length;
    if (all.length) {
      comparative.push({
        text: `Kontrolli i kthimit kaloi në ${pass} nga ${all.length} kombinime algoritëm × gjatësi.${pass < all.length ? ` Dështuan: ${all.filter((x) => !x.l.correct).map((x) => `${name(x.a.algorithm)} (${x.l.letters})`).join(', ')}.` : ''}`,
        basis: 'eksperimentale',
      });
    }
    const rab = ok.find((a) => a.algorithm === 'rabin');
    if (rab) {
      const u = largest(rab)?.uniqueRecovery;
      if (u !== undefined) {
        comparative.push({
          text:
            u >= 1
              ? `Rabin: blloku origjinal ishte gjithmonë ndër rrënjët e kthyera (kontroll anëtarësie). Në të gjitha blloqet vetëm një nga rrënjët ra në intervalin 0–25. Kjo vjen nga profili me një shkronjë për bllok (m² < n), jo nga vetë skema: pa një kufizim të tillë kthimi mbetet shumëvlerësh.`
              : `Rabin: blloku origjinal ishte gjithmonë ndër rrënjët e kthyera (kontroll anëtarësie). Në ${pct(u)} të blloqeve vetëm një rrënjë ra në intervalin 0–25; për blloqet e tjera duhet informacion shtesë për të zgjedhur.`,
          basis: 'eksperimentale',
        });
      }
    }
    const padded = ok.filter((a) => a.lengths.some((l) => l.paddingAdded > 0));
    if (padded.length) {
      comparative.push({
        text: `Përgatitja shtoi mbushje te ${padded.map((a) => name(a.algorithm)).join(', ')}; për këto algoritme kthimi rikthen tekstin e përgatitur, jo domosdoshmërisht tekstin fillestar karakter për karakter.`,
        basis: 'metodologjike',
      });
    }
  }
  if (config.metrics.includes('gjatesia')) {
    for (const a of ok) {
      const l = largest(a);
      if (!l) continue;
      comparative.push({
        text: `${name(a.algorithm)}: ${l.letters} shkronja → ${l.units} ${l.unitLabel}${l.paddingAdded ? ` (${l.paddingAdded} mbushje)` : ''} → ${l.cipherSymbols} ${l.cipherSymbolLabel} në dalje, ${l.cipherBytes} bajtë në serializim tekstual (${num(l.cipherBytes / l.letters, 2)} bajtë për shkronjë hyrëse).`,
        basis: 'eksperimentale',
      });
    }
  }
  if (config.metrics.includes('frekuenca')) {
    for (const a of ok) {
      const f = a.frequency;
      if (!f) continue;
      if (f.kind === 'letters') {
        const base = `${name(a.algorithm)}: IC ${num(f.plainIc, 4)} → ${num(f.cipherIc, 4)}, entropia ${num(f.plainEntropy, 3)} → ${num(f.cipherEntropy, 3)} bit/shkronjë (maksimumi log₂26 ≈ 4,700).`;
        comparative.push({
          text: f.profilePreserved
            ? `${base} Profili i renditur i frekuencave ruhet tërësisht: shkronjat vetëm rietiketohen, ndaj analiza e frekuencës mbetet e zbatueshme.`
            : `${base} Profili i renditur ndryshon; IC ${f.cipherIc < f.plainIc ? 'ulet drejt vlerës uniforme 1/26 ≈ 0,0385' : 'nuk ulet'}.`,
          basis: 'eksperimentale',
        });
      } else if (f.kind === 'symbols32') {
        comparative.push({
          text: `${name(a.algorithm)}: ${pct(f.bitBalance ?? 0)} e bitëve të daljes janë 1; entropia e grupeve me 5 bitë është ${num(f.cipherEntropy, 3)} bit (maksimumi 5). Kjo përshkruan vetëm kampionin dhe nuk provon fshehtësi të përsosur.`,
          basis: 'eksperimentale',
        });
      } else {
        comparative.push({
          text: `${name(a.algorithm)}: ${f.distinctValues} vlera të ndryshme në dalje, entropia ${num(f.cipherEntropy, 3)} bit për vlerë.${f.profilePreserved ? ' Profili i renditur i frekuencave ruhet: me një shkronjë për bllok dhe shifrim determinist, skema sillet si zëvendësim i pandryshueshëm pavarësisht aritmetikës modulare.' : ' Profili i renditur nuk ruhet.'}`,
          basis: 'eksperimentale',
        });
      }
    }
  }
  if (config.metrics.includes('celesat')) {
    const kg = ok.filter((a) => a.keygen).sort((x, y) => (x.keygen as Summary).median - (y.keygen as Summary).median);
    if (kg.length) {
      comparative.push({
        text: `Gjenerimi i një çelësi të vlefshëm (mediana): ${kg.map((a) => `${name(a.algorithm)} ${duration((a.keygen as Summary).median)}`).join('; ')}. Skemat me numra të thjeshtë kërkojnë testim primaliteti, ndaj kostoja e tyre varet edhe nga rastësia.`,
        basis: 'eksperimentale',
      });
    }
    const perMessage = ok.filter((a) => a.algorithm === 'vernam' || a.algorithm === 'shamir').map((a) => name(a.algorithm));
    if (perMessage.length) {
      comparative.push({
        text: `${perMessage.join(' dhe ')}: materiali i rastësishëm (çelësi njëpërdorimësh, përkatësisht koeficientët e polinomit) gjenerohet për çdo mesazh; kostoja e tij hyn në kohën e shifrimit dhe nuk matet veç si gjenerim çelësi.`,
        basis: 'metodologjike',
      });
    }
  }

  /* ---------------- theory ---------------- */
  const theory = config.metrics.includes('teorike')
    ? res.algorithms.map((a) => {
        const m = ALGORITHMS[a.algorithm];
        return { id: a.algorithm, name: m.name, complexity: m.complexity, keyspace: m.keyspace, limitation: m.limitation };
      })
    : [];

  /* ---------------- limitations ---------------- */
  const limitations: string[] = [
    `Matjet vlejnë për këtë mjedis (${res.environment.runtime === 'browser' ? 'shfletues' : 'Node.js'}, ${res.environment.platform || 'platformë e papërcaktuar'}) dhe për parametrat mësimorë të zgjedhur; ato nuk përgjithësohen në zbatime reale.`,
    'Koha e matur nuk tregon nivelin e sigurisë. Një algoritëm i shpejtë nuk është për këtë arsye më pak i sigurt, dhe anasjelltas.',
    'Njësitë e përpunimit ndryshojnë (shkronja, çifte, bitë, blloqe); krahasimi bëhet për shkronjë hyrëse të së njëjtës ngarkesë.',
  ];
  if (timed) {
    limitations.push('Kompilimi JIT, mbledhja e mbeturinave dhe proceset e tjera të pajisjes shtojnë zhurmë; për këtë arsye raportohen mediana dhe IQR.');
    if (config.repetitions < 10) limitations.push(`Vetëm ${config.repetitions} përsëritje: shpërndarja e matjeve është e paqëndrueshme.`);
    if (res.environment.timerResolutionUs > 20) limitations.push(`Rezolucioni i ores është i trashë (${num(res.environment.timerResolutionUs, 1)} µs); paketimi i veprimeve e zbut këtë efekt.`);
  }
  if (ok.some((a) => a.algorithm === 'shamir')) limitations.push('Shamir është skemë ndarjeje sekreti, jo shifër; krahasimi i kohës me shifrat është vetëm operacional.');
  if (ok.some((a) => a.algorithm === 'vernam')) limitations.push('Te Vernam çelësi u gjenerua i ri për çdo mesazh. Fshehtësia e përsosur kërkon gjithashtu që çelësi të mbetet sekret dhe të mos ripërdoret kurrë; testi i kthimit provon vetëm XOR-in.');
  if (ok.some((a) => ['rsa', 'rabin', 'pohlig-hellman', 'elgamal'].includes(a.algorithm))) limitations.push('Skemat me blloqe përdorin një shkronjë për bllok dhe module të vegjël; kjo është zgjedhje mësimore dhe e bën kostoja për shkronjë të varet nga moduli.');
  if (ok.some((a) => a.algorithm === 'elgamal')) limitations.push('ElGamal përdor P = indeksi + 1, sepse 0 nuk i përket grupit shumëzues.');

  /* ---------------- conclusions ---------------- */
  const conclusions: string[] = [];
  const all = ok.flatMap((a) => a.lengths);
  if (all.length) {
    const pass = all.filter((l) => l.correct).length;
    conclusions.push(
      pass === all.length
        ? `Të gjitha algoritmet e ekzekutuara rikthyen hyrjen e përgatitur (${pass}/${all.length}); te Rabin kjo nënkupton anëtarësi në bashkësinë e rrënjëve.`
        : `Kthimi dështoi në ${all.length - pass} nga ${all.length} raste; këto rezultate duhen shqyrtuar para çdo përfundimi tjetër.`,
    );
  }
  if (speedSummary) conclusions.push(speedSummary);
  else if (timed && ok.length === 1) conclusions.push('Me një algoritëm të vetëm nuk bëhet krahasim shpejtësie; rezultatet përshkruajnë sjelljen e tij në gjatësitë e testuara.');
  if (config.metrics.includes('frekuenca')) {
    const keep = ok.filter((a) => a.frequency?.profilePreserved).map((a) => name(a.algorithm));
    const change = ok.filter((a) => a.frequency && !a.frequency.profilePreserved).map((a) => name(a.algorithm));
    if (keep.length) conclusions.push(`Profili i frekuencave u ruajt nga: ${keep.join(', ')}. Këto skema mbeten të ndjeshme ndaj analizës së frekuencës në këtë përdorim.`);
    if (change.length) conclusions.push(`Profili i frekuencave ndryshoi te: ${change.join(', ')}. Kjo nuk provon siguri; tregon vetëm që statistika e shkronjave të vetme u shpërnda në këtë kampion.`);
  }
  if (hypothesis) conclusions.push(`Hipoteza: ${hypothesis.verdict}. ${hypothesis.reason}`);
  if (!timed && !config.metrics.includes('frekuenca') && !config.metrics.includes('celesat')) {
    conclusions.push('Metrikat e zgjedhura nuk mjaftojnë për krahasim performance ose statistikor; përfundimet kufizohen te korrektësia dhe vetitë teorike.');
  }
  conclusions.push('Rezultatet eksperimentale dhe vetitë teorike raportohen veç; asnjë renditje sigurie nuk nxirret nga matjet e kohës.');

  return {
    title: config.title || 'Studim pa titull',
    objective: config.objective,
    question: config.question,
    hypothesis,
    methodology,
    algorithms,
    parameters,
    results,
    comparative,
    theory,
    limitations,
    conclusions,
  };
}

function times(r: number): string {
  return num(r, r >= 20 ? 0 : 1);
}

function modInv(a: bigint, m: bigint): bigint {
  let [r0, r1] = [((a % m) + m) % m, m];
  let [s0, s1] = [1n, 0n];
  while (r1 !== 0n) {
    const q = r0 / r1;
    [r0, r1] = [r1, r0 - q * r1];
    [s0, s1] = [s1, s0 - q * s1];
  }
  return ((s0 % m) + m) % m;
}

/**
 * Study runner. Runs in a Web Worker in the browser and directly in Node for the
 * reference study, so the same code produces every reported number.
 *
 * Phases: workloads → preparation and correctness → calibration → warm-up →
 * interleaved measurement in seeded random order → key generation timing → frequencies.
 */
import { LATIN, normalizeLatin } from '../cryptography/alphabet';
import { ALGORITHMS, type AlgorithmId } from '../cryptography/registry';
import { seededRandom } from '../mathematics/random';
import { summarize } from '../statistics/descriptive';
import { entropyFromCounts, frequencyTable, indexOfCoincidence, sameProfile, valueFrequencies } from '../statistics/frequency';
import { ADAPTERS, type Instance, type Prepared } from './adapters';
import { calibrate, now, shuffled, timeBatch, timerResolutionUs } from './benchmark';
import { corpusSample, randomLetters } from './corpus';
import {
  APP_VERSION,
  type AlgorithmResult,
  type Environment,
  type FrequencyResult,
  type LengthResult,
  type ProgressEvent,
  type SerializedKey,
  type StudyConfig,
  type StudyResults,
  type TimingResult,
} from './types';

export function buildWorkload(config: StudyConfig, length: number): string {
  const { source, text, seed } = config.message;
  if (source === 'random') return randomLetters(length, seed + length);
  if (source === 'corpus') return corpusSample(length, seed);
  const base = normalizeLatin(text).letters;
  if (!base) throw new Error('Teksti i zgjedhur nuk ka shkronja A–Z.');
  let out = '';
  while (out.length < length) out += base;
  return out.slice(0, length);
}

/** Generates any missing keys (CSPRNG) so the stored configuration is complete. */
export function ensureKeys(config: StudyConfig): StudyConfig {
  const keys: Partial<Record<AlgorithmId, SerializedKey>> = { ...config.keys };
  for (const id of config.algorithms) if (!keys[id]) keys[id] = ADAPTERS[id].generateKey();
  return { ...config, keys };
}

export function detectEnvironment(): Environment {
  const nav = (globalThis as { navigator?: Navigator }).navigator;
  const isNode = typeof (globalThis as { process?: { versions?: { node?: string } } }).process?.versions?.node === 'string' && !nav?.userAgent?.includes('Mozilla');
  const proc = (globalThis as { process?: { version?: string; platform?: string; arch?: string } }).process;
  return {
    runtime: isNode ? 'node' : 'browser',
    userAgent: isNode ? `Node.js ${proc?.version ?? ''} (V8)` : (nav?.userAgent ?? 'i panjohur'),
    platform: isNode ? `${proc?.platform ?? ''} ${proc?.arch ?? ''}`.trim() : ((nav as Navigator & { userAgentData?: { platform?: string } })?.userAgentData?.platform ?? nav?.platform ?? ''),
    hardwareConcurrency: nav?.hardwareConcurrency ?? null,
    timerResolutionUs: timerResolutionUs(),
    crossOriginIsolated: Boolean((globalThis as { crossOriginIsolated?: boolean }).crossOriginIsolated),
    appVersion: APP_VERSION,
  };
}

function timing(samplesUs: number[], batch: number, letters: number): TimingResult {
  const s = summarize(samplesUs);
  return {
    ...s,
    batch,
    samples: samplesUs.map((v) => Math.round(v * 1000) / 1000),
    throughput: s.median > 0 ? letters / (s.median / 1e6) : 0,
    perLetter: letters > 0 ? s.median / letters : 0,
  };
}

function utf8Bytes(s: string): number {
  return new TextEncoder().encode(s).length;
}

interface Task {
  algorithm: AlgorithmId;
  lengthIndex: number;
  direction: 'encrypt' | 'decrypt';
  fn: () => unknown;
  batch: number;
  samples: number[];
}

export interface RunOptions {
  onProgress?: (e: ProgressEvent) => void;
}

export function runStudy(inputConfig: StudyConfig, opts: RunOptions = {}): StudyResults {
  const config = ensureKeys(inputConfig);
  const progress = opts.onProgress ?? (() => {});
  const startedAt = new Date().toISOString();
  const t0 = now();
  const env = detectEnvironment();
  const lengths = [...new Set(config.message.lengths)].filter((l) => l > 0).sort((a, b) => a - b);
  if (!lengths.length) throw new Error('Zgjidh të paktën një gjatësi mesazhi.');
  if (!config.algorithms.length) throw new Error('Zgjidh të paktën një algoritëm.');
  const workloads = lengths.map((L) => buildWorkload(config, L));
  const measureTime = config.metrics.includes('koha');
  const reps = Math.max(3, Math.min(500, Math.round(config.repetitions)));
  const warmup = Math.max(0, Math.min(50, Math.round(config.warmup)));
  const minMs = Math.max(0.5, Math.min(50, config.minSampleMs));

  const results: AlgorithmResult[] = [];
  const tasks: Task[] = [];
  const prepared = new Map<string, { inst: Instance; prep: Prepared<unknown>; cipher: unknown }>();

  // 1. preparation + correctness (outside any timed region)
  config.algorithms.forEach((id, ai) => {
    progress({ phase: 'përgatitja', done: ai, total: config.algorithms.length, label: ALGORITHMS[id].name });
    const adapter = ADAPTERS[id];
    const key = config.keys[id] as SerializedKey;
    const res: AlgorithmResult = {
      algorithm: id,
      key,
      keyDescription: adapter.describeKey(key),
      representation: adapter.representation,
      notes: [],
      lengths: [],
    };
    results.push(res);
    let inst: Instance;
    try {
      inst = adapter.instantiate(key);
    } catch (e) {
      res.error = e instanceof Error ? e.message : String(e);
      return;
    }
    workloads.forEach((w, li) => {
      const prep = inst.prepare(w);
      const cipher = inst.encrypt(prep.data);
      const dec = inst.decrypt(cipher);
      const ver = inst.verify(prep, dec);
      const ser = inst.serialize(cipher);
      for (const n of prep.notes) if (!res.notes.includes(n)) res.notes.push(n);
      const lr: LengthResult = {
        letters: w.length,
        units: prep.units,
        unitLabel: adapter.unitLabel,
        paddingAdded: prep.padding,
        cipherSymbols: ser.symbols,
        cipherSymbolLabel: ser.symbolLabel,
        cipherBytes: utf8Bytes(ser.text),
        correct: ver.ok,
        correctnessDetail: ver.detail,
        uniqueRecovery: ver.uniqueRecovery,
        keyMaterial: prep.keyMaterial,
        cipherPreview: ser.text.slice(0, 80),
      };
      res.lengths.push(lr);
      prepared.set(`${id}:${li}`, { inst, prep, cipher });
      if (measureTime) {
        tasks.push({ algorithm: id, lengthIndex: li, direction: 'encrypt', fn: () => inst.encrypt(prep.data), batch: 1, samples: [] });
        tasks.push({ algorithm: id, lengthIndex: li, direction: 'decrypt', fn: () => inst.decrypt(cipher), batch: 1, samples: [] });
      }
    });
  });

  // 2. calibration and 3. warm-up
  tasks.forEach((t, i) => {
    progress({ phase: 'kalibrimi', done: i, total: tasks.length, label: `${ALGORITHMS[t.algorithm].name} · ${lengths[t.lengthIndex]} shkronja` });
    t.batch = calibrate(t.fn, minMs);
  });
  tasks.forEach((t, i) => {
    progress({ phase: 'ngrohja', done: i, total: tasks.length, label: ALGORITHMS[t.algorithm].name });
    for (let w = 0; w < warmup; w++) timeBatch(t.fn, t.batch);
  });

  // 4. measurement: each repetition visits all tasks in a fresh seeded random order
  const rnd = seededRandom(config.message.seed * 7919 + 17);
  for (let r = 0; r < reps && tasks.length; r++) {
    for (const t of shuffled(tasks, rnd)) {
      const ms = timeBatch(t.fn, t.batch);
      t.samples.push((ms * 1000) / t.batch);
    }
    progress({ phase: 'matja', done: r + 1, total: reps, label: `Përsëritja ${r + 1} nga ${reps}` });
  }
  for (const t of tasks) {
    const res = results.find((x) => x.algorithm === t.algorithm) as AlgorithmResult;
    const lr = res.lengths[t.lengthIndex];
    lr[t.direction] = timing(t.samples, t.batch, lr.letters);
  }

  // 5. key generation (separate from message operations)
  if (config.metrics.includes('celesat')) {
    const keyReps = Math.min(reps, 15);
    config.algorithms.forEach((id, i) => {
      progress({ phase: 'çelësat', done: i, total: config.algorithms.length, label: ALGORITHMS[id].name });
      const res = results.find((x) => x.algorithm === id) as AlgorithmResult;
      // Vernam and Shamir draw their random material per message, inside encryption.
      if (res.error || id === 'vernam' || id === 'shamir') return;
      const fn = () => ADAPTERS[id].instantiate(ADAPTERS[id].generateKey());
      const batch = calibrate(fn, minMs, 1 << 14);
      timeBatch(fn, batch);
      const samples: number[] = [];
      for (let r = 0; r < keyReps; r++) samples.push((timeBatch(fn, batch) * 1000) / batch);
      res.keygen = timing(samples, batch, 0);
    });
  }

  // 6. frequencies on the longest workload
  if (config.metrics.includes('frekuenca')) {
    progress({ phase: 'analiza', done: 0, total: 1, label: 'Frekuencat' });
    const li = lengths.length - 1;
    const plain = workloads[li];
    const plainT = frequencyTable(plain, [...LATIN]);
    for (const res of results) {
      const entry = prepared.get(`${res.algorithm}:${li}`);
      if (!entry) continue;
      res.frequency = frequencyFor(entry.inst, entry.cipher, plainT.counts);
    }
  }

  return {
    environment: env,
    startedAt,
    finishedAt: new Date().toISOString(),
    durationMs: Math.round(now() - t0),
    algorithms: results,
    messages: workloads.map((w) => ({ length: w.length, preview: w.slice(0, 120) })),
    measurementOrder: tasks.length
      ? `Për çdo përsëritje, ${tasks.length} detyrat (algoritëm × gjatësi × drejtim) u ekzekutuan në rend të rastësishëm me farë ${config.message.seed}.`
      : 'Koha nuk u mat.',
  };
}

function frequencyFor(inst: Instance, cipher: unknown, plainCounts: number[]): FrequencyResult {
  const ser = inst.serialize(cipher);
  const labels = [...LATIN];
  const plainEntropy = entropyFromCounts(plainCounts);
  const plainIc = indexOfCoincidence(plainCounts);
  if (ser.letters) {
    const c = frequencyTable(ser.letters, labels).counts;
    return {
      kind: 'letters',
      labels,
      plainCounts,
      cipherCounts: c,
      plainEntropy,
      cipherEntropy: entropyFromCounts(c),
      plainIc,
      cipherIc: indexOfCoincidence(c),
      profilePreserved: sameProfile(plainCounts, c),
      categories: 26,
    };
  }
  if (ser.bits) {
    const vals = ser.values ?? [];
    const sym = Array.from({ length: 32 }, (_, i) => String(i));
    const c = frequencyTable(vals, sym).counts;
    const ones = [...ser.bits].filter((b) => b === '1').length;
    return {
      kind: 'symbols32',
      labels: sym,
      plainCounts: [...plainCounts, 0, 0, 0, 0, 0, 0],
      cipherCounts: c,
      plainEntropy,
      cipherEntropy: entropyFromCounts(c),
      plainIc,
      cipherIc: indexOfCoincidence(c),
      profilePreserved: false,
      bitBalance: ser.bits.length ? ones / ser.bits.length : 0,
      categories: 32,
    };
  }
  const vf = valueFrequencies(ser.values ?? []);
  const counts = [...vf.counts.values()];
  return {
    kind: 'values',
    labels: [],
    plainCounts,
    cipherCounts: [],
    plainEntropy,
    cipherEntropy: entropyFromCounts(counts),
    plainIc,
    cipherIc: indexOfCoincidence(counts),
    distinctValues: vf.distinct,
    profilePreserved: sameProfile(plainCounts.filter((x) => x > 0), counts),
    categories: vf.distinct,
  };
}

/** Validation of imported study files. Rejects anything that is not a well-formed study. */
import { isAlgorithmId } from '../cryptography/registry';
import { METRICS, STUDY_SCHEMA_VERSION, type StudyConfig, type StudyRecord } from '../research/types';

export class StudyImportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'StudyImportError';
  }
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown, d = ''): string => (typeof v === 'string' ? v : d);
const numIn = (v: unknown, lo: number, hi: number, d: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;

export function validateConfig(raw: unknown): StudyConfig {
  if (!isObj(raw)) throw new StudyImportError('Konfigurimi mungon ose nuk është objekt.');
  if (typeof raw.version === 'number' && raw.version > STUDY_SCHEMA_VERSION) {
    throw new StudyImportError(`Skedari është krijuar me një version më të ri të skemës (${raw.version}).`);
  }
  const algorithms = Array.isArray(raw.algorithms) ? raw.algorithms.filter(isAlgorithmId) : [];
  if (!algorithms.length) throw new StudyImportError('Studimi nuk përmban asnjë algoritëm të njohur.');
  const msg = isObj(raw.message) ? raw.message : {};
  const source = ['corpus', 'random', 'custom', 'exercise'].includes(str(msg.source)) ? (msg.source as StudyConfig['message']['source']) : 'corpus';
  const lengths = Array.isArray(msg.lengths)
    ? msg.lengths.filter((x): x is number => typeof x === 'number' && Number.isInteger(x) && x > 0 && x <= 100_000)
    : [];
  if (!lengths.length) throw new StudyImportError('Gjatësitë e mesazhit mungojnë.');
  const metricIds = METRICS.map((m) => m.id) as string[];
  const metrics = Array.isArray(raw.metrics) ? raw.metrics.filter((m): m is StudyConfig['metrics'][number] => metricIds.includes(m as string)) : [];
  const keys: StudyConfig['keys'] = {};
  if (isObj(raw.keys)) {
    for (const [id, k] of Object.entries(raw.keys)) {
      if (!isAlgorithmId(id) || !isObj(k)) continue;
      const entry: Record<string, string> = {};
      for (const [f, v] of Object.entries(k)) if (typeof v === 'string' && v.length <= 400) entry[f] = v;
      keys[id] = entry;
    }
  }
  let hypothesis: StudyConfig['hypothesis'] = null;
  if (isObj(raw.hypothesis)) {
    const h = raw.hypothesis;
    if (h.kind === 'faster' && isAlgorithmId(h.a) && isAlgorithmId(h.b) && (h.direction === 'encrypt' || h.direction === 'decrypt')) {
      hypothesis = { kind: 'faster', a: h.a, b: h.b, direction: h.direction };
    } else if ((h.kind === 'linear' || h.kind === 'frequency-preserved') && isAlgorithmId(h.algorithm)) {
      hypothesis = { kind: h.kind, algorithm: h.algorithm };
    } else if (h.kind === 'all-correct') hypothesis = { kind: 'all-correct' };
  }
  return {
    version: STUDY_SCHEMA_VERSION,
    title: str(raw.title).slice(0, 200),
    objective: str(raw.objective).slice(0, 4000),
    question: str(raw.question).slice(0, 4000),
    hypothesisText: str(raw.hypothesisText).slice(0, 4000),
    hypothesis,
    templateId: typeof raw.templateId === 'string' ? raw.templateId : null,
    algorithms: [...new Set(algorithms)],
    message: { source, text: str(msg.text).slice(0, 200_000), lengths, seed: numIn(msg.seed, 0, 2 ** 31 - 1, 2026) },
    keys,
    repetitions: numIn(raw.repetitions, 3, 500, 25),
    warmup: numIn(raw.warmup, 0, 50, 5),
    minSampleMs: numIn(raw.minSampleMs, 0.5, 50, 2),
    metrics: metrics.length ? [...new Set(metrics)] : ['korrektesia'],
  };
}

/** Accepts a full StudyRecord or a bare configuration (then imported as a draft). */
export function validateImport(raw: unknown, newId: string, nowIso: string): StudyRecord {
  if (!isObj(raw)) throw new StudyImportError('Skedari nuk është JSON i vlefshëm për një studim.');
  const isRecord = isObj(raw.config);
  const config = validateConfig(isRecord ? raw.config : raw);
  let results: StudyRecord['results'] = null;
  if (isRecord && isObj(raw.results)) {
    const r = raw.results as Record<string, unknown>;
    if (!Array.isArray(r.algorithms) || !isObj(r.environment) || typeof r.startedAt !== 'string') {
      throw new StudyImportError('Rezultatet në skedar janë të paplota.');
    }
    for (const a of r.algorithms) {
      if (!isObj(a) || !isAlgorithmId(a.algorithm) || !Array.isArray(a.lengths)) throw new StudyImportError('Një rezultat algoritmi është i pavlefshëm.');
    }
    results = raw.results as unknown as StudyRecord['results'];
  }
  return {
    id: newId,
    version: STUDY_SCHEMA_VERSION,
    config,
    results,
    status: results ? 'complete' : 'draft',
    createdAt: isRecord && typeof raw.createdAt === 'string' ? raw.createdAt : nowIso,
    updatedAt: nowIso,
  };
}

import type { AlgorithmId } from '../cryptography/registry';
import type { Summary } from '../statistics/descriptive';

export const STUDY_SCHEMA_VERSION = 1;

export type MetricId = 'koha' | 'gjatesia' | 'korrektesia' | 'frekuenca' | 'celesat' | 'teorike';

export const METRICS: { id: MetricId; label: string; description: string; kind: 'eksperimentale' | 'teorike' }[] = [
  { id: 'koha', label: 'Koha dhe rendimenti', description: 'Shifrimi dhe deshifrimi maten veç, me ngrohje dhe përsëritje.', kind: 'eksperimentale' },
  { id: 'korrektesia', label: 'Korrektësia e kthimit', description: 'Deshifrimi krahasohet me hyrjen e përgatitur.', kind: 'eksperimentale' },
  { id: 'gjatesia', label: 'Gjatësitë', description: 'Shkronjat hyrëse, njësitë pas përgatitjes, mbushja dhe madhësia e daljes.', kind: 'eksperimentale' },
  { id: 'frekuenca', label: 'Frekuenca dhe entropia', description: 'Histogrami i shkronjave, entropia empirike dhe indeksi i koincidencës.', kind: 'eksperimentale' },
  { id: 'celesat', label: 'Çelësat', description: 'Koha e gjenerimit të çelësit, e matur veç nga veprimi me mesazh.', kind: 'eksperimentale' },
  { id: 'teorike', label: 'Vetitë teorike', description: 'Kompleksiteti, hapësira e çelësave dhe kufizimet e njohura (nga baza e njohurive).', kind: 'teorike' },
];

export type MessageSource = 'corpus' | 'random' | 'custom' | 'exercise';

export type StructuredHypothesis =
  | { kind: 'faster'; a: AlgorithmId; b: AlgorithmId; direction: 'encrypt' | 'decrypt' }
  | { kind: 'linear'; algorithm: AlgorithmId }
  | { kind: 'frequency-preserved'; algorithm: AlgorithmId }
  | { kind: 'all-correct' };

/** Keys are stored as strings so the configuration is JSON-safe and reproducible. */
export type SerializedKey = Record<string, string>;

export interface StudyConfig {
  version: number;
  title: string;
  objective: string;
  question: string;
  hypothesisText: string;
  hypothesis: StructuredHypothesis | null;
  templateId: string | null;
  algorithms: AlgorithmId[];
  message: {
    source: MessageSource;
    /** Custom / exercise text (before normalisation). */
    text: string;
    /** Input lengths in letters A–Z. */
    lengths: number[];
    /** Seed for corpus offset / random letters / measurement order. */
    seed: number;
  };
  keys: Partial<Record<AlgorithmId, SerializedKey>>;
  repetitions: number;
  warmup: number;
  /** Minimum duration of one measured batch, in milliseconds. */
  minSampleMs: number;
  metrics: MetricId[];
}

export interface TimingResult extends Summary {
  /** Operations per measured batch (very fast operations are batched). */
  batch: number;
  /** Microseconds per operation, one value per repetition. */
  samples: number[];
  /** Input letters processed per second, from the median. */
  throughput: number;
  /** Median microseconds per input letter. */
  perLetter: number;
}

export interface LengthResult {
  /** Letters A–Z of the shared workload. */
  letters: number;
  /** Algorithm units after preparation (letters, pairs, bits, blocks). */
  units: number;
  unitLabel: string;
  paddingAdded: number;
  cipherSymbols: number;
  cipherSymbolLabel: string;
  /** UTF-8 bytes of the canonical ciphertext serialisation. */
  cipherBytes: number;
  encrypt?: TimingResult;
  decrypt?: TimingResult;
  correct: boolean;
  correctnessDetail: string;
  /** Rabin: share of blocks whose letter candidate is unique. */
  uniqueRecovery?: number;
  /** One-time key material generated for this message (Vernam). */
  keyMaterial?: string;
  /** First characters of the ciphertext, for the report. */
  cipherPreview: string;
}

export interface FrequencyResult {
  kind: 'letters' | 'symbols32' | 'values';
  labels: string[];
  plainCounts: number[];
  cipherCounts: number[];
  plainEntropy: number;
  cipherEntropy: number;
  plainIc: number;
  cipherIc: number;
  /** For numeric outputs: number of distinct ciphertext values. */
  distinctValues?: number;
  /** Sorted frequency profile equal in plaintext and ciphertext. */
  profilePreserved: boolean;
  /** Vernam: share of 1-bits in the ciphertext. */
  bitBalance?: number;
  /** Size of the alphabet the entropy refers to. */
  categories: number;
}

export interface AlgorithmResult {
  algorithm: AlgorithmId;
  key: SerializedKey;
  keyDescription: string;
  representation: string;
  notes: string[];
  lengths: LengthResult[];
  keygen?: TimingResult;
  frequency?: FrequencyResult;
  error?: string;
}

export interface Environment {
  runtime: 'browser' | 'node';
  userAgent: string;
  platform: string;
  hardwareConcurrency: number | null;
  /** Smallest observed positive difference between two timer readings (µs). */
  timerResolutionUs: number;
  crossOriginIsolated: boolean;
  appVersion: string;
}

export interface StudyResults {
  environment: Environment;
  startedAt: string;
  finishedAt: string;
  durationMs: number;
  algorithms: AlgorithmResult[];
  /** Sample messages actually used (first 120 letters each). */
  messages: { length: number; preview: string }[];
  measurementOrder: string;
}

export interface StudyRecord {
  id: string;
  version: number;
  config: StudyConfig;
  results: StudyResults | null;
  status: 'draft' | 'complete';
  createdAt: string;
  updatedAt: string;
  /** Bundled reference study shipped with the application. */
  reference?: boolean;
}

export interface ProgressEvent {
  phase: 'përgatitja' | 'kalibrimi' | 'ngrohja' | 'matja' | 'çelësat' | 'analiza';
  done: number;
  total: number;
  label: string;
}

export const APP_VERSION = '1.0.0';

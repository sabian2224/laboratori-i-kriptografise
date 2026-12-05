import type { TraceStep } from '../mathematics/trace';

export type Direction = 'encrypt' | 'decrypt';

/** Result of an explained (traced) operation in a workspace. */
export interface Outcome<T = string> {
  output: T;
  steps: TraceStep[];
  /** Normalisation, padding and convention notes that affect the result. */
  notes: string[];
  /** The input after preparation (normalised letters, padded pairs, …). */
  prepared?: string;
}

/** Provenance kinds from the Knowledge Base (p.3). */
export type ProvenanceKind = 'P' | 'E' | 'B' | 'K' | 'A' | 'T';

export const PROVENANCE_LABEL: Record<ProvenanceKind, string> = {
  P: 'Fletore e kursit',
  E: 'Pyetje provimi',
  B: 'Praktikë e rikuperuar',
  K: 'Study Kit',
  A: 'Njohuri akademike plotësuese',
  T: 'Kontroll teknik',
};

export function provenanceKind(code: string): ProvenanceKind {
  const c = code.trim().charAt(0).toUpperCase();
  return (['P', 'E', 'B', 'K', 'A', 'T'] as const).find((k) => k === c) ?? 'T';
}

/**
 * Shared vocabulary for mathematical traces ("gjurmë llogaritjeje").
 * A trace is a list of steps; each step may contain monospace lines and/or a table.
 * The UI renders traces generically, so every algorithm explains itself the same way.
 */

export type Cell = string | number | bigint;

export interface TraceTable {
  head: string[];
  rows: Cell[][];
  /** Optional caption shown under the table. */
  caption?: string;
}

export type StepTone = 'neutral' | 'check' | 'warn' | 'error';

export interface TraceStep {
  title: string;
  /** Short prose explanation in Albanian. */
  detail?: string;
  /** Monospace calculation lines. */
  lines?: string[];
  table?: TraceTable;
  tone?: StepTone;
  /** Provenance code, e.g. "P21" or "E3.3". */
  source?: string;
}

/**
 * Error raised when an input violates a mathematical precondition.
 * `evidence` carries the calculation that proves the violation (KB p.26:
 * "tregoji studentit madhësinë që shkeli kushtin dhe llogaritjen").
 */
export class MathInputError extends Error {
  readonly evidence?: string;
  readonly field?: string;
  constructor(message: string, opts: { evidence?: string; field?: string } = {}) {
    super(message);
    this.name = 'MathInputError';
    this.evidence = opts.evidence;
    this.field = opts.field;
  }
}

export function isMathInputError(e: unknown): e is MathInputError {
  return e instanceof Error && e.name === 'MathInputError';
}

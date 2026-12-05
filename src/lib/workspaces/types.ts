import type { TraceStep } from '../mathematics/trace';
import type { AlgorithmId } from '../cryptography/registry';
import type { CaesarRow } from '../cryptography/caesar';
import type { AffineRow } from '../cryptography/affine';
import type { HillRow } from '../cryptography/hill';
import type { PlayfairPair } from '../cryptography/playfair';
import type { VigenereRow } from '../cryptography/vigenere';
import type { VernamRow } from '../cryptography/vernam';
import type { Matrix2 } from '../mathematics/matrix';
import type { ModPowTrace } from '../mathematics/modpow';
import type { RabinDecryption } from '../cryptography/rabin';

export type FieldKind = 'int' | 'text' | 'bits' | 'matrix2' | 'list' | 'select' | 'textarea';

export interface FieldDef {
  name: string;
  label: string;
  kind: FieldKind;
  placeholder?: string;
  help?: string;
  options?: { value: string; label: string }[];
  /** Visible only for these operations. */
  ops?: string[];
  optional?: boolean;
  /** Visible only when another field has one of these values. */
  when?: { field: string; values: string[] };
}

export interface OperationDef {
  id: string;
  label: string;
  inputLabel: string;
  inputPlaceholder?: string;
  /** 'none' hides the main input (e.g. Shamir works from the fields). */
  inputKind: 'text' | 'bits' | 'numbers' | 'none';
}

export interface WorkspaceState {
  op: string;
  input: string;
  params: Record<string, string>;
}

export interface Exercise {
  id: string;
  title: string;
  /** Provenance code(s), e.g. "E3.3" or "P21". */
  source: string;
  description: string;
  state: WorkspaceState;
  /** Exact output the runner must produce (verified by the test-suite). */
  expected: string;
  note?: string;
}

export type Viz =
  | { kind: 'caesar'; k: number; direction: 'encrypt' | 'decrypt'; rows: CaesarRow[] }
  | { kind: 'affine'; a: number; b: number; aInv: number; direction: 'encrypt' | 'decrypt'; rows: AffineRow[] }
  | { kind: 'hill'; A: Matrix2; active: Matrix2; direction: 'encrypt' | 'decrypt'; rows: HillRow[] }
  | { kind: 'playfair'; grid: string[][]; pairs: PlayfairPair[]; direction: 'encrypt' | 'decrypt' }
  | { kind: 'vigenere'; rows: VigenereRow[]; direction: 'encrypt' | 'decrypt' }
  | { kind: 'vernam'; rows: VernamRow[]; direction: 'encrypt' | 'decrypt'; inputLabel: string; outputLabel: string }
  | { kind: 'modpow'; traces: { label: string; trace: ModPowTrace }[] }
  | { kind: 'rabin'; p: string; q: string; decryptions: RabinDecryption[] }
  | { kind: 'knapsack'; W: string[]; blocks: { C: string; T: string; bits: number[]; symbols: string }[] }
  | { kind: 'shamir'; p: number; groups: { label: string; points: { x: number; y: number }[]; secret: number }[] }
  | { kind: 'elgamal'; q: string; g: string; y: string; a?: string; rows: { P: string; k?: string; C1: string; S: string; C2: string }[] }
  | { kind: 'none' };

export interface RunResult {
  output: string;
  outputLabel: string;
  outputKind: 'text' | 'numbers' | 'bits' | 'set';
  facts: { label: string; value: string }[];
  steps: TraceStep[];
  notes: string[];
  viz: Viz;
  /** Suggested state for the reverse operation (round trip). */
  reverse?: WorkspaceState;
}

export interface WorkspaceDef {
  id: AlgorithmId;
  operations: OperationDef[];
  fields: FieldDef[];
  defaults: WorkspaceState;
  run(state: WorkspaceState): RunResult;
  /** Valid key generation (secure randomness); may depend on the current input. */
  generate(state: WorkspaceState): Record<string, string>;
  exercises: Exercise[];
}

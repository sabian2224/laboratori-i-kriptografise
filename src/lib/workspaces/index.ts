/** All workspace definitions (used by tests and the research studio; pages import single defs). */
import { affineDef, caesarDef, vigenereDef } from './defs/classical';
import { hillDef, playfairDef, vernamDef } from './defs/polygraphic';
import { elgamalDef, knapsackDef, pohligHellmanDef, rabinDef, rsaDef, shamirDef } from './defs/numeric';
import type { AlgorithmId } from '../cryptography/registry';
import type { WorkspaceDef } from './types';

export const WORKSPACES: Record<AlgorithmId, WorkspaceDef> = {
  cezar: caesarDef,
  afine: affineDef,
  hill: hillDef,
  playfair: playfairDef,
  vigenere: vigenereDef,
  vernam: vernamDef,
  'pohlig-hellman': pohligHellmanDef,
  rsa: rsaDef,
  rabin: rabinDef,
  canta: knapsackDef,
  shamir: shamirDef,
  elgamal: elgamalDef,
};

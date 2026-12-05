/**
 * Every academic exercise shown in the workspaces must produce its documented result,
 * and every generated key must be valid (the runner must accept it and round-trip).
 */
import { describe, expect, it } from 'vitest';
import { WORKSPACES } from '@/lib/workspaces';
import { ALGORITHM_IDS } from '@/lib/cryptography/registry';

describe('ushtrimet akademike në hapësirat e punës', () => {
  for (const id of ALGORITHM_IDS) {
    const def = WORKSPACES[id];
    for (const ex of def.exercises) {
      it(`${id} · ${ex.source} · ${ex.title}`, () => {
        expect(def.run(ex.state).output).toBe(ex.expected);
      });
    }
    it(`${id}: gjendja fillestare ekzekutohet pa gabim`, () => {
      expect(() => def.run(def.defaults)).not.toThrow();
    });
  }
});

describe('gjenerimi i çelësave të vlefshëm', () => {
  for (const id of ALGORITHM_IDS) {
    it(`${id}: 20 çelësa të gjeneruar pranohen dhe kthehen`, () => {
      const def = WORKSPACES[id];
      for (let i = 0; i < 20; i++) {
        const base = def.defaults;
        let state = { ...base, op: def.operations[0].id, params: { ...base.params } };
        if (id === 'shamir') state = { ...state, op: 'create', params: { ...state.params, t: '3', xs: '1, 2, 3, 4' } };
        if (id === 'rabin' || id === 'pohlig-hellman' || id === 'rsa' || id === 'elgamal') state = { ...state, op: 'encrypt', input: 'ROMA', params: { ...state.params, mode: 'text' } };
        if (id === 'canta') state = { ...state, op: 'encrypt', input: 'ROMA!' };
        if (id === 'vernam') state = { ...state, op: 'encrypt', input: 'ROMA', params: { ...state.params, format: 'text' } };
        if (['cezar', 'afine', 'hill', 'playfair', 'vigenere'].includes(id)) state = { ...state, op: 'encrypt', input: 'KRIPTOGRAFIA' };
        state.params = { ...state.params, ...def.generate(state) };
        const r = def.run(state);
        expect(r.output.length).toBeGreaterThan(0);
        if (r.reverse) {
          const back = def.run(r.reverse);
          if (id === 'rabin') continue;
          if (id === 'shamir') {
            expect(back.output).toContain(`s₁ = `);
            continue;
          }
          const norm = (x: string) => x.replace(/\s/g, '');
          const expectedBack: Record<string, string> = {
            cezar: 'KRIPTOGRAFIA', afine: 'KRIPTOGRAFIA', vigenere: 'KRIPTOGRAFIA', hill: 'KRIPTOGRAFIA', playfair: 'KRIPTOGRAFIA',
            vernam: '10001011100110000000', canta: 'ROMA!', 'pohlig-hellman': '17,14,12,0', rsa: '17,14,12,0', elgamal: '18,15,13,1',
          };
          expect(norm(back.output)).toBe(expectedBack[id]);
        }
      }
    });
  }
});

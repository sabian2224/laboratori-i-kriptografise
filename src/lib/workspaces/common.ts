import type { OperationDef } from './types';

export const ENCRYPT_DECRYPT: OperationDef[] = [
  { id: 'encrypt', label: 'Shifro', inputLabel: 'Teksti i hapur', inputKind: 'text', inputPlaceholder: 'Shkruaj mesazhin…' },
  { id: 'decrypt', label: 'Deshifro', inputLabel: 'Teksti i shifruar', inputKind: 'text', inputPlaceholder: 'Shkruaj tekstin e shifruar…' },
];

export const NUMERIC_OPS: OperationDef[] = [
  { id: 'encrypt', label: 'Shifro', inputLabel: 'Mesazhi (tekst ose numra)', inputKind: 'text', inputPlaceholder: 'p.sh. PO ose 15, 14' },
  { id: 'decrypt', label: 'Deshifro', inputLabel: 'Teksti i shifruar (numra)', inputKind: 'numbers', inputPlaceholder: 'p.sh. 23, 19' },
];

export const FORMAT_FIELD = {
  name: 'format',
  label: 'Formatimi',
  kind: 'select' as const,
  options: [
    { value: 'keep', label: 'Ruaj hapësirat dhe pikësimin' },
    { value: 'strip', label: 'Vetëm shkronjat A–Z' },
  ],
};

export const opposite = (op: string) => (op === 'encrypt' ? 'decrypt' : 'encrypt');

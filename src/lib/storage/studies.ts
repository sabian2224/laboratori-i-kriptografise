/**
 * Local persistence of studies in IndexedDB ("Studimet e mia").
 * Nothing leaves the browser; clearing site data deletes the studies.
 */
import type { StudyRecord } from '../research/types';
import { validateImport } from './validate';

const DB_NAME = 'laboratori-i-kriptografise';
const STORE = 'studime';
const DB_VERSION = 1;

let dbPromise: Promise<IDBDatabase> | null = null;

export function storageAvailable(): boolean {
  return typeof indexedDB !== 'undefined';
}

function open(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (!storageAvailable()) {
      reject(new Error('Ky shfletues nuk lejon ruajtjen lokale (IndexedDB).'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const s = db.createObjectStore(STORE, { keyPath: 'id' });
        s.createIndex('updatedAt', 'updatedAt');
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbPromise = null;
      reject(req.error ?? new Error('IndexedDB nuk u hap.'));
    };
  });
  return dbPromise;
}

function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return open().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const t = db.transaction(STORE, mode);
        const req = fn(t.objectStore(STORE));
        let value: T;
        req.onsuccess = () => {
          value = req.result;
        };
        t.oncomplete = () => resolve(value);
        t.onerror = () => reject(t.error ?? req.error);
        t.onabort = () => reject(t.error ?? new Error('Transaksioni u ndërpre.'));
      }),
  );
}

export function newId(): string {
  const c: Crypto = globalThis.crypto;
  if (typeof c.randomUUID === 'function') return c.randomUUID();
  const b = new Uint8Array(16);
  c.getRandomValues(b);
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export async function listStudies(): Promise<StudyRecord[]> {
  const all = await tx<StudyRecord[]>('readonly', (s) => s.getAll() as IDBRequest<StudyRecord[]>);
  return all.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getStudy(id: string): Promise<StudyRecord | undefined> {
  return tx<StudyRecord | undefined>('readonly', (s) => s.get(id) as IDBRequest<StudyRecord | undefined>);
}

export async function saveStudy(record: StudyRecord): Promise<StudyRecord> {
  const r = { ...record, updatedAt: new Date().toISOString() };
  await tx('readwrite', (s) => s.put(r));
  return r;
}

export async function deleteStudy(id: string): Promise<void> {
  await tx('readwrite', (s) => s.delete(id));
}

export async function renameStudy(id: string, title: string): Promise<StudyRecord> {
  const r = await getStudy(id);
  if (!r) throw new Error('Studimi nuk u gjet.');
  return saveStudy({ ...r, config: { ...r.config, title: title.trim() || r.config.title } });
}

/** Copies a study (configuration and results) under a new id. */
export async function duplicateStudy(id: string): Promise<StudyRecord> {
  const r = await getStudy(id);
  if (!r) throw new Error('Studimi nuk u gjet.');
  const nowIso = new Date().toISOString();
  const copy: StudyRecord = {
    ...structuredClone(r),
    id: newId(),
    reference: undefined,
    config: { ...structuredClone(r.config), title: `${r.config.title} (kopje)` },
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  return saveStudy(copy);
}

/** Parses and stores an exported study file. */
export async function importStudy(json: string): Promise<StudyRecord> {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    throw new Error('Skedari nuk është JSON i vlefshëm.');
  }
  const rec = validateImport(raw, newId(), new Date().toISOString());
  return saveStudy(rec);
}

/** Test helper: resets the cached connection. */
export function _resetConnection(): void {
  dbPromise = null;
}

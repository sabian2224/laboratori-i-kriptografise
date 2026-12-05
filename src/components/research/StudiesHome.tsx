/** “Studimet e mia”: locally stored studies with open / rename / duplicate / repeat / delete / import / export. */
import { Copy, FileJson, FolderOpen, HardDrive, Pencil, RefreshCw, Trash2, Upload } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ALGORITHMS } from '@/lib/cryptography/registry';
import { dateTime } from '@/lib/research/format';
import type { StudyRecord } from '@/lib/research/types';
import { download, fileSlug, studyJson } from '@/lib/reports/export';
import { deleteStudy, duplicateStudy, importStudy, listStudies, renameStudy, storageAvailable } from '@/lib/storage/studies';
import { Alert } from '../ui/primitives';

export default function StudiesHome() {
  const [studies, setStudies] = useState<StudyRecord[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [name, setName] = useState('');
  const file = useRef<HTMLInputElement>(null);

  const refresh = () =>
    listStudies()
      .then(setStudies)
      .catch((e) => {
        setError(e instanceof Error ? e.message : String(e));
        setStudies([]);
      });

  useEffect(() => {
    if (!storageAvailable()) {
      setError('Ky shfletues nuk lejon ruajtjen lokale (IndexedDB). Studimet mund të eksportohen, por nuk ruhen.');
      setStudies([]);
      return;
    }
    refresh();
  }, []);

  const act = async (fn: () => Promise<unknown>, ok?: string) => {
    setError(null);
    try {
      await fn();
      if (ok) setMessage(ok);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Studimet e mia</h2>
        <div className="flex gap-2">
          <input
            ref={file}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f) await act(async () => importStudy(await f.text()), `U importua “${f.name}”.`);
            }}
          />
          <button type="button" className="btn btn-sm" onClick={() => file.current?.click()}>
            <Upload aria-hidden="true" /> Importo JSON
          </button>
        </div>
      </div>

      <div className="alert alert-info">
        <HardDrive aria-hidden="true" />
        <p className="text-muted">Studimet ruhen vetëm në këtë shfletues dhe në këtë pajisje (IndexedDB). Nuk dërgohen askund. Fshirja e të dhënave të faqes i fshin; eksporto JSON për t’i ruajtur ose për t’i hapur në një pajisje tjetër.</p>
      </div>

      {error && <Alert kind="error">{error}</Alert>}
      {message && <Alert kind="ok">{message}</Alert>}

      {studies === null ? (
        <div className="space-y-2">
          <div className="skeleton h-16" />
          <div className="skeleton h-16" />
        </div>
      ) : studies.length === 0 ? (
        <div className="card p-8 text-center">
          <p className="text-sm text-muted">Nuk ke ende studime të ruajtura.</p>
          <a href="/studime/krijo/" className="btn btn-primary mt-4">
            Krijo studimin e parë
          </a>
        </div>
      ) : (
        <ul className="space-y-2">
          {studies.map((s) => (
            <li key={s.id} className="card flex flex-wrap items-center gap-x-4 gap-y-3 p-4">
              <div className="min-w-0 flex-1">
                {renaming === s.id ? (
                  <form
                    className="flex gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      setRenaming(null);
                      act(() => renameStudy(s.id, name));
                    }}
                  >
                    <input className="input h-8 min-h-0 py-1" value={name} onChange={(e) => setName(e.target.value)} autoFocus aria-label="Titulli i ri" />
                    <button type="submit" className="btn btn-sm">
                      Ruaj
                    </button>
                    <button type="button" className="btn btn-sm btn-ghost" onClick={() => setRenaming(null)}>
                      Anulo
                    </button>
                  </form>
                ) : (
                  <a href={s.status === 'complete' ? `/studime/studim/?id=${s.id}` : `/studime/krijo/?id=${s.id}`} className="text-sm font-medium hover:underline">
                    {s.config.title || 'Studim pa titull'}
                  </a>
                )}
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                  <span className={`chip ${s.status === 'complete' ? 'chip-ok' : 'chip-warn'}`}>{s.status === 'complete' ? 'i përfunduar' : 'draft'}</span>
                  <span>{dateTime(s.updatedAt)}</span>
                  <span>·</span>
                  <span className="truncate">{s.config.algorithms.map((a) => ALGORITHMS[a].name).join(', ')}</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-1">
                <a className="btn btn-sm btn-ghost" href={s.status === 'complete' ? `/studime/studim/?id=${s.id}` : `/studime/krijo/?id=${s.id}`}>
                  <FolderOpen aria-hidden="true" /> Hap
                </a>
                <button
                  type="button"
                  className="btn btn-sm btn-ghost btn-icon"
                  title="Riemërto"
                  aria-label="Riemërto"
                  onClick={() => {
                    setRenaming(s.id);
                    setName(s.config.title);
                  }}
                >
                  <Pencil aria-hidden="true" />
                </button>
                <button type="button" className="btn btn-sm btn-ghost btn-icon" title="Dyfisho" aria-label="Dyfisho" onClick={() => act(() => duplicateStudy(s.id), 'Studimi u dyfishua.')}>
                  <Copy aria-hidden="true" />
                </button>
                {s.status === 'complete' && (
                  <a className="btn btn-sm btn-ghost btn-icon" title="Përsërit me të njëjtin konfigurim" aria-label="Përsërit" href={`/studime/krijo/?id=${s.id}&perserit=1`}>
                    <RefreshCw aria-hidden="true" />
                  </a>
                )}
                <button type="button" className="btn btn-sm btn-ghost btn-icon" title="Eksporto JSON" aria-label="Eksporto JSON" onClick={() => download(`${fileSlug(s.config.title)}.json`, studyJson(s), 'application/json')}>
                  <FileJson aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-ghost btn-icon btn-danger"
                  title="Fshi"
                  aria-label="Fshi"
                  onClick={() => {
                    if (confirm(`Të fshihet “${s.config.title}”? Ky veprim nuk kthehet.`)) act(() => deleteStudy(s.id), 'Studimi u fshi.');
                  }}
                >
                  <Trash2 aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

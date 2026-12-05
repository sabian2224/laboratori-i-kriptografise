/** Small React UI primitives shared by the islands. */
import katex from 'katex';
import { AlertTriangle, Check, ChevronRight, CircleAlert, CircleCheck, Copy, Info } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

export function TeX({ tex, display = false, className = '' }: { tex: string; display?: boolean; className?: string }) {
  const html = useMemo(() => katex.renderToString(tex, { displayMode: display, throwOnError: false, strict: false }), [tex, display]);
  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}

export function CopyButton({ text, label = 'Kopjo', className = '' }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false);
  const t = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(t.current), []);
  return (
    <button
      type="button"
      className={`btn btn-sm btn-ghost ${className}`}
      disabled={!text}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
        } catch {
          return;
        }
        setDone(true);
        window.clearTimeout(t.current);
        t.current = window.setTimeout(() => setDone(false), 1400);
      }}
      aria-label={label}
    >
      {done ? <Check className="text-ok" /> : <Copy />}
      <span>{done ? 'U kopjua' : label}</span>
    </button>
  );
}

type AlertKind = 'info' | 'warn' | 'error' | 'ok';
const ALERT_ICON: Record<AlertKind, typeof Info> = { info: Info, warn: AlertTriangle, error: CircleAlert, ok: CircleCheck };

export function Alert({ kind = 'info', title, children, className = '' }: { kind?: AlertKind; title?: string; children?: ReactNode; className?: string }) {
  const Icon = ALERT_ICON[kind];
  return (
    <div className={`alert alert-${kind} ${className}`} role={kind === 'error' ? 'alert' : undefined}>
      <Icon aria-hidden="true" />
      <div className="min-w-0">
        {title && <p className="font-medium text-fg">{title}</p>}
        {children && <div className={title ? 'mt-0.5 text-muted' : 'text-fg/90'}>{children}</div>}
      </div>
    </div>
  );
}

export function Disclosure({
  title,
  meta,
  children,
  defaultOpen = false,
  className = '',
}: {
  title: ReactNode;
  meta?: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
  className?: string;
}) {
  return (
    <details className={`disclosure card ${className}`} open={defaultOpen}>
      <summary className="px-4 py-3">
        <ChevronRight className="chev h-4 w-4 text-muted" aria-hidden="true" />
        <span className="text-sm font-medium">{title}</span>
        {meta && <span className="ml-auto text-xs text-muted">{meta}</span>}
      </summary>
      <div className="border-t border-line px-4 py-4">{children}</div>
    </details>
  );
}

export function SourceChip({ code }: { code: string }) {
  const kind = code.trim()[0];
  const cls = kind === 'E' ? 'chip-accent' : kind === 'P' ? 'chip-data' : '';
  return <span className={`chip chip-mono ${cls}`}>{code}</span>;
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Reads the current theme and follows changes (used by charts). */
export function useTheme(): 'dark' | 'light' {
  const [t, setT] = useState<'dark' | 'light'>('dark');
  useEffect(() => {
    const read = () => setT(document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');
    read();
    window.addEventListener('lk-theme', read);
    return () => window.removeEventListener('lk-theme', read);
  }, []);
  return t;
}

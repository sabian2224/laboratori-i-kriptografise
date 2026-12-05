/** Markdown rendering of a study report (used for the reference study and the docs). */
import { ALGORITHMS } from '../cryptography/registry';
import { buildReport } from '../research/conclusions';
import { dateTime, duration, num, pct, rate } from '../research/format';
import type { StudyRecord } from '../research/types';

const esc = (s: string) => s.replace(/\|/g, '\\|').replace(/\n/g, ' ');

function table(head: string[], rows: (string | number)[][]): string {
  return [`| ${head.join(' | ')} |`, `| ${head.map(() => '---').join(' | ')} |`, ...rows.map((r) => `| ${r.map((c) => esc(String(c))).join(' | ')} |`)].join('\n');
}

export function reportMarkdown(rec: StudyRecord): string {
  const { config, results } = rec;
  if (!results) return `# ${config.title}\n\nStudimi nuk ka rezultate.\n`;
  const r = buildReport(config, results);
  const out: string[] = [];
  out.push(`# ${r.title}`, '', `*Laboratori i Kriptografisë · raport studimi · ${dateTime(results.finishedAt)}*`, '');
  out.push('## 1. Qëllimi', '', r.objective || '—', '');
  out.push('## 2. Pyetja kërkimore', '', r.question || '—', '');
  out.push('## 3. Hipoteza', '');
  if (r.hypothesis) out.push(r.hypothesis.text, '', `**Vlerësimi: ${r.hypothesis.verdict}.** ${r.hypothesis.reason}`, '');
  else out.push('Studimi nuk formuloi hipotezë; është përshkrues.', '');
  out.push('## 4. Metodologjia', '', ...r.methodology.map((m) => `- ${m}`), '');
  out.push(
    '## 5. Algoritmet',
    '',
    table(
      ['Algoritmi', 'Statusi në kurs', 'Burimet', 'Çelësi', 'Përfaqësimi'],
      r.algorithms.map((a) => [a.name, a.coverage, a.sources, `\`${a.key}\``, a.representation]),
    ),
    '',
  );
  out.push('## 6. Parametrat', '', table(['Parametri', 'Vlera'], r.parameters.map((p) => [p.label, p.value])), '');
  out.push('## 7. Rezultatet', '');
  const ok = results.algorithms.filter((a) => !a.error);
  if (config.metrics.includes('koha')) {
    out.push(
      '### Koha (mediana dhe IQR për veprim)',
      '',
      table(
        ['Algoritmi', 'Shkronja', 'Shifrimi', 'IQR', 'Deshifrimi', 'IQR', 'µs/shkronjë (shifrim)', 'Rendimenti', 'Paketa'],
        ok.flatMap((a) =>
          a.lengths.map((l) => [
            ALGORITHMS[a.algorithm].name,
            l.letters,
            l.encrypt ? duration(l.encrypt.median) : '—',
            l.encrypt ? `${duration(l.encrypt.q1)}–${duration(l.encrypt.q3)}` : '—',
            l.decrypt ? duration(l.decrypt.median) : '—',
            l.decrypt ? `${duration(l.decrypt.q1)}–${duration(l.decrypt.q3)}` : '—',
            l.encrypt ? num(l.encrypt.perLetter, 4) : '—',
            l.encrypt ? rate(l.encrypt.throughput) : '—',
            l.encrypt ? l.encrypt.batch : '—',
          ]),
        ),
      ),
      '',
    );
  }
  out.push(
    '### Korrektësia dhe gjatësitë (mesazhi më i gjatë)',
    '',
    table(
      ['Algoritmi', 'Kthim i saktë', 'Njësi', 'Mbushje', 'Dalja', 'Bajtë', 'Shënim'],
      ok.map((a) => {
        const l = a.lengths[a.lengths.length - 1];
        return [
          ALGORITHMS[a.algorithm].name,
          a.lengths.every((x) => x.correct) ? 'po' : 'jo',
          `${l.units} ${l.unitLabel}`,
          l.paddingAdded,
          `${l.cipherSymbols} ${l.cipherSymbolLabel}`,
          l.cipherBytes,
          l.uniqueRecovery !== undefined ? `kandidat unik: ${pct(l.uniqueRecovery)}` : '',
        ];
      }),
    ),
    '',
  );
  const freq = ok.filter((a) => a.frequency);
  if (freq.length) {
    out.push(
      '### Frekuenca',
      '',
      table(
        ['Algoritmi', 'IC hapur → shifruar', 'Entropia (bit)', 'Profili'],
        freq.map((a) => {
          const f = a.frequency!;
          return [
            ALGORITHMS[a.algorithm].name,
            `${num(f.plainIc, 4)} → ${num(f.cipherIc, 4)}`,
            `${num(f.plainEntropy, 3)} → ${num(f.cipherEntropy, 3)}`,
            f.kind === 'symbols32' ? `bitë 1: ${pct(f.bitBalance ?? 0)}` : f.profilePreserved ? 'ruhet' : 'ndryshon',
          ];
        }),
      ),
      '',
    );
  }
  const kg = ok.filter((a) => a.keygen);
  if (kg.length) out.push('### Gjenerimi i çelësit', '', table(['Algoritmi', 'Mediana', 'IQR'], kg.map((a) => [ALGORITHMS[a.algorithm].name, duration(a.keygen!.median), `${duration(a.keygen!.q1)}–${duration(a.keygen!.q3)}`])), '');
  if (r.theory.length) out.push('### Vetitë teorike (jo të matura)', '', table(['Algoritmi', 'Kompleksiteti', 'Hapësira e çelësave', 'Veti ose kufizim'], r.theory.map((t) => [t.name, t.complexity, t.keyspace, t.limitation])), '');
  out.push('## 8. Analiza krahasuese', '', ...r.comparative.map((c) => `- *[${c.basis}]* ${c.text}`), '');
  out.push('## 9. Kufizimet', '', ...r.limitations.map((l) => `- ${l}`), '');
  out.push('## 10. Konkluzionet', '', ...r.conclusions.map((c) => `- ${c}`), '');
  return out.join('\n');
}

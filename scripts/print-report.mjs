/**
 * Prints the reference study report to PDF with a headless Chromium browser (Edge or Chrome).
 * Requires a prior `npm run build`. Starts `astro preview`, prints, then stops the server.
 *
 *   npm run study:pdf  →  research/referenca/report.pdf
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(root, 'research/referenca/report.pdf');
const port = 4321; // astro allows one preview server per project; an existing one is reused

const candidates = [
  process.env.CHROME_PATH,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);
const browser = candidates.find((p) => existsSync(p));
if (!browser) {
  console.error('Nuk u gjet Edge ose Chrome. Vendos CHROME_PATH.');
  process.exit(1);
}
if (!existsSync(resolve(root, 'dist/index.html'))) {
  console.error('Mungon dist/. Ekzekuto më parë: npm run build');
  process.exit(1);
}

const server = spawn(process.execPath, [resolve(root, 'node_modules/astro/bin/astro.mjs'), 'preview', '--port', String(port)], { cwd: root, stdio: 'ignore' });
const stop = () => server.kill();
process.on('exit', stop);

async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://localhost:${port}/`);
      if (r.ok) return;
    } catch {
      /* not ready */
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('Serveri i parapamjes nuk u nis.');
}

await waitForServer();
const url = `http://localhost:${port}/studime/raport/?shembull=referenca`;
const res = spawnSync(
  browser,
  ['--headless=new', '--disable-gpu', '--no-pdf-header-footer', '--run-all-compositor-stages-before-draw', '--virtual-time-budget=15000', `--print-to-pdf=${out}`, url],
  { stdio: 'inherit' },
);
stop();
if (res.status !== 0 || !existsSync(out)) {
  console.error('Printimi dështoi.');
  process.exit(1);
}
console.log(`U shkrua ${out}`);

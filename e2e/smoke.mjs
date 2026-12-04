// Bot di fumo (Gate 2): apre il gioco nel Chromium headless, controlla zero errori in console
// e zero richieste fallite (P1), naviga il titolo solo da tastiera (P7), apre impostazioni e
// riconoscimenti, salva le schermate. Uso: node e2e/smoke.mjs [cartella_schermate]

import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { startServer } from '../tools/serve.mjs';

// Playwright è preinstallato nell'ambiente (risolto via NODE_PATH, che gli import ES ignorano).
const { chromium } = createRequire(import.meta.url)('playwright');

const outDir = process.argv[2] ?? 'e2e/out';
mkdirSync(outDir, { recursive: true });

const server = await startServer(0);
const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });

const problems = [];
// Chromium headless legge ogni canvas WebGL verso il compositore software e il driver lo segnala
// (quattro volte per contesto): non è un errore del gioco. Il filtro riconosce solo quel messaggio,
// lo conta e ne stampa il numero (prove in docs/gate2/evidence/render/avviso_driver/).
const AVVISO_DRIVER = /^\[\.WebGL-0x[0-9a-f]+\]\s?GL Driver Message \(OpenGL, Performance, [^)]*\): GPU stall due to ReadPixels( \(this message will no longer repeat\))?$/;
let avvisiDriver = 0;
page.on('console', (m) => {
  if (m.type() !== 'error' && m.type() !== 'warning') return;
  if (m.type() === 'warning' && AVVISO_DRIVER.test(m.text())) { avvisiDriver++; return; }
  problems.push(`console.${m.type()}: ${m.text()}`);
});
page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
page.on('requestfailed', (r) => problems.push(`requestfailed: ${r.url()} ${r.failure()?.errorText}`));
page.on('response', (r) => { if (r.status() >= 400) problems.push(`HTTP ${r.status()}: ${r.url()}`); });

const checks = [];
const check = (name, ok, detail = '') => { checks.push({ name, ok, detail }); };

await page.goto(`${base}?bot=1`);
await page.waitForFunction(() => window.__SF__?.scene() === 'titolo' && !window.__SF__.busy());
await page.waitForFunction(() => document.fonts.status === 'loaded');
check('il titolo è la prima scena', true);
await page.screenshot({ path: `${outDir}/titolo.png` });

// Tastiera: il focus parte dal primo pulsante abilitato; frecce giù e su lo spostano.
const focused = () => page.evaluate(() => document.activeElement?.textContent?.trim());
const f0 = await focused();
check('focus iniziale su un pulsante del menu', /Nuova partita|Continua/.test(f0 ?? ''), f0);
await page.keyboard.press('ArrowDown');
const f1 = await focused();
await page.keyboard.press('ArrowUp');
const f2 = await focused();
check('le frecce spostano il focus nel menu', f1 !== f0 && f2 === f0, `${f0} → ${f1} → ${f2}`);

// Impostazioni da tastiera: apri, cambia «Meno lampi», chiudi con Esc; il valore resta salvato.
while (!/Impostazioni/.test((await focused()) ?? '')) await page.keyboard.press('ArrowDown');
await page.keyboard.press('Enter');
await page.waitForSelector('[role=dialog]');
await page.screenshot({ path: `${outDir}/impostazioni.png` });
await page.locator('#imp-reduceFlash').check();
await page.keyboard.press('Escape');
await page.waitForSelector('[role=dialog]', { state: 'detached' });
const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('solaris-fracta/settings')).reduceFlash);
check('le impostazioni si salvano', saved === true);
check('chiusa la finestra, il focus torna al pulsante', /Impostazioni/.test((await focused()) ?? ''));

// Riconoscimenti generati dai metadati.
await page.keyboard.press('ArrowDown');
await page.keyboard.press('Enter');
await page.waitForSelector('.crediti dt');
const voci = await page.locator('.crediti dt').count();
check('i riconoscimenti elencano le voci di provenienza', voci >= 6, `${voci} voci`);
await page.screenshot({ path: `${outDir}/riconoscimenti.png` });
await page.keyboard.press('Escape');

const perf = await page.evaluate(() => window.__SF__.perf());
check('il ciclo gira', perf.count > 10, JSON.stringify(perf));
check('nessun errore in console né richiesta fallita (P1)', problems.length === 0, problems.length ? problems.join(' | ') : `${avvisiDriver} avvisi del driver GL ignorati (GPU stall due to ReadPixels)`);

await browser.close();
server.close();

let fail = 0;
for (const c of checks) {
  if (!c.ok) fail++;
  console.log(`${c.ok ? 'PASS' : 'FAIL'}  ${c.name}${c.detail ? `  (${c.detail})` : ''}`);
}
process.exit(fail ? 1 : 0);

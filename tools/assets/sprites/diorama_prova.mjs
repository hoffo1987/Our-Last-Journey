// Prova delle texture e degli atlanti in three.js (Chromium headless, WebGL software).
// Apre tools/assets/sprites/diorama_prova.html dal server statico del repository, aspetta il
// primo fotogramma e salva docs/gate2/evidence/sprites/diorama_prova.png. Esce con 1 se ci sono
// errori in console o richieste fallite. Nessuna misura di prestazioni: il rendering è software.
// Uso: node tools/assets/sprites/diorama_prova.mjs

import { createRequire } from 'node:module';
import { startServer } from '../../serve.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const server = await startServer(0);
const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
const problems = [];
// Il driver GL software avvisa dello stallo di ReadPixels causato dalla schermata stessa: non è un errore della pagina.
const rumore = (t) => /GPU stall due to ReadPixels/.test(t);
page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !rumore(m.text())) problems.push(`console.${m.type()}: ${m.text()}`); });
page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
page.on('requestfailed', (r) => problems.push(`requestfailed: ${r.url()}`));
page.on('response', (r) => { if (r.status() >= 400) problems.push(`HTTP ${r.status()}: ${r.url()}`); });
await page.goto(`${base}tools/assets/sprites/diorama_prova.html`);
const info = await page.waitForFunction(() => window.__pronto, null, { timeout: 60000 }).then((h) => h.jsonValue());
await page.screenshot({ path: 'docs/gate2/evidence/sprites/diorama_prova.png' });
await browser.close();
server.close();
console.log(JSON.stringify({ ...info, problems }));
process.exit(problems.length ? 1 : 0);

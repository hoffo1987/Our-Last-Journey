// Bot della fotosensibilità (TARGET P5, WCAG 2.3.1): riproduce nel gioco vero ogni effetto del
// renderer e le combinazioni che la battaglia può produrre, cattura ogni fotogramma a 60 fps
// alla risoluzione del gioco e lo passa all'analisi pixel per pixel di tools/lampi/analisi.mjs.
// Ogni scenario gira due volte: con «Meno lampi» spento e acceso. Prima di ogni uso esegue i
// sette vettori di prova di TARGET; se uno non dà l'esito atteso, si ferma.
//
// Uso: node e2e/p5.mjs [cartella] [--risoluzione=1280x720] [--solo=nome,nome] [--mappe=cartella]
// Scrive <cartella>/p5.json. Il tempo avanza a passi fissi di 1/60 s e il caso degli effetti ha
// un seme: due esecuzioni danno gli stessi fotogrammi.

import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { startServer } from '../tools/serve.mjs';
import { provaVettori } from '../tools/lampi/analisi.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');

const args = process.argv.slice(2);
const outDir = args.find((a) => !a.startsWith('--')) ?? 'docs/gate2/evidence/render';
const [W, H] = (args.find((a) => a.startsWith('--risoluzione='))?.slice(14) ?? '1280x720').split('x').map(Number);
const solo = args.find((a) => a.startsWith('--solo='))?.slice(7).split(',') ?? null;
const mappe = args.find((a) => a.startsWith('--mappe='))?.slice(8) ?? null; // cartella dove salvare le mappe dei pixel marcati
mkdirSync(outDir, { recursive: true });
if (mappe) mkdirSync(mappe, { recursive: true });

// — Vettori di prova —
const vettori = provaVettori();
for (const r of vettori.righe) console.log(`${r.ok ? 'PASS' : 'FAIL'}  vettore: ${r.nome}`);
if (!vettori.ok) { console.error('I vettori di prova non danno l’esito atteso: lo strumento non si usa.'); process.exit(2); }

const NEMICI = [{ id: 'e1', sprite: 'sordina' }, { id: 'e2', sprite: 'sordina_grave' }, { id: 'e3', sprite: 'sordina_prima' }, { id: 'e4', sprite: 'campanaro' }];

// Scenari: eventi a tempo (secondi). fx = effetto del renderer; ev = evento `combat:*` del motore;
// lut = cambio di tabella; caduta = NOVE dal campanile. `poi` rimette la scena com'era.
const colpi = (n, su, passo, da = 0, forte = true) => Array.from({ length: n }, (_, k) => ({ t: da + k * passo, fx: 'colpo', opts: { su, forte, elemento: ['fire', 'ice', 'thunder'][k % 3] } }));
const ELEMENTI = ['fire', 'ice', 'thunder', 'light', 'physical'];
const RAFFICA_SFASATA = (critici) => ['e1', 'e2', 'e3', 'e4'].flatMap((targetId, j) => Array.from({ length: 15 }, (_, k) => ({ t: 0.1 + j * 0.11 + k / 5, ev: 'damage', carico: { targetId, element: critici ? ELEMENTI[k % 5] : 'physical', crit: critici && k % 2 === 0, amount: 30 } })));
const EROI_COLPITI = ['kaelen', 'lyra', 'nove'].flatMap((targetId, j) => Array.from({ length: 9 }, (_, k) => ({ t: 0.15 + j * 0.07 + k / 3, ev: 'damage', carico: { targetId, element: 'physical', crit: k === 4, amount: 25 } })));
const DUE_INFRANTI = [{ t: 0.6, ev: 'infranto', carico: { targetId: 'e1' } }, { t: 1.7, ev: 'infranto', carico: { targetId: 'e3' } }];
const RIPRESA = [{ ev: 'resonance_restored', carico: { targetId: 'e1' } }, { ev: 'resonance_restored', carico: { targetId: 'e3' } }];
const SCENARI = [
  { nome: 'colpo', secondi: 1.5, eventi: [{ t: 0.1, fx: 'colpo', opts: { su: 'e2' } }] },
  { nome: 'colpo forte (critico, fuoco)', secondi: 1.5, eventi: [{ t: 0.1, ev: 'damage', carico: { targetId: 'e2', element: 'fire', crit: true, amount: 40 } }] },
  { nome: 'infranto', secondi: 2.2, eventi: [{ t: 0.1, fx: 'infranto', opts: { su: 'e2' } }] },
  { nome: 'cadenza', secondi: 3.4, eventi: [{ t: 0.1, fx: 'cadenza', opts: {} }] },
  { nome: 'sfiato', secondi: 2.6, eventi: [{ t: 0.1, fx: 'sfiato', opts: { su: 'nove' } }] },
  { nome: 'eclissi: Ombra, Totalità, dissoluzione', secondi: 7.6, eventi: [{ t: 0.1, fx: 'eclissi:1' }, { t: 1.4, fx: 'eclissi:2' }, { t: 2.8, fx: 'eclissi:3' }, { t: 4.8, fx: 'eclissi:0' }] },
  { nome: 'cambio di LUT (atto1 → atto2 → atto3)', secondi: 4.5, eventi: [{ t: 0.1, lut: 'atto2', ms: 1200 }, { t: 2, lut: 'atto3', ms: 1200 }], poi: [{ lut: 'atto1', ms: 0 }] },
  { nome: 'caduta di NOVE dal campanile', secondi: 3.5, eventi: [{ t: 0.1, caduta: 'nove' }] },
  { nome: 'nemico sconfitto (caduta e dissolvenza)', secondi: 3, eventi: [{ t: 0.1, ev: 'ko', carico: { unitId: 'e3', side: 'enemy' } }], poi: [{ rientra: NEMICI[2] }] },
  { nome: 'infranto ×3 in un secondo', secondi: 3, eventi: [{ t: 0.1, fx: 'infranto', opts: { su: 'e1' } }, { t: 0.43, fx: 'infranto', opts: { su: 'e2' } }, { t: 0.76, fx: 'infranto', opts: { su: 'e3' } }] },
  { nome: 'cadenza + infranto ×2', secondi: 3.6, eventi: [{ t: 0.1, fx: 'cadenza', opts: {} }, { t: 0.6, fx: 'infranto', opts: { su: 'e1' } }, { t: 1.3, fx: 'infranto', opts: { su: 'e2' } }] },
  { nome: 'colpo forte ×8 in un secondo sullo stesso bersaglio', secondi: 2.6, eventi: colpi(8, 'e2', 0.125, 0.1) },
  { nome: 'attacco ad area: colpo e infranto su tre nemici insieme', secondi: 2.4, eventi: ['e1', 'e2', 'e3'].flatMap((su) => [{ t: 0.1, fx: 'colpo', opts: { su, forte: true } }, { t: 0.1, fx: 'infranto', opts: { su } }]) },
  { nome: 'turno pieno dal motore: critico, infranto, cadenza, sfiato, eclissi, tre colpi', secondi: 5,
    eventi: [
      { t: 0.1, ev: 'damage', carico: { targetId: 'e4', element: 'thunder', crit: true } }, { t: 0.2, ev: 'infranto', carico: { targetId: 'e4' } },
      { t: 0.7, ev: 'cadenza', carico: {} }, { t: 0.9, ev: 'sfiato', carico: { unitId: 'nove' } }, { t: 1.1, ev: 'eclipse_stage', carico: { stage: 2 } },
      { t: 1.6, ev: 'damage', carico: { targetId: 'kaelen', element: 'ice' } }, { t: 1.8, ev: 'damage', carico: { targetId: 'lyra' } }, { t: 2.0, ev: 'damage', carico: { targetId: 'nove', crit: true } },
    ],
    poi: [{ fx: 'eclissi:0' }] },
  { nome: 'tutto insieme in due secondi', secondi: 4.5,
    eventi: [
      ...colpi(10, 'e1', 0.2, 0.1), { t: 0.1, fx: 'cadenza', opts: {} }, { t: 0.3, fx: 'infranto', opts: { su: 'e2' } }, { t: 0.7, fx: 'infranto', opts: { su: 'e3' } },
      { t: 1.0, fx: 'sfiato', opts: { su: 'nove' } }, { t: 1.2, fx: 'infranto', opts: { su: 'e4' } }, { t: 1.5, fx: 'cadenza', opts: {} }, { t: 1.9, fx: 'eclissi:3' },
    ],
    poi: [{ fx: 'eclissi:0' }] },
  // H e I (verifica del Gate 2): colpi a raffica su PIÙ bersagli vicini. Il lampo di un colpo (figura che sbianca,
  // posa del colpo, anello) passa dal bilancio comune (creaLampiDiColpo in src/render/lampi.js).
  { nome: 'H: colpo su quattro nemici insieme, 6 volte al secondo per 2,5 s', secondi: 3.5,
    eventi: Array.from({ length: 15 }, (_, k) => ['e1', 'e2', 'e3', 'e4'].map((su) => ({ t: 0.1 + k / 6, fx: 'colpo', opts: { su } }))).flat() },
  { nome: 'I: danno dal motore su quattro nemici insieme, 5 volte al secondo per 2,5 s', secondi: 3.5,
    eventi: Array.from({ length: 13 }, (_, k) => ['e1', 'e2', 'e3', 'e4'].map((targetId) => ({ t: 0.1 + k / 5, ev: 'damage', carico: { targetId, element: 'physical', crit: false, amount: 20 } }))).flat() },
  // J e K (verifica del Gate 1b): colpi sfasati su quattro nemici a 5/s con due Infranti DAL MOTORE in mezzo.
  // Con il limitatore dei lampi di figura separato dal bilancio degli impulsi misuravano 41–43 % e 40 %.
  { nome: 'J: quattro nemici a 5 colpi al secondo, sfasati di 110 ms, con due Infranti dal motore', secondi: 4.5,
    eventi: [...RAFFICA_SFASATA(false), ...DUE_INFRANTI], poi: RIPRESA },
  { nome: 'K: come J con critici, tre eroi colpiti a 3 al secondo e una Cadenza', secondi: 4.5,
    eventi: [...RAFFICA_SFASATA(true), ...EROI_COLPITI, ...DUE_INFRANTI, { t: 2.2, ev: 'cadenza', carico: {} }], poi: RIPRESA },
];

const server = await startServer(0);
const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
const problemi = [];
page.on('pageerror', (e) => problemi.push(`pageerror: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error') problemi.push(`console.error: ${m.text()}`); });

await page.goto(`${base}?bot=1`);
await page.waitForFunction(() => window.__SF__?.scene() === 'titolo' && !window.__SF__.busy() && window.__SF_RENDER__?.stato().area === 'ponte', null, { timeout: 120000 });

// Le impostazioni si cambiano dalla finestra vera del gioco (eventi DOM), così passano da ctx.applySettings.
const impostazione = async (chiave, valore) => {
  await page.evaluate(() => [...document.querySelectorAll('nav.menu button')].find((b) => b.textContent.trim() === 'Impostazioni').click());
  await page.waitForSelector('[role=dialog]', { state: 'attached' });
  await page.evaluate(([k, v]) => { const el = document.getElementById(`imp-${k}`); if (el.checked !== v) el.click(); }, [chiave, valore]);
  await page.evaluate(() => document.querySelector('[role=dialog]').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
  await page.waitForSelector('[role=dialog]', { state: 'detached', timeout: 5000 }).catch(() => page.keyboard.press('Escape'));
  await page.waitForSelector('[role=dialog]', { state: 'detached' });
  const letto = await page.evaluate((k) => JSON.parse(localStorage.getItem('solaris-fracta/settings'))?.[k], chiave);
  if (letto !== valore) throw new Error(`L'impostazione ${chiave} non è passata a ${valore} (letto ${letto})`);
};

// Strumenti nella pagina.
await page.evaluate(async () => {
  const { creaAnalisi } = await import('/tools/lampi/analisi.mjs');
  const R = window.__SF_RENDER__;
  const api = R.api;
  const stage = document.getElementById('stage');
  const tela = document.createElement('canvas');
  const c2 = tela.getContext('2d', { willReadFrequently: true });
  const respiro = () => new Promise((ok) => setTimeout(ok, 0));
  const silenzio = () => {};
  function esegui(e) {
    if (e.fx) api.fx(e.fx, e.opts ?? {}).catch(silenzio);
    else if (e.ev) R.evento(e.ev, e.carico);
    else if (e.lut) api.setLut(e.lut, { ms: e.ms });
    else if (e.caduta) api.dropFromBelfry(e.caduta).catch(silenzio);
    else if (e.rientra) api.battle.add({ nemici: [e.rientra] }).catch(silenzio);
  }
  window.__p5 = {
    /** Analizza `secondi` di gioco a 60 fps; con `eventi` a tempo. Il titolo e i luoghi fermi passano eventi vuoti. */
    async scenario({ eventi = [], secondi, poi = [], conMappa = false }) {
      R.pausa(true);
      R.seme(20261204);
      R.passo(1000 / 60);
      const w = stage.width; const h = stage.height;
      tela.width = w; tela.height = h;
      const a = creaAnalisi(w, h);
      const coda = [...eventi].sort((p, q) => p.t - q.t);
      const n = Math.round(secondi * 60);
      let negatePrima = R.stato().fx?.variazioniNegate ?? 0;
      for (let f = 0; f < n; f++) {
        while (coda.length && coda[0].t <= f / 60 + 1e-9) esegui(coda.shift());
        await null; await null; // le promesse degli effetti e delle tabelle
        R.passo(1000 / 60);
        c2.drawImage(stage, 0, 0);
        a.fotogramma(c2.getImageData(0, 0, w, h).data);
        if (f % 8 === 7) await respiro();
      }
      const fx = R.stato().fx;
      // Riposo: la scena torna com'era e il bilancio dei lampi si svuota.
      for (const e of poi) esegui(e);
      for (let f = 0; f < 150; f++) { R.passo(1000 / 60, false); await null; await null; }
      await respiro();
      // Mappa dei pixel marcati sopra l'ultimo fotogramma (magenta), con il rettangolo peggiore.
      let mappa = null;
      if (conMappa) {
        const img = c2.getImageData(0, 0, w, h); const m = a.mappa();
        for (let p = 0, q = 0; p < m.length; p++, q += 4) {
          if (m[p]) { img.data[q] = 255; img.data[q + 1] = 0; img.data[q + 2] = 255; } else { img.data[q] >>= 1; img.data[q + 1] >>= 1; img.data[q + 2] >>= 1; }
        }
        c2.putImageData(img, 0, 0);
        const r = a.esito().generale.rettangolo;
        if (r) { c2.strokeStyle = '#ffffff'; c2.lineWidth = 2; c2.strokeRect(r[0], r[1], r[2], r[3]); }
        mappa = tela.toDataURL('image/png');
      }
      return { ...a.esito(), pixel: [w, h], variazioniNegate: fx ? fx.variazioniNegate - negatePrima : null, mappa };
    },
    async battaglia(nemici) {
      await api.loadArea('ponte');
      R.pausa(true);
      const area = api.area();
      api.spawnActor('kaelen', 'kaelen', { x: area.partenza.x, z: area.partenza.z, facing: 'e' });
      api.spawnActor('lyra', 'lyra', { x: area.partenza.x - 1.2, z: -0.7, facing: 'e' });
      api.spawnActor('nove', 'nove', { x: area.partenza.x - 2.4, z: 0.6, facing: 'e' });
      let fatto = false;
      api.battle.enter({ zona: 'E1', ms: 0, eroi: ['kaelen', 'lyra', 'nove'], nemici }).then(() => { fatto = true; });
      for (let i = 0; i < 400 && !fatto; i++) { R.passo(100); await null; await null; }
      for (let i = 0; i < 20; i++) R.passo(100);
      return R.stato().attori;
    },
  };
});

const righe = [];
async function giro(nome, spec, menoLampi) {
  const t0 = Date.now();
  const e = await page.evaluate((s) => window.__p5.scenario(s), { ...spec, conMappa: !!mappe });
  if (mappe && e.mappa) writeFileSync(`${mappe}/${menoLampi ? 'meno_' : ''}${nome.replace(/[^a-z0-9àèéìòù×]+/gi, '_').slice(0, 60)}.png`, Buffer.from(e.mappa.split(',')[1], 'base64'));
  const riga = {
    scenario: nome, menoLampi, fotogrammi: e.fotogrammi, pixel: e.pixel,
    violazione: e.violazione,
    generale: { violazione: e.generale.violazione, coperturaMax: +(e.generale.coperturaMax * 100).toFixed(2), pixelMarcatiMax: e.generale.pixelMarcatiMax, rettangolo: e.generale.rettangolo },
    rosso: { violazione: e.rosso.violazione, coperturaMax: +(e.rosso.coperturaMax * 100).toFixed(2) },
    transizioniMaxInUnSecondoSuUnPixel: e.transizioniMaxInUnSecondo, variazioniNegateDalBilancio: e.variazioniNegate,
  };
  righe.push(riga);
  console.log(`${riga.violazione ? 'FAIL' : 'PASS'}  ${menoLampi ? '[meno lampi] ' : ''}${nome}: copertura ${riga.generale.coperturaMax} % (limite 25 %), rossi ${riga.rosso.coperturaMax} %, ${riga.transizioniMaxInUnSecondoSuUnPixel}${riga.transizioniMaxInUnSecondoSuUnPixel >= 8 ? '+' : ''} transizioni/s al più su un pixel, ${Math.round((Date.now() - t0) / 1000)} s`);
}

const vuole = (nome) => !solo || solo.some((s) => nome.includes(s));

// Il titolo: il ponte al vespro con la deriva della telecamera.
for (const meno of [false, true]) {
  await impostazione('reduceFlash', meno);
  if (vuole('titolo')) await giro('titolo (deriva della telecamera)', { secondi: 3 }, meno);
}
// La battaglia.
await impostazione('reduceFlash', false);
const attori = await page.evaluate((n) => window.__p5.battaglia(n), NEMICI);
for (const meno of [false, true]) {
  await impostazione('reduceFlash', meno);
  if (vuole('quiete')) await giro('battaglia in quiete (nessun effetto)', { secondi: 2 }, meno);
  for (const s of SCENARI) if (vuole(s.nome)) await giro(s.nome, { eventi: s.eventi, secondi: s.secondi, poi: s.poi ?? [] }, meno);
}
await impostazione('reduceFlash', false);

const gpu = await page.evaluate(() => { const c = document.createElement('canvas').getContext('webgl2'); const e = c.getExtension('WEBGL_debug_renderer_info'); return e ? c.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'sconosciuto'; });
await browser.close();
server.close();

const violazioni = righe.filter((r) => r.violazione);
const esito = {
  strumento: 'tools/lampi/analisi.mjs (TARGET §6: WCAG 2.2, criterio 2.3.1; lampi generali e rossi)',
  vettoriDiProva: vettori.righe.map((r) => ({ nome: r.nome, ok: r.ok })),
  risoluzione: [W, H], fps: 60, attori, gpu,
  nota: 'Fotogrammi letti dal canvas del gioco dopo ogni passo di 1/60 s (drawImage → getImageData), a risoluzione piena. Non coperti perché non sono del renderer o non esistono ancora: Controcanto e Vampata (interfaccia di battaglia), cancellazione del Cantario nel finale A, titolo mutato dopo un finale (cambia solo la luce fissa delle lanterne).',
  scenari: righe, violazioni: violazioni.length, errori: problemi,
  quando: new Date().toISOString(),
};
if (!solo) writeFileSync(`${outDir}/p5.json`, `${JSON.stringify(esito, null, 1)}\n`);
console.log(`\n${righe.length - violazioni.length}/${righe.length} scenari senza violazioni${problemi.length ? `; ${problemi.length} errori di pagina: ${problemi.join(' | ')}` : ''}`);
process.exit(violazioni.length || problemi.length ? 1 : 0);

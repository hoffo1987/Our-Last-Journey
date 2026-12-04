// Bot del renderer (Gate 2): apre il gioco vero nel Chromium headless e controlla il diorama.
//   - zero errori in console e zero richieste fallite (P1);
//   - il canvas non è vuoto, il titolo ha il ponte dietro e la telecamera deriva;
//   - attori, inquadrature, battaglia: l'interfaccia di CONTRATTI §3 fa quello che dice;
//   - ogni effetto parte e finisce;
//   - le opzioni di accessibilità cambiano davvero il disegno (P5): con «Meno lampi» nessun lampo
//     a tutto schermo e al massimo 3 variazioni brusche di luminanza al secondo, misurate sui
//     pixel; con «Meno movimento» la telecamera non trema e il titolo non deriva;
//   - allocazioni per frame (profilo a campioni di V8) e tempi per frame con CPU rallentata 4×
//     (P2), separando la logica del renderer da composer.render.
// Salva schermate a 1280×720 e misure.json. Uso: node e2e/render.mjs [cartella] [--senza-prestazioni]
//
// Limiti dell'ambiente, dichiarati: Chromium headless disegna WebGL in software (SwiftShader), quindi
// il tempo di composer.render qui non dice nulla di una GPU vera; e a ogni canvas WebGL visibile il
// driver scrive in console quattro avvisi «GPU stall due to ReadPixels» (li produce la copia del
// canvas verso il compositore software, non il gioco: succede anche con una pagina che fa solo
// gl.clear). Questo bot li conta a parte e non li tratta come errori del gioco.

import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { loadavg } from 'node:os';
import { startServer } from '../tools/serve.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');

const args = process.argv.slice(2);
const outDir = args.find((a) => !a.startsWith('--')) ?? 'docs/gate2/evidence/render';
const conPrestazioni = !args.includes('--senza-prestazioni');
mkdirSync(outDir, { recursive: true });

const AVVISO_DRIVER = /GL Driver Message \(OpenGL, Performance, [^)]*\): GPU stall due to ReadPixels/;
const NEMICI = [{ id: 'e1', sprite: 'sordina' }, { id: 'e2', sprite: 'sordina_grave' }, { id: 'e3', sprite: 'sordina_prima' }, { id: 'e4', sprite: 'campanaro' }];

const server = await startServer(0);
const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 480, height: 270 }, deviceScaleFactor: 1 });
const cdp = await page.context().newCDPSession(page);

const problemi = [];
let avvisiDriver = 0;
page.on('console', (m) => {
  if (m.type() !== 'error' && m.type() !== 'warning') return;
  if (AVVISO_DRIVER.test(m.text())) { avvisiDriver++; return; }
  problemi.push(`console.${m.type()}: ${m.text()}`);
});
page.on('pageerror', (e) => problemi.push(`pageerror: ${e.message}`));
page.on('requestfailed', (r) => problemi.push(`requestfailed: ${r.url()} ${r.failure()?.errorText}`));
page.on('response', (r) => { if (r.status() >= 400) problemi.push(`HTTP ${r.status()}: ${r.url()}`); });

const prove = [];
const misure = { ambiente: {}, prove: [] };
const prova = (nome, ok, dettaglio = '') => {
  prove.push({ nome, ok: !!ok, dettaglio: String(dettaglio) });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${nome}${dettaglio ? `  (${dettaglio})` : ''}`);
};

await page.goto(`${base}?bot=1`);
await page.waitForFunction(() => window.__SF__?.scene() === 'titolo' && !window.__SF__.busy() && window.__SF_RENDER__?.stato().area === 'ponte', null, { timeout: 120000 });
await page.waitForFunction(() => document.fonts.status === 'loaded');

// Strumenti nella pagina: campionamento dei pixel del canvas e avanzamento manuale del tempo.
await page.evaluate(async () => {
  const R = window.__SF_RENDER__;
  const { variazioniBruscheAlSecondo } = await import('/src/render/lampi.js');
  const stage = document.getElementById('stage');
  const tela = document.createElement('canvas');
  tela.width = 64; tela.height = 36;
  const c2 = tela.getContext('2d', { willReadFrequently: true });
  const lin = (v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
  const P = {
    /** Luminanza relativa media (WCAG), saturazione media, quota di pixel caldi (rosso > blu) e colori distinti. */
    campiona() {
      c2.drawImage(stage, 0, 0, 64, 36);
      const d = c2.getImageData(0, 0, 64, 36).data;
      let lum = 0; let sat = 0; let caldi = 0;
      const colori = new Set();
      for (let i = 0; i < d.length; i += 4) {
        lum += 0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]);
        const mx = Math.max(d[i], d[i + 1], d[i + 2]); const mn = Math.min(d[i], d[i + 1], d[i + 2]);
        sat += mx ? (mx - mn) / mx : 0;
        if (d[i] > d[i + 2] + 16) caldi++;
        colori.add((d[i] >> 3) << 10 | (d[i + 1] >> 3) << 5 | (d[i + 2] >> 3));
      }
      const n = d.length / 4;
      return { lum: lum / n, sat: sat / n, caldi: caldi / n, colori: colori.size };
    },
    /** Avanza di n frame da `ms` e restituisce l'ultimo campione. Deve stare in un solo compito JS col disegno. */
    passi(n, ms = 1000 / 30) { for (let i = 0; i < n; i++) R.passo(ms); return P.campiona(); },
    /**
     * Avvia un effetto e lo segue frame per frame finché la sua promessa si risolve.
     * Restituisce la serie delle luminanze e i massimi dello stato della regia.
     */
    async segui(id, opts, { fps = 30, limiteMs = 6000 } = {}) {
      let finito = false; let errore = null;
      const prima = R.stato().fx;
      R.api.fx(id, opts).then(() => { finito = true; }, (e) => { finito = true; errore = String(e.message); });
      const lum = [P.campiona().lum];
      const max = { lampo: 0, scossa: 0, particelle: 0, attivi: 0, buio: 0, luce: 0 };
      let t = 0; let sat = 1; let spostamento = 0;
      const ms = 1000 / fps;
      while (!finito && t < limiteMs) {
        R.passo(ms); t += ms;
        const c = P.campiona(); lum.push(c.lum); sat = c.sat;
        const s = R.stato().fx;
        for (const k of Object.keys(max)) max[k] = Math.max(max[k], s[k]);
        await null; await null; // lascia risolvere la promessa dell'effetto
      }
      const dopo = R.stato().fx;
      return {
        id, finito, errore, durataMs: Math.round(t), frame: lum.length - 1, max, sat,
        lampiConcessi: dopo.lampiConcessi - prima.lampiConcessi, lampiNegati: dopo.lampiNegati - prima.lampiNegati,
        attiviAllaFine: dopo.attivi,
        lumMin: Math.min(...lum), lumMax: Math.max(...lum),
        saltoMassimo: Math.max(...lum.slice(1).map((v, i) => Math.abs(v - lum[i]))),
        brusche10: variazioniBruscheAlSecondo(lum, fps, 0.1), brusche05: variazioniBruscheAlSecondo(lum, fps, 0.05),
        spostamento,
      };
    },
  };
  window.__prova = P;
  R.pausa(true);
});

const R = (fn, arg) => page.evaluate(fn, arg);
const impostazione = async (chiave, valore) => {
  // Da tastiera e con eventi DOM veri: la prova gira anche a finestra piccola, dove il menu non entra.
  await page.getByRole('button', { name: 'Impostazioni' }).focus();
  await page.keyboard.press('Enter');
  await page.waitForSelector('[role=dialog]');
  await page.waitForFunction(() => document.querySelector('[role=dialog]')?.contains(document.activeElement)); // il focus entra al frame dopo
  await page.locator(`#imp-${chiave}`).evaluate((el, v) => { if (el.checked !== v) el.click(); }, valore);
  await page.keyboard.press('Escape');
  await page.waitForSelector('[role=dialog]', { state: 'detached' });
};
const schermata = async (nome, { ui = false } = {}) => {
  if (!ui) await R(() => { document.getElementById('ui').style.visibility = 'hidden'; });
  await page.screenshot({ path: `${outDir}/${nome}.png` });
  if (!ui) await R(() => { document.getElementById('ui').style.visibility = ''; });
};

// ————— 1. Titolo —————
{
  const s = await R(() => window.__SF_RENDER__.stato());
  prova('il renderer è installato e ha caricato il ponte', s.muto === false && s.area === 'ponte' && s.lut === 'atto1', `LUT ${s.lut}`);
  const c = await R(() => window.__prova.passi(2));
  prova('il canvas non è vuoto', c.colori > 60 && c.lum > 0.02, `${c.colori} colori distinti, luminanza media ${c.lum.toFixed(3)}`);
  const titoloDom = await page.locator('#titolo-gioco').textContent();
  const pulsanti = await page.locator('nav.menu button').count();
  prova('il DOM del titolo è intatto sopra il diorama', titoloDom === 'Solaris Fracta' && pulsanti === 4, `${pulsanti} pulsanti`);
  const d = await R(() => {
    const Rr = window.__SF_RENDER__;
    const a = Rr.stato().camera;
    for (let i = 0; i < 2; i++) Rr.passo(100);
    const b0 = Rr.stato().camera;
    for (let i = 0; i < 40; i++) Rr.passo(100); // 4 secondi
    const b = Rr.stato().camera;
    return { imb: Math.abs(b[5] - a[5]), x: Math.abs(b[0] - a[0]), perSecondo: Math.abs(b[5] - b0[5]) / 4 };
  });
  prova('sul titolo la telecamera deriva piano', d.imb > 0.05 && d.perSecondo < 1, `${d.perSecondo.toFixed(2)}°/s di imbardata`);
  misure.titolo = { campione: c, deriva: d };
}

// ————— 2. Esplorazione: luogo con attori, cammino, animazioni —————
{
  const e = await R(async () => {
    const Rr = window.__SF_RENDER__; const api = Rr.api;
    await api.loadArea('ponte');
    const area = api.area();
    const k = api.spawnActor('kaelen', 'kaelen', { x: area.partenza.x, z: area.partenza.z, facing: area.partenza.facing });
    api.spawnActor('lyra', 'lyra', { x: area.partenza.x - 1.2, z: -0.7, facing: 'e' });
    api.follow('kaelen');
    await api.setCamera('esplorazione', { ms: 0 });
    let doppio = null;
    try { api.spawnActor('kaelen', 'kaelen'); } catch (err) { doppio = err.message; }
    let arrivato = false;
    const muta = area.interazioni.find((p) => p.id === 'campana-senza-batacchio');
    const cammino = k.walkTo(muta.x + 1.4, 0.3).then(() => { arrivato = true; });
    api.actor('lyra').walkTo(muta.x + 0.2, -0.6);
    let t = 0; let animInCammino = null;
    while (!arrivato && t < 20000) { Rr.passo(100); t += 100; animInCammino ??= k.anim; await null; await null; }
    await cammino;
    Rr.passo(50);
    const pos = k.position();
    k.face('n');
    Rr.passo(50);
    let attacco = false;
    const pa = k.play('attack').then(() => { attacco = true; });
    let ta = 0;
    while (!attacco && ta < 3000) { Rr.passo(50); ta += 50; await null; await null; }
    await pa;
    let sconosciuta = null;
    await k.play('balla').catch((err) => { sconosciuta = err.message; });
    const dopo = k.anim;
    k.face('e'); api.actor('lyra').face('e');
    return { pos, t, animInCammino, dopo, ta, doppio, sconosciuta, camera: Rr.stato().camera, bersaglio: muta.x + 1.4, ids: Rr.stato().attori };
  });
  prova('walkTo porta l’attore a destinazione e risolve la promessa', Math.abs(e.pos[0] - e.bersaglio) < 1e-6 && Math.abs(e.pos[2] - 0.3) < 1e-6, `${(e.t / 1000).toFixed(1)} s simulati, animazione ${e.animInCammino}`);
  prova('in cammino l’attore usa il passo nella direzione giusta', e.animInCammino === 'walk_e', e.animInCammino);
  prova('play(«attack») finisce e l’attore torna fermo', e.dopo === 'idle_n' && e.ta > 300 && e.ta < 1000, `${e.ta} ms, poi ${e.dopo}`);
  prova('errori chiari: attore doppio e animazione inesistente', /già presente/.test(e.doppio ?? '') && /non ha l'animazione/.test(e.sconosciuta ?? ''), `${e.doppio} | ${e.sconosciuta}`);
  prova('l’inquadratura d’esplorazione segue l’attore', Math.abs(e.camera[0] - e.pos[0]) < 0.6, `bersaglio x ${e.camera[0].toFixed(2)}, attore x ${e.pos[0].toFixed(2)}`);
  misure.esplorazione = e;
}

// ————— 3. Inquadrature e battaglia —————
{
  const b = await R(async (nemici) => {
    const Rr = window.__SF_RENDER__; const api = Rr.api;
    const gira = async (p) => { let ok = false; let err = null; p.then(() => { ok = true; }, (e) => { ok = true; err = e.message; }); let t = 0; while (!ok && t < 15000) { Rr.passo(100); t += 100; await null; await null; } return { t, err }; };
    const primo = await gira(api.setCamera('primo-piano:lyra', { ms: 600 }));
    const posaPrimo = Rr.stato().camera;
    const sbagliata = await gira(api.setCamera('volo-d-uccello'));
    const entra = await gira(api.battle.enter({ zona: 'E1', eroi: ['kaelen', 'lyra'], nemici: nemici.slice(0, 3) }));
    const zona = api.battle.zona();
    const dopoEntrata = Rr.stato();
    // Ondata: entra NOVE (cade dal campanile) e arriva il Campanaro.
    api.spawnActor('nove', 'nove', { x: 0, z: 0, facing: 'e' });
    const ondata = await gira(api.battle.add({ eroi: ['nove'], nemici: [] }));
    let quotaMax = 0;
    const caduta = api.dropFromBelfry('nove');
    let finita = false; caduta.then(() => { finita = true; });
    let tc = 0;
    while (!finita && tc < 5000) { Rr.passo(1000 / 30); tc += 1000 / 30; quotaMax = Math.max(quotaMax, api.actor('nove').position()[1]); await null; await null; }
    await caduta;
    api.actor('e1').remove();
    await gira(api.battle.add({ nemici: [nemici[3]] }).catch(() => {}));
    await gira(api.battle.add({ nemici: [{ id: 'e1', sprite: 'sordina' }] }));
    Rr.passo(50);
    const pos = Object.fromEntries(Rr.stato().attori.map((id) => [id, api.actor(id).position().map((v) => Math.round(v * 100) / 100)]));
    return { primo, posaPrimo, sbagliata, entra, zona, dopoEntrata, ondata, quotaMax, tc, pos, camera: Rr.stato().camera, facing: { kaelen: api.actor('kaelen').facing, e2: api.actor('e2').facing } };
  }, NEMICI);
  prova('setCamera(«primo-piano:lyra») arriva e stringe', !b.primo.err && b.primo.t >= 600 && b.primo.t <= 800 && b.posaPrimo[3] < 15, `${b.primo.t} ms, distanza ${b.posaPrimo[3]}`);
  prova('un’inquadratura sconosciuta è rifiutata con un errore chiaro', /Inquadratura sconosciuta/.test(b.sbagliata.err ?? ''), b.sbagliata.err);
  const z = b.zona;
  const uguale = (p, q) => Math.abs(p[0] - q[0]) < 0.011 && Math.abs(p[2] - q[1]) < 0.011;
  prova('battle.enter mette eroi e nemici nelle caselle della zona', uguale(b.pos.kaelen, z.eroi[0]) && uguale(b.pos.lyra, z.eroi[1]) && uguale(b.pos.e2, z.nemici[1]) && uguale(b.pos.e3, z.nemici[2]),
    `kaelen ${b.pos.kaelen}, e2 ${b.pos.e2}`);
  prova('eroi a ovest rivolti a est, nemici a est rivolti a ovest', b.facing.kaelen === 'e' && b.facing.e2 === 'w' && b.pos.kaelen[0] < z.centro[0] && b.pos.e2[0] > z.centro[0], JSON.stringify(b.facing));
  prova('l’inquadratura di battaglia è centrata sulla zona', Math.abs(b.camera[0] - z.centro[0]) < 1e-6 && b.dopoEntrata.battaglia.nemici.length === 3, `bersaglio x ${b.camera[0]}`);
  prova('NOVE cade dalla cella del campanile e atterra nella sua casella', b.quotaMax > 12 && uguale(b.pos.nove, z.eroi[2]) && b.pos.nove[1] === 0, `quota massima ${b.quotaMax.toFixed(1)} m, ${Math.round(b.tc)} ms`);
  prova('le ondate riusano le caselle libere: il Campanaro al posto grande, la Sordina nella prima libera', uguale(b.pos.e4, z.nemici[3]) || uguale(b.pos.e4, z.grande), `e4 ${b.pos.e4}, e1 ${b.pos.e1}`);
  misure.battaglia = { zona: z, posizioni: b.pos, camera: b.camera };
}

// ————— 4. Effetti e accessibilità —————
const fx = {};
{
  const segui = (id, opts) => R(([i, o]) => window.__prova.segui(i, o), [id, opts]);
  const riposo = () => R(() => { window.__prova.passi(36); });
  // Impostazioni di partenza: tutto acceso.
  await impostazione('reduceFlash', false);
  await impostazione('reduceMotion', false);
  for (const [id, opts] of [['colpo', { su: 'e2' }], ['infranto', { su: 'e2' }], ['cadenza', {}], ['sfiato', { su: 'nove' }]]) {
    fx[id] = await segui(id, opts);
    await riposo();
  }
  const base = await R(() => window.__prova.campiona());
  for (const n of [1, 2, 3]) fx[`eclissi:${n}`] = await segui(`eclissi:${n}`, {});
  const eclissata = await R(() => ({ c: window.__prova.campiona(), s: window.__SF_RENDER__.stato().fx }));
  fx['eclissi:0'] = await segui('eclissi:0', {});
  const tornata = await R(() => window.__prova.campiona());
  const ignoto = await R(() => window.__SF_RENDER__.api.fx('fuochi-d-artificio').then(() => null, (e) => e.message));

  for (const [id, f] of Object.entries(fx)) {
    prova(`fx «${id}» parte e finisce`, f.finito && !f.errore && f.attiviAllaFine === 0 && (f.max.attivi > 0), `${f.durataMs} ms, ${f.max.particelle} particelle al massimo`);
  }
  prova('un effetto sconosciuto è rifiutato', /Effetto sconosciuto/.test(ignoto ?? ''), ignoto);
  prova('«infranto» fa volare le schegge e accende il lampo', fx.infranto.max.particelle >= 40 && fx.infranto.lampiConcessi === 1 && fx.infranto.max.lampo > 0.2, `${fx.infranto.max.particelle} particelle, lampo ${fx.infranto.max.lampo.toFixed(2)}`);
  prova('«eclissi:3» toglie il colore e lascia le sagome; «eclissi:0» lo restituisce', eclissata.c.caldi < 0.01 && base.caldi > 0.2 && eclissata.c.colori < base.colori * 0.25 && eclissata.s.eclissi[2] > 0.85 && tornata.caldi > base.caldi * 0.9 && tornata.colori > base.colori * 0.8,
    `pixel caldi ${(base.caldi * 100).toFixed(0)} % → ${(eclissata.c.caldi * 100).toFixed(0)} % → ${(tornata.caldi * 100).toFixed(0)} %; colori distinti ${base.colori} → ${eclissata.c.colori} → ${tornata.colori}`);
  // P5 senza opzioni: mai più di tre lampi (variazioni brusche) al secondo.
  const peggio = Math.max(...Object.values(fx).map((f) => f.brusche10));
  prova('P5: in ogni effetto al massimo 3 variazioni brusche di luminanza al secondo (soglia 10 %)', peggio <= 3 && fx.cadenza.lampiConcessi <= 4, Object.entries(fx).map(([k, f]) => `${k} ${f.brusche10}`).join(', '));

  // «Meno lampi».
  await impostazione('reduceFlash', true);
  const meno = {};
  for (const [id, opts] of [['colpo', { su: 'e2' }], ['infranto', { su: 'e2' }], ['cadenza', {}], ['sfiato', { su: 'nove' }], ['eclissi:3', {}], ['eclissi:0', {}]]) {
    meno[id] = await segui(id, opts);
    if (!id.startsWith('eclissi')) await riposo();
  }
  const nessunLampo = Object.values(meno).every((f) => f.max.lampo === 0 && f.lampiConcessi === 0);
  prova('«Meno lampi»: nessun lampo a tutto schermo in nessun effetto', nessunLampo && meno.infranto.lampiNegati === 1 && meno.cadenza.lampiNegati === 4, `negati: infranto ${meno.infranto.lampiNegati}, cadenza ${meno.cadenza.lampiNegati}`);
  const peggioMeno = Math.max(...Object.values(meno).map((f) => f.brusche05));
  prova('«Meno lampi»: al massimo 3 variazioni brusche al secondo anche con soglia 5 %', peggioMeno <= 3, Object.entries(meno).map(([k, f]) => `${k} ${f.brusche05} (salto max ${(f.saltoMassimo * 100).toFixed(1)} %)`).join(', '));
  prova('«Meno lampi» cambia davvero i pixel: il salto di luminanza di «infranto» si riduce', meno.infranto.saltoMassimo < fx.infranto.saltoMassimo * 0.6, `${(fx.infranto.saltoMassimo * 100).toFixed(1)} % → ${(meno.infranto.saltoMassimo * 100).toFixed(1)} %`);
  prova('«Meno lampi»: gli effetti restano (particelle) e finiscono lo stesso', Object.values(meno).every((f) => f.finito && !f.errore) && meno.infranto.max.particelle >= 40, `${meno.infranto.max.particelle} particelle`);
  await impostazione('reduceFlash', false);

  // «Meno movimento».
  await impostazione('reduceMotion', true);
  const fermo = await segui('infranto', { su: 'e2' });
  const fermoCadenza = await segui('cadenza', {});
  prova('«Meno movimento»: la telecamera non trema', fermo.max.scossa === 0 && fermoCadenza.max.scossa === 0 && fx.infranto.max.scossa > 0.05 && fx.cadenza.max.scossa > 0.05, `scossa ${fx.infranto.max.scossa.toFixed(3)} m → ${fermo.max.scossa}`);
  misure.fx = { normale: fx, menoLampi: meno, menoMovimento: { infranto: fermo, cadenza: fermoCadenza } };
}

// ————— 5. Allocazioni per frame (profilo a campioni di V8) —————
{
  await R(() => { window.__prova.passi(40); }); // tutto fermo: niente effetti in corso
  await cdp.send('HeapProfiler.enable');
  await cdp.send('HeapProfiler.collectGarbage');
  const FRAME = 240;
  await cdp.send('HeapProfiler.startSampling', { samplingInterval: 256, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
  await R((n) => { const Rr = window.__SF_RENDER__; for (let i = 0; i < n; i++) Rr.passo(1000 / 60); }, FRAME);
  const { profile } = await cdp.send('HeapProfiler.stopSampling');
  const perFile = {};
  const visita = (nodo, dentroPasso) => {
    const f = nodo.callFrame;
    const qui = dentroPasso || /src\/render\//.test(f.url);
    if (qui && nodo.selfSize > 0) {
      const chiave = /src\/render\//.test(f.url) ? `src/render/${f.url.split('/src/render/')[1]}:${f.functionName || '(anonima)'}` : `${f.url.includes('/vendor/three/') ? 'vendor/three' : (f.url || '(motore JS)')}:${f.functionName || '(anonima)'}`;
      perFile[chiave] = (perFile[chiave] ?? 0) + nodo.selfSize;
    }
    for (const c of nodo.children ?? []) visita(c, qui);
  };
  visita(profile.head, false);
  const nostre = Object.entries(perFile).filter(([k]) => k.startsWith('src/render/')).reduce((s, [, v]) => s + v, 0);
  const altrui = Object.entries(perFile).filter(([k]) => !k.startsWith('src/render/')).reduce((s, [, v]) => s + v, 0);
  const elenco = Object.entries(perFile).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => ({ dove: k, bytePerFrame: +(v / FRAME).toFixed(1) }));
  misure.allocazioni = { frame: FRAME, intervalloCampioni: 256, nostreBytePerFrame: +(nostre / FRAME).toFixed(1), sottoDiNoiBytePerFrame: +(altrui / FRAME).toFixed(1), elenco };
  // Soglia: 512 byte/frame. Nel codice del renderer non resta alcun oggetto, vettore o chiusura creati per frame;
  // il residuo che il profilo attribuisce a funzioni di sola aritmetica sono i numeri in virgola mobile che V8 mette
  // in memoria (performance.now(), valori di ritorno non incorporati). Quello dentro three.js è riportato a parte.
  prova('nessun oggetto allocato per frame nel codice del renderer: residuo sotto 512 byte/frame (profilo di V8 su 240 frame)', nostre / FRAME < 512, `${(nostre / FRAME).toFixed(1)} byte/frame in src/render, ${(altrui / FRAME).toFixed(1)} byte/frame nelle funzioni chiamate (three.js, motore)`);
  await impostazione('reduceMotion', false);
}

// ————— 6. Schermate a 1280×720 —————
await page.setViewportSize({ width: 1280, height: 720 });
{
  await R(() => { window.__prova.passi(3); });
  await schermata('battaglia');
  for (const [id, opts, frame] of [['colpo', { su: 'e3' }, 3], ['infranto', { su: 'e2' }, 9], ['sfiato', { su: 'nove' }, 14], ['cadenza', {}, 44]]) {
    await R(([i, o, n]) => { window.__SF_RENDER__.api.fx(i, o); window.__prova.passi(n); }, [id, opts, frame]);
    await schermata(`fx_${id}`);
    await R(() => { window.__prova.passi(34, 100); });
  }
  await R(() => { window.__SF_RENDER__.api.fx('eclissi:3'); window.__prova.passi(30, 100); });
  await schermata('fx_eclissi3');
  await R(() => { window.__SF_RENDER__.api.fx('eclissi:0'); window.__prova.passi(30, 100); });
  // Esplorazione: fuori dalla battaglia, due eroi sotto la campana muta.
  await R(async () => {
    const Rr = window.__SF_RENDER__; const api = Rr.api;
    const p = api.battle.exit({ ms: 0 });
    api.actor('nove').remove();
    const muta = api.area().interazioni.find((q) => q.id === 'campana-senza-batacchio');
    api.actor('kaelen').place(muta.x + 1.2, 0.5).face('e');
    api.actor('lyra').place(muta.x - 0.1, -0.5).face('n');
    await p;
    await api.setCamera('esplorazione', { ms: 0 });
    window.__prova.passi(4);
  });
  await schermata('esplorazione');
}

// ————— 7. Prestazioni con CPU rallentata 4× (P2) —————
if (conPrestazioni) {
  // Scena di battaglia piena, con un effetto in corso a ogni giro: il caso peggiore dell'Atto I.
  await R(async (nemici) => {
    const Rr = window.__SF_RENDER__; const api = Rr.api;
    api.spawnActor('nove', 'nove', { x: -6, z: 1, facing: 'e' });
    const p = api.battle.enter({ zona: 'E1', ms: 0, eroi: ['kaelen', 'lyra', 'nove'], nemici });
    window.__prova.passi(30, 100);
    await p;
  }, NEMICI);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await R(() => { const Rr = window.__SF_RENDER__; Rr.azzeraTempi(); window.__SF__.resetPerf(); Rr.pausa(false); window.__inizio = performance.now(); });
  const CAMPIONI = 40;
  let giro = 0;
  for (;;) {
    const n = await R(() => window.__SF_RENDER__.tempi().campioni);
    if (n >= CAMPIONI) break;
    if (giro++ % 6 === 0) await R(() => { const api = window.__SF_RENDER__.api; api.fx('infranto', { su: 'e2' }).catch(() => {}); api.fx('colpo', { su: 'e4' }).catch(() => {}); });
    await page.waitForTimeout(500);
  }
  const t = await R(() => ({ tempi: window.__SF_RENDER__.tempi(), ciclo: window.__SF__.perf(), secondi: (performance.now() - window.__inizio) / 1000, stato: window.__SF_RENDER__.stato() }));
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await R(() => { window.__SF_RENDER__.pausa(true); });
  const info = await R(() => { const c = document.createElement('canvas').getContext('webgl2'); const e = c.getExtension('WEBGL_debug_renderer_info'); return e ? c.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'sconosciuto'; });
  misure.prestazioni = {
    nota: 'CPU rallentata 4× via CDP. WebGL in software (SwiftShader): composer.render qui non misura una GPU. «logica» è il JS del renderer per frame (attori, effetti, telecamera, luogo, LUT); «disegno» è composer.render sul thread principale; «ciclo» è la misura del ciclo di gioco (window.__SF__.perf), che li contiene entrambi.',
    gpu: info, risoluzione: t.stato.pixel, chiamateDiDisegno: t.stato.chiamate, attori: t.stato.attori.length,
    frameAlSecondoQui: +(t.tempi.campioni / t.secondi).toFixed(2), caricoMacchina: loadavg().map((v) => +v.toFixed(1)),
    logicaMs: t.tempi.logica, disegnoMs: t.tempi.disegno, cicloMs: t.ciclo,
  };
  prova('P2: la logica di frame del renderer sta sotto 6 ms al p95 con CPU 4×', t.tempi.logica.p95 <= 6, `logica p50 ${t.tempi.logica.p50.toFixed(2)} ms, p95 ${t.tempi.logica.p95.toFixed(2)} ms su ${t.tempi.campioni} frame; composer.render (software) p50 ${t.tempi.disegno.p50.toFixed(0)} ms, p95 ${t.tempi.disegno.p95.toFixed(0)} ms`);
}

// ————— 8. Ritorno al titolo: schermate col DOM, e «Meno movimento» —————
{
  // Si rientra nel titolo come farebbe il gioco: l'evento di scena rimette il ponte senza attori.
  await page.reload();
  await page.waitForFunction(() => window.__SF__?.scene() === 'titolo' && !window.__SF__.busy() && window.__SF_RENDER__?.stato().area === 'ponte', null, { timeout: 120000 });
  await page.waitForFunction(() => document.fonts.status === 'loaded');
  await R(async () => { const Rr = window.__SF_RENDER__; await Rr.api.loadArea('ponte', { attori: false }); Rr.pausa(true); for (let i = 0; i < 3; i++) Rr.passo(100); });
  const s = await R(() => window.__SF_RENDER__.stato());
  prova('rientrando nel titolo il ponte è vuoto e l’inquadratura è quella del titolo', s.attori.length === 0 && s.camera[3] === 50, `distanza ${s.camera[3]}`);
  await page.waitForTimeout(600); // il velo finisce di aprirsi
  await schermata('titolo', { ui: true });
  await schermata('titolo_diorama');
  await impostazione('reduceMotion', true);
  const fermo = await R(() => { const Rr = window.__SF_RENDER__; Rr.passo(100); const a = Rr.stato().camera; for (let i = 0; i < 40; i++) Rr.passo(100); const b = Rr.stato().camera; return Math.abs(b[5] - a[5]) + Math.abs(b[0] - a[0]); });
  prova('«Meno movimento»: il titolo non deriva', fermo === 0, `spostamento ${fermo}`);
  await impostazione('reduceMotion', false);
}

prova('nessun errore in console né richiesta fallita (P1)', problemi.length === 0, problemi.join(' | '));
misure.ambiente = { avvisiDelDriverIgnorati: avvisiDriver, motivo: 'GPU stall due to ReadPixels: Chromium headless copia il canvas WebGL al compositore software; non dipende dal gioco', node: process.version, quando: new Date().toISOString() };
misure.prove = prove;
writeFileSync(`${outDir}/misure.json`, `${JSON.stringify(misure, null, 1)}\n`);

await browser.close();
server.close();
const falliti = prove.filter((p) => !p.ok).length;
console.log(`\n${prove.length - falliti}/${prove.length} prove superate; ${avvisiDriver} avvisi del driver ignorati; misure in ${outDir}/misure.json`);
process.exit(falliti ? 1 : 0);

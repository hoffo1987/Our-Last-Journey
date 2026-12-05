// Bot dell'Atto I (Gate 2b): dal titolo gioca l'Atto I fino all'uscita dal Ponte, solo da tastiera,
// nel Chromium headless. Uso: node e2e/atto1.mjs [cartella]   (predefinita: docs/gate2/evidence/atto1)
//
//  A. «Incastona»: F1 incastonato (in chi ha causato l'Infranto). Dopo Brenn dritto all'uscita: NOVE
//     avvisa che mancano due Frammenti, si esce di nuovo. A metà percorso, al punto di controllo
//     «ponte:brenn», la pagina si ricarica e la partita riprende da «Continua».
//  B. «Custodisci»: F1 custodito (con il cursore su «Custodisci» si vede ciò che la Nozione rivela),
//     poi Brenn (F3, la tavola: custodita) e il parapetto (F2: incastonato in Lyra), poi l'uscita.
//  C. «Riprova» (voce 1b-18): nel tempo 4 il bot perde apposta, sceglie «Riprova» e vince dal punto di
//     ripresa. Questo percorso gira con ?veloce=4 (le pause fra gli eventi di battaglia durano un
//     quarto): serve a provare il flusso, non a misurarne i tempi.
//
// Che cosa legge il bot: solo lo schermo, cioè il DOM (testi e attributi data-* dell'interfaccia:
// comandi, cartelle, Ordito, dialogo, pannelli). Due eccezioni, dichiarate: la posizione di Kaelen
// (window.__SF_GIOCO__.posizione, per camminare verso i punti d'interazione, le cui coordinate prende
// da src/data/world/ponte.js come un giocatore le vede nel diorama) e lo stato della partita
// (__SF_GIOCO__.partita) per i controlli sui Frammenti. Le scelte di battaglia non leggono il motore.
//
// Controlli: zero errori in console (filtro dell'avviso del driver GL come in smoke.mjs), zero
// richieste fallite, nessuna battuta saltata (ogni story:line del bus è stata sullo schermo, nel dialogo
// o nel pannello del Frammento), la ripresa da un punto di controllo di metà percorso, i tempi.
// Scrive le schermate e esiti.json nella cartella.

import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { startServer } from '../tools/serve.mjs';
import { PONTE } from '../src/data/world/ponte.js';

const { chromium } = createRequire(import.meta.url)('playwright');

const outDir = process.argv[2] ?? 'docs/gate2/evidence/atto1';
mkdirSync(outDir, { recursive: true });

const server = await startServer(0);
const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch();

const checks = [];
const check = (name, ok, detail = '') => { checks.push({ name, ok: !!ok, detail: String(detail) }); };
const tempi = {};

const AVVISO_DRIVER = /^\[\.WebGL-0x[0-9a-f]+\]\s?GL Driver Message \(OpenGL, Performance, [^)]*\): GPU stall due to ReadPixels( \(this message will no longer repeat\))?$/;
const PUNTI = Object.fromEntries(PONTE.interazioni.map((p) => [p.id, p]));
const BRENN_1 = '«Tavole dei rintocchi, a peso! Nessuno le sa più leggere, ma bruciano bene.»';

const pausa = (page, ms) => page.waitForTimeout(ms);

async function apri(query = '') {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  // Le battute di battaglia passano dalla striscia mentre il bot fa altro (sceglie, fotografa): un
  // registratore nella pagina annota ogni battuta che vi compare, e quelle che la scena ha taciuto
  // perché la scelta su F1 è arrivata prima (src/scenes/battaglia.js, I.07). Guarda i cambi del DOM
  // (MutationObserver) e non un timer: nel Chromium headless i timer arrivano anche con mezzo
  // secondo di ritardo, e una battuta breve (con ?veloce=4) passerebbe fra due giri.
  await context.addInitScript(() => {
    window.__BOT_VOCI__ = [];
    window.__BOT_TACIUTE__ = [];
    const annota = () => {
      const v = document.querySelector('.battaglia .voce');
      const t = v && !v.hidden ? v.querySelector('.voce-testo')?.textContent : null;
      if (t && !window.__BOT_VOCI__.includes(t)) window.__BOT_VOCI__.push(t);
      for (const x of window.__SF_BATTAGLIA__?.misure().taciute ?? []) if (!window.__BOT_TACIUTE__.includes(x)) window.__BOT_TACIUTE__.push(x);
    };
    new MutationObserver(annota).observe(document, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden'] });
  });
  const page = await context.newPage();
  const problems = [];
  const stato = { avvisiDriver: 0, viste: new Set(), battute: new Set(), pannelli: new Set() };
  page.on('console', (m) => {
    if (m.type() !== 'error' && m.type() !== 'warning') return;
    if (m.type() === 'warning' && AVVISO_DRIVER.test(m.text())) { stato.avvisiDriver++; return; }
    problems.push(`console.${m.type()}: ${m.text()}`);
  });
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  page.on('requestfailed', (r) => problems.push(`requestfailed: ${r.url()} ${r.failure()?.errorText}`));
  page.on('response', (r) => { if (r.status() >= 400) problems.push(`HTTP ${r.status()}: ${r.url()}`); });
  await page.goto(`${base}?bot=1${query}`);
  await page.waitForFunction(() => window.__SF__?.scene() === 'titolo' && !window.__SF__.busy());
  await page.waitForFunction(() => document.fonts.status === 'loaded');
  return { context, page, problems, stato };
}

/** Le battute emesse dalla storia in questa pagina (il registro del bus si azzera a ogni caricamento). */
async function righeEmesse(page) {
  return page.evaluate(() => window.__SF__.events().filter((e) => e.type === 'story:line').map((e) => e.payload.text));
}
async function righeAParte(page) {
  return page.evaluate(() => window.__SF__.events().filter((e) => e.type === 'story:aside').flatMap((e) => e.payload.lines.map((l) => l.text)));
}

/** Ogni battuta emessa è stata letta sullo schermo (dialogo o pannello del Frammento). */
async function controllaRighe(page, stato, nome) {
  const emesse = await righeEmesse(page);
  const saltate = emesse.filter((t) => !stato.viste.has(t) && ![...stato.pannelli].some((p) => p.includes(t)));
  check(`${nome}: nessuna battuta saltata`, saltate.length === 0 && emesse.length > 0, saltate.length ? `saltate: ${saltate.join(' | ')}` : `${emesse.length} battute emesse, tutte lette`);
  const aparte = await righeAParte(page);
  const { voci, taciute } = await page.evaluate(() => ({ voci: window.__BOT_VOCI__, taciute: window.__BOT_TACIUTE__ }));
  const nonViste = aparte.filter((t) => !stato.battute.has(t) && !voci.includes(t) && !taciute.includes(t));
  check(`${nome}: le battute di battaglia passano dalla striscia`, nonViste.length === 0, nonViste.length ? `non viste: ${nonViste.join(' | ')}` : `${aparte.length} battute di battaglia${taciute.length ? `, ${taciute.length} taciute alla scelta su F1` : ''}`);
}

const scena = (page) => page.evaluate(() => window.__SF__.scene());

async function istantanea(page) {
  return page.evaluate(() => {
    const d = document.querySelector('.dialogo');
    const g = document.querySelector('.scena-gioco');
    const b = document.querySelector('.battaglia');
    const sugg = document.querySelector('.suggerimento');
    return {
      scena: window.__SF__.scene(),
      busy: window.__SF__.busy(),
      dialogo: d && !d.hidden ? {
        testo: d.querySelector('.dialogo-testo')?.textContent ?? '',
        nome: d.querySelector('.dialogo-nome')?.textContent ?? '',
        scrive: d.classList.contains('scrive'),
        scelte: d.querySelectorAll('.dialogo-scelte button').length,
      } : null,
      modo: g?.dataset.modo ?? null,
      frammentoFuori: !!document.querySelector('.frammento-fuori'),
      suggerimento: sugg && !sugg.hidden ? sugg.dataset.interazione : null,
      battaglia: b ? {
        fase: document.querySelector('.scena-battaglia')?.dataset.fase ?? null,
        tempo: Number(b.dataset.tempo),
        frammento: b.dataset.frammento === 'aperto',
        sconfitta: b.dataset.sconfitta === 'aperta',
        comandi: document.querySelector('.comandi')?.dataset.stato === 'scelta',
        voce: (() => { const v = b.querySelector('.voce'); return v && !v.hidden ? v.querySelector('.voce-testo')?.textContent : null; })(),
      } : null,
    };
  });
}

// ——— Dialogo ———

/** Legge la battuta sullo schermo fino in fondo (come un lettore svelto) e va avanti. */
async function leggi(page, stato, s) {
  const d = s.dialogo;
  if (d.scrive) return; // si aspetta che il testo sia tutto scritto
  stato.viste.add(d.testo);
  stato.ultime = [...(stato.ultime ?? []).slice(-5), `${d.nome}${d.testo}`];
  await pausa(page, 250);
  await page.keyboard.press('Enter');
  // Il gesto ha effetto quando il testo cambia o la finestra si chiude.
  await page.waitForFunction((t) => {
    const el = document.querySelector('.dialogo');
    return !el || el.hidden || el.querySelector('.dialogo-testo')?.textContent !== t || window.__SF__.scene() !== 'gioco';
  }, d.testo, { timeout: 20000 }).catch(() => {});
}

// ——— Esplorazione ———

const TASTI = { destra: 'ArrowRight', sinistra: 'ArrowLeft', su: 'ArrowUp', giu: 'ArrowDown' };

/** Cammina verso un punto d'interazione finché compare il suo nome, poi lo usa (Invio). */
async function vaiA(page, id) {
  const p = PUNTI[id];
  const tenuti = new Set();
  const tieni = async (k, on) => {
    if (on && !tenuti.has(k)) { tenuti.add(k); await page.keyboard.down(TASTI[k]); }
    if (!on && tenuti.has(k)) { tenuti.delete(k); await page.keyboard.up(TASTI[k]); }
  };
  const t0 = Date.now();
  try {
    for (;;) {
      if (Date.now() - t0 > 60000) throw new Error(`non arrivo a ${id}`);
      const s = await istantanea(page);
      if (s.suggerimento === id) break;
      if (s.modo !== 'esplora') { await pausa(page, 100); continue; }
      const pos = await page.evaluate(() => window.__SF_GIOCO__.posizione());
      const tz = Math.max(PONTE.camminabile.z[0], Math.min(PONTE.camminabile.z[1], p.z));
      const dx = p.x - pos.x;
      const dz = tz - pos.z;
      await tieni('destra', dx > 0.3);
      await tieni('sinistra', dx < -0.3);
      await tieni('giu', dz > 0.25);
      await tieni('su', dz < -0.25);
      await pausa(page, 60);
    }
  } finally {
    for (const k of [...tenuti]) await tieni(k, false);
  }
  await pausa(page, 200);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.querySelector('.scena-gioco')?.dataset.modo !== 'esplora', null, { timeout: 10000 });
}

// ——— Battaglia ———

async function vistaBattaglia(page) {
  return page.evaluate(() => {
    const q = (s) => [...document.querySelectorAll(s)];
    const c = document.querySelector('.comandi');
    return {
      tempo: Number(document.querySelector('.battaglia')?.dataset.tempo),
      eroe: c?.dataset.eroe ?? null,
      livello: Number(c?.dataset.livello ?? 0),
      voci: q('.comandi-elenco button').map((b) => ({ azione: b.dataset.azione ?? null, bersaglio: b.dataset.bersaglio ?? null, indietro: !!b.dataset.indietro })),
      focus: document.activeElement?.dataset?.azione ?? null,
      focusBersaglio: document.activeElement?.dataset?.bersaglio ?? null,
      nemici: q('.carta.nemico').map((x) => ({ id: x.dataset.id, hp: Number(x.dataset.hp), infranto: x.dataset.infranto === '1', annuncio: x.dataset.annuncio })),
      eroi: q('.carta.eroe').map((x) => ({ id: x.dataset.id, hp: Number(x.dataset.hp), max: Number(x.dataset.maxHp), heat: Number(x.dataset.heat), postura: x.dataset.postura, aTerra: x.classList.contains('a-terra') })),
      lucchetti: q('.casella[data-lucchetto="1"]').map((x) => x.dataset.unita),
      anteprima: document.querySelector('.ordito')?.classList.contains('anteprima') ?? false,
    };
  });
}

/** La politica del bot: legge le cartelle e i comandi a schermo, sceglie { abilita | stance, bersaglio }. */
function scegli(v, { perdere = false } = {}) {
  const ha = (id) => v.voci.some((x) => x.azione === `ability:${id}` || x.azione?.startsWith(`ability:${id}:`));
  const infranto = v.nemici.find((e) => e.infranto);
  const mira = () => (infranto ?? v.nemici.find((e) => e.annuncio) ?? [...v.nemici].sort((a, b) => a.hp - b.hp)[0])?.id ?? null;
  const io = v.eroi.find((e) => e.id === v.eroe);
  if (v.voci.length === 1) return { azione: v.voci[0].azione };
  if (perdere && v.tempo === 4) {
    // Per provare «Riprova»: nessun colpo che apra la Risonanza del Campanaro.
    if (v.eroe === 'kaelen') return { abilita: 'k_strike', bersaglio: mira() };
    if (v.eroe === 'lyra') return { abilita: 'l_sprone', bersaglio: 'kaelen' };
    // NOVE sfiata se può; se lo Sfiato non è fra i comandi, la Scarica (che da sola non apre il Campanaro).
    if (v.eroe === 'nove') return ha('n_vent') ? { abilita: 'n_vent' } : { abilita: ha('n_surge') ? 'n_surge' : 'n_arc', bersaglio: mira() };
  }
  if (v.eroe === 'kaelen') {
    if (v.tempo === 4 && io?.postura === 'egida' && !infranto && v.voci.some((x) => x.azione?.startsWith('stance'))) return { azione: v.voci.find((x) => x.azione?.startsWith('stance')).azione };
    return { abilita: ha('k_cleave') ? 'k_cleave' : 'k_strike', bersaglio: mira() };
  }
  if (v.eroe === 'lyra') {
    const ferito = v.eroi.find((e) => !e.aTerra && e.hp < e.max * 0.4);
    if (ferito && ha('l_heal')) return { abilita: 'l_heal', bersaglio: ferito.id };
    if (infranto && ha('l_sprone') && v.eroi.some((e) => e.id === 'nove' && !e.aTerra)) return { abilita: 'l_sprone', bersaglio: 'nove' };
    const carica = v.nemici.find((e) => e.annuncio && !v.lucchetti.includes(e.id));
    if (v.tempo === 2 && carica && ha('l_indugio')) return { abilita: 'l_indugio', bersaglio: carica.id };
    return { abilita: 'l_ray', bersaglio: mira() };
  }
  if (v.eroe === 'nove') {
    if (io && io.heat >= 81 && ha('n_vent')) return { abilita: 'n_vent' };
    if (infranto && ha('n_surge')) return { abilita: 'n_surge', bersaglio: infranto.id };
    return { abilita: 'n_arc', bersaglio: mira() };
  }
  return { azione: v.voci[0].azione };
}

/** Porta il focus sul pulsante giusto con le frecce e conferma con Invio. */
async function premiSu(page, trova, max = 16) {
  for (let i = 0; i < max; i++) {
    const v = await vistaBattaglia(page);
    if (trova(v)) { await page.keyboard.press('Enter'); return true; }
    await page.keyboard.press('ArrowDown');
    await pausa(page, 40);
  }
  return false;
}

async function turno(page, opz, misure) {
  const v = await vistaBattaglia(page);
  const s = scegli(v, opz);
  misure.comandi = (misure.comandi ?? 0) + 1;
  if (v.tempo >= 2) {
    // L'anteprima dell'Ordito compare con il cursore su un comando.
    misure.anteprime = (misure.anteprime ?? 0) + (v.anteprima ? 1 : 0);
  }
  if (s.azione) return premiSu(page, (x) => x.focus === s.azione);
  // La voce dell'abilità: un gruppo con i bersagli dopo («ability:id»), oppure l'azione intera
  // («ability:id:bersaglio», o «ability:id:» per un colpo su tutti).
  const voce = v.voci.find((x) => x.azione === `ability:${s.abilita}`)
    ?? v.voci.find((x) => x.azione === `ability:${s.abilita}:${s.bersaglio ?? ''}`)
    ?? v.voci.find((x) => x.azione?.startsWith(`ability:${s.abilita}:`));
  if (!voce) throw new Error(`comando non trovato: ${JSON.stringify(s)} fra ${v.voci.map((x) => x.azione).join(', ')}`);
  const ok = await premiSu(page, (x) => x.focus === voce.azione);
  if (!ok) throw new Error(`il focus non arriva su ${voce.azione}`);
  await pausa(page, 60);
  const dopo = await vistaBattaglia(page);
  if (dopo.livello === 2) {
    const bersaglio = s.bersaglio && dopo.voci.some((x) => x.bersaglio === s.bersaglio) ? s.bersaglio : dopo.voci.find((x) => x.bersaglio)?.bersaglio;
    await premiSu(page, (x) => x.focusBersaglio === bersaglio);
  }
  return true;
}

/** Gioca la scena «battaglia» finché si torna al Ponte. */
async function battaglia(page, stato, opz, scatti) {
  const misure = { tempi: new Set(), riprove: 0 };
  const t0 = Date.now();
  let perdere = !!opz.perdere;
  while ((await scena(page)) === 'battaglia') {
    if (Date.now() - t0 > 15 * 60000) throw new Error('lo scontro non finisce');
    const s = await istantanea(page);
    const b = s.battaglia;
    if (!b) { await pausa(page, 100); continue; }
    if (b.voce) stato.battute.add(b.voce);
    if (b.tempo && !misure.tempi.has(b.tempo)) {
      misure.tempi.add(b.tempo);
      if (b.tempo > 1) await pausa(page, 300);
      await scatti(`battaglia-tempo${b.tempo}`);
    }
    if (b.sconfitta) {
      await scatti('sconfitta');
      check('C: dopo la sconfitta «Riprova» ha il focus', await page.evaluate(() => document.activeElement?.dataset.scelta === 'riprova'));
      misure.riprove++;
      perdere = false;
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => document.querySelector('.battaglia')?.dataset.sconfitta !== 'aperta');
      continue;
    }
    if (b.frammento) {
      await decisione(page, stato, opz, scatti);
      continue;
    }
    if (b.comandi && b.fase === 'comando') {
      await turno(page, { perdere }, misure);
      await pausa(page, 80);
      continue;
    }
    await pausa(page, 80);
  }
  return misure;
}

/** La scelta su F1 dentro lo scontro: «Avanti» sul testo la prima volta, poi la scelta. */
async function decisione(page, stato, opz, scatti) {
  const leggiPannello = () => page.evaluate(() => {
    const p = document.querySelector('.strato-battaglia .frammento');
    return p ? {
      testo: p.querySelector('.frammento-testo')?.textContent ?? '',
      titolo: p.querySelector('h2')?.textContent ?? '',
      scelte: [...p.querySelectorAll('.frammento-scelte:not([hidden]) button')].map((b) => ({ id: b.dataset.scelta, testo: b.textContent })),
      avanti: !!p.querySelector('.frammento-avanti'),
      focus: document.activeElement?.dataset?.scelta ?? null,
      rivela: p.querySelector('.frammento-rivela')?.textContent ?? '',
    } : null;
  });
  let p = await leggiPannello();
  if (!p) return;
  stato.pannelli.add(p.testo);
  if (p.avanti) {
    await scatti('f1-testo');
    await pausa(page, 400);
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => !document.querySelector('.frammento-avanti'));
    p = await leggiPannello();
  }
  check(`${opz.nome}: le etichette di F1 sono quelle del copione`, p.scelte.length === 2 && /il testo brucia/.test(p.scelte[0].testo) && /Custodisci: resta nel Cantario\./.test(p.scelte[1].testo), p.scelte.map((x) => x.testo).join(' / '));
  if (opz.decisione === 'custodisci') {
    await page.keyboard.press('ArrowDown');
    await pausa(page, 300);
    p = await leggiPannello();
    check(`${opz.nome}: con il cursore su «Custodisci» si vede ciò che la Nozione rivela (1b-15)`, p.focus === 'custodisci' && /Vedrai le debolezze di ogni nemico\./.test(p.rivela), p.rivela);
    await scatti('f1-custodisci');
  } else {
    await scatti('f1-incastona');
  }
  await pausa(page, 300);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.querySelector('.battaglia')?.dataset.frammento !== 'aperto', null, { timeout: 10000 });
}

// ——— Un percorso dal titolo all'uscita dal Ponte ———

async function percorso(nome, opz) {
  const aperta = await apri(opz.query ?? '');
  try {
    return await gioca(nome, opz, aperta);
  } catch (err) {
    // L'errore porta con sé i problemi della pagina (console, richieste) visti fin lì.
    if (aperta.problems.length) err.stack = `${err.stack}\n    problemi nella pagina: ${aperta.problems.join(' | ')}`;
    throw err;
  } finally {
    await aperta.context.close().catch(() => {});
  }
}

async function gioca(nome, opz, { page, problems, stato }) {
  const scatti = async (s) => { await page.screenshot({ path: `${outDir}/${nome}-${s}.png` }); };
  const t0 = Date.now();
  const tappe = [...(opz.tappe ?? [])];
  let ricaricato = false;
  let tempoRicarica = 0;
  const battaglie = [];
  const frammentiFuori = [];
  // Nuova partita: il focus del titolo è su «Nuova partita» (o «Continua» se c'è un salvataggio).
  await scatti('titolo');
  if (!(await page.evaluate(() => document.activeElement?.textContent?.includes('Nuova partita')))) {
    await page.keyboard.press('ArrowDown');
  }
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__SF__.scene() === 'gioco' && !window.__SF__.busy(), null, { timeout: 20000 });
  await pausa(page, 4000);
  await scatti('vespro');
  let fine = false;
  let primaBattuta = true;
  while (!fine) {
    if (Date.now() - t0 > 25 * 60000) throw new Error(`${nome}: il percorso non finisce`);
    const s = await istantanea(page);
    if (s.scena === 'titolo' && !s.busy) { fine = true; break; }
    if (s.scena === 'battaglia') {
      battaglie.push(await battaglia(page, stato, { ...opz, nome }, scatti));
      continue;
    }
    if (s.scena !== 'gioco' || s.busy) { await pausa(page, 100); continue; }
    if (s.dialogo && s.dialogo.testo) {
      if (primaBattuta && !s.dialogo.scrive) { primaBattuta = false; await pausa(page, 1200); await scatti('varco'); }
      if (s.dialogo.testo === BRENN_1 && !s.dialogo.scrive) {
        await scatti('brenn');
        if (opz.ricarica && !ricaricato) {
          // A metà percorso: la pagina si ricarica e la partita riprende da «Continua».
          ricaricato = true;
          stato.viste.add(s.dialogo.testo); // è sullo schermo, scritta per intero
          await controllaRighe(page, stato, `${nome} (prima della ricarica)`);
          const salvato = await page.evaluate(() => JSON.parse(localStorage.getItem('solaris-fracta/save') ?? 'null'));
          check(`${nome}: al punto «ponte:brenn» la partita è salvata con lo stato di F1`, salvato?.checkpoint === 'ponte:brenn' && salvato?.party?.fragments?.F1 === opz.f1Atteso, `${salvato?.checkpoint} · F1 ${salvato?.party?.fragments?.F1} · versione ${salvato?.version}`);
          const r0 = Date.now();
          await page.reload();
          await page.waitForFunction(() => window.__SF__?.scene() === 'titolo' && !window.__SF__.busy());
          stato.viste.clear(); stato.battute.clear(); stato.pannelli.clear();
          const focus = await page.evaluate(() => document.activeElement?.textContent ?? '');
          check(`${nome}: dopo il ricaricamento il titolo offre «Continua»`, /Continua/.test(focus), focus);
          await scatti('continua');
          await page.keyboard.press('Enter');
          await page.waitForSelector('.dialogo:not([hidden])', { timeout: 20000 });
          await page.waitForFunction(() => !document.querySelector('.dialogo')?.classList.contains('scrive'), null, { timeout: 20000 });
          tempoRicarica = Date.now() - r0;
          const dopo = await istantanea(page);
          const f1 = await page.evaluate(() => window.__SF_GIOCO__.partita().fragments.F1);
          check(`${nome}: la partita riprende dal punto di controllo, con la battuta di Brenn e F1 come prima`, dopo.dialogo?.testo === BRENN_1 && f1 === opz.f1Atteso, `${dopo.dialogo?.testo?.slice(0, 40)}… · F1 ${f1}`);
          continue;
        }
      }
      if (/Manca un Frammento/.test(s.dialogo.testo) && !s.dialogo.scrive) await scatti('avviso-nove');
      await leggi(page, stato, s);
      continue;
    }
    if (s.frammentoFuori) {
      frammentiFuori.push(await frammentoFuori(page, stato, { ...opz, nome }, scatti));
      continue;
    }
    if (s.modo === 'esplora') {
      const meta = tappe.shift();
      if (!meta) throw new Error(`${nome}: nessuna tappa rimasta, ma il Ponte aspetta`);
      if (meta === 'cantario') { await cantario(page, scatti, nome); continue; }
      await vaiA(page, meta);
      if (meta === 'uscita-cattedrale' && tappe.length === 0) await scatti('uscita');
      continue;
    }
    await pausa(page, 100);
  }
  const totale = Date.now() - t0;
  const partitaMs = await page.evaluate(() => JSON.parse(localStorage.getItem('solaris-fracta/save') ?? 'null')?.playtimeMs ?? null);
  await controllaRighe(page, stato, nome);
  check(`${nome}: zero errori in console e zero richieste fallite (P1)`, problems.length === 0, problems.length ? problems.join(' | ') : `${stato.avvisiDriver} avvisi del driver GL ignorati`);
  return { totale, tempoRicarica, partitaMs, battaglie, frammentiFuori };
}

/** La scelta su F2 o F3 fuori dalla battaglia. */
async function frammentoFuori(page, stato, opz, scatti) {
  const p = await page.evaluate(() => {
    const el = document.querySelector('.frammento-fuori');
    return { id: el.dataset.frammento, testo: el.querySelector('.frammento-testo')?.textContent ?? null, tavola: !!el.querySelector('.tavola'), scelte: [...el.querySelectorAll('.frammento-scelte button')].map((b) => b.textContent) };
  });
  if (p.testo) stato.pannelli.add(p.testo);
  const voluto = opz.fuori?.[p.id] ?? 'kept';
  await scatti(`${p.id.toLowerCase()}-scelta`);
  if (p.id === 'F3') check(`${opz.nome}: F3 si sceglie senza poterlo leggere (la tavola di tacche)`, p.tavola && !p.testo);
  if (voluto === 'kept') {
    await page.keyboard.press('ArrowDown');
    await pausa(page, 200);
    const f = await page.evaluate(() => document.activeElement?.dataset.scelta);
    check(`${opz.nome}: ${p.id}, il cursore va su «Custodisci»`, f === 'custodisci', f);
    await page.keyboard.press('Enter');
  } else {
    await page.keyboard.press('Enter'); // «Incastona»: si aprono i tre nomi
    await page.waitForFunction(() => document.querySelector('.frammento-fuori')?.dataset.livello === '2');
    const nomi = await page.evaluate(() => [...document.querySelectorAll('.frammento-fuori .frammento-scelte button')].map((b) => b.dataset.eroe ?? 'indietro'));
    check(`${opz.nome}: ${p.id}, «Incastona» apre i tre nomi e «Indietro»`, nomi.join(',') === 'kaelen,lyra,nove,indietro', nomi.join(','));
    await scatti(`${p.id.toLowerCase()}-nomi`);
    for (let i = 0; i < 4; i++) {
      if (await page.evaluate((e) => document.activeElement?.dataset.eroe === e, voluto)) break;
      await page.keyboard.press('ArrowDown');
      await pausa(page, 60);
    }
    const f = await page.evaluate(() => document.activeElement?.dataset.eroe ?? null);
    check(`${opz.nome}: ${p.id}, il cursore va sul nome scelto`, f === voluto, f);
    await page.keyboard.press('Enter');
  }
  try {
    await page.waitForFunction(() => !document.querySelector('.frammento-fuori'), null, { timeout: 10000 });
  } catch (err) {
    await scatti(`${p.id.toLowerCase()}-bloccato`);
    throw new Error(`${p.id}: il pannello non si chiude — ${JSON.stringify(await diagnosi(page))}`);
  }
  return { id: p.id, scelta: voluto };
}

/** Che cosa c'è sullo schermo quando qualcosa si blocca: per il resoconto dell'errore. */
function diagnosi(page) {
  return page.evaluate(() => {
    const a = document.activeElement;
    const pannelli = [...document.querySelectorAll('.frammento-fuori')].map((p) => ({
      id: p.dataset.frammento, livello: p.dataset.livello,
      scelte: [...p.querySelectorAll('.frammento-scelte button')].map((b) => b.dataset.eroe ?? b.dataset.scelta ?? 'indietro'),
      testo: p.querySelector('.frammento-testo')?.textContent ?? null,
    }));
    const d = document.querySelector('.dialogo');
    return {
      scena: window.__SF__.scene(), modo: window.__SF_GIOCO__?.modo() ?? null,
      focus: a ? `${a.tagName}${a.className ? `.${String(a.className).split(' ').join('.')}` : ''}[${JSON.stringify({ ...a.dataset })}]` : null,
      pannelli,
      dialogo: d && !d.hidden ? d.querySelector('.dialogo-testo')?.textContent ?? '' : null,
      frammenti: window.__SF_GIOCO__?.partita()?.fragments ?? null,
      ultimi: window.__SF__.events().slice(-12).map((e) => `${e.type} ${JSON.stringify(e.payload ?? {}).slice(0, 90)}`),
    };
  });
}

/** Pausa → Cantario: una schermata, poi si chiude e si riprende. */
async function cantario(page, scatti, nome) {
  await page.keyboard.press('KeyM');
  await page.waitForSelector('.finestra.pausa');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.waitForSelector('.finestra.cantario');
  const voci = await page.evaluate(() => [...document.querySelectorAll('.voce-cantario')].map((v) => `${v.dataset.id}:${v.dataset.stato}`));
  check(`${nome}: il Cantario mostra i Frammenti trovati`, voci.length === 3, voci.join(', '));
  await scatti('cantario');
  await page.keyboard.press('Escape');
  await page.waitForSelector('.finestra.cantario', { state: 'detached' });
  await page.keyboard.press('Escape');
  await page.waitForSelector('.finestra.pausa', { state: 'detached' });
  await pausa(page, 200);
}

// ——— I percorsi ———

// PERCORSI=A,C node e2e/atto1.mjs … gioca solo quei percorsi (predefinito: tutti).
const SCELTI = new Set((process.env.PERCORSI ?? 'A,B,C').split(',').map((x) => x.trim()));
const esiti = {};
if (SCELTI.has('A')) try {
  esiti.A = await percorso('A', {
    decisione: 'incastona', f1Atteso: 'kaelen', ricarica: true,
    tappe: ['uscita-cattedrale', 'uscita-cattedrale'],
  });
  check('A: l\'Atto I si gioca fino all\'uscita dal Ponte (ritorno al titolo)', true, `${Math.round(esiti.A.totale / 1000)} s`);
} catch (err) {
  check('A: l\'Atto I si gioca fino all\'uscita dal Ponte', false, err.stack);
}
if (SCELTI.has('B')) try {
  esiti.B = await percorso('B', {
    decisione: 'custodisci', f1Atteso: 'kept',
    tappe: ['brenn', 'parapetto-f2', 'cantario', 'uscita-cattedrale'],
    fuori: { F3: 'kept', F2: 'lyra' },
  });
  check('B: l\'Atto I si gioca fino all\'uscita dal Ponte (ritorno al titolo)', true, `${Math.round(esiti.B.totale / 1000)} s`);
} catch (err) {
  check('B: l\'Atto I si gioca fino all\'uscita dal Ponte', false, err.stack);
}
if (SCELTI.has('C')) try {
  esiti.C = await percorso('C', {
    query: '&veloce=4', decisione: 'incastona', f1Atteso: 'kaelen', perdere: true,
    tappe: ['uscita-cattedrale', 'uscita-cattedrale'],
  });
  const riprove = esiti.C.battaglie.reduce((n, b) => n + b.riprove, 0);
  check('C: sconfitta nel tempo 4, «Riprova», vittoria e uscita dal Ponte', riprove === 1, `${riprove} riprova`);
} catch (err) {
  check('C: «Riprova» dopo una sconfitta', false, err.stack);
}

for (const k of ['A', 'B']) {
  if (esiti[k]) tempi[k] = { totale_s: Math.round(esiti[k].totale / 1000), ricarica_s: Math.round(esiti[k].tempoRicarica / 1000), tempo_di_gioco_s: esiti[k].partitaMs ? Math.round(esiti[k].partitaMs / 1000) : null };
}
writeFileSync(`${outDir}/esiti.json`, `${JSON.stringify({ checks, tempi, esiti }, (k, v) => (v instanceof Set ? [...v] : v), 2)}\n`);

await browser.close();
server.close();

let falliti = 0;
for (const c of checks) {
  if (!c.ok) falliti++;
  console.log(`${c.ok ? 'OK  ' : 'FAIL'} ${c.name}${c.detail ? ` — ${c.detail}` : ''}`);
}
console.log(`tempi: ${JSON.stringify(tempi)}`);
console.log(falliti ? `\n${falliti} controlli falliti su ${checks.length}` : `\n${checks.length} controlli superati`);
process.exit(falliti ? 1 : 0);

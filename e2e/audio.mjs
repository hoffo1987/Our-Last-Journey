// Prove dell'audio nel browser vero (Chromium headless, Playwright). Uso: node e2e/audio.mjs [cartella]
//  A. Nel gioco: l'audio resta bloccato fino al primo input (P7), poi parte il cue del titolo con il
//     loop sul file intero; gli effetti si decodificano tutti; zero errori e zero richieste fallite (P1).
//  B. Sul banco (e2e/audio_harness.html) il motore gira in un OfflineAudioContext, cioè si misura
//     l'uscita campione per campione: loop (A3), stem (A4), ducking (A5), volumi, file mancanti.
// Scrive <cartella>/e2e-audio.json con i numeri. Non misura latenza né resa dell'hardware audio:
// in headless non c'è una scheda audio vera.

import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { startServer } from '../tools/serve.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');

const outDir = process.argv[2] ?? 'e2e/out';
mkdirSync(outDir, { recursive: true });

const server = await startServer(0);
const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch();
const checks = [];
const numbers = {};
const check = (name, ok, detail = '') => { checks.push({ name, ok: !!ok, detail: String(detail) }); };

// Chromium headless legge ogni canvas WebGL verso il compositore software e il driver lo segnala: non è un
// errore del gioco. Stesso filtro, e solo quel messaggio, di e2e/smoke.mjs e e2e/render.mjs; gli avvisi
// ignorati si contano e si stampano.
const AVVISO_DRIVER = /^\[\.WebGL-0x[0-9a-f]+\]\s?GL Driver Message \(OpenGL, Performance, [^)]*\): GPU stall due to ReadPixels( \(this message will no longer repeat\))?$/;
let avvisiDriver = 0;
function watch(page, problems) {
  page.on('console', (m) => {
    if (m.type() !== 'error' && m.type() !== 'warning') return;
    if (m.type() === 'warning' && AVVISO_DRIVER.test(m.text())) { avvisiDriver++; return; }
    problems.push(`console.${m.type()}: ${m.text()}`);
  });
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  page.on('requestfailed', (r) => problems.push(`requestfailed: ${r.url()} ${r.failure()?.errorText}`));
  page.on('response', (r) => { if (r.status() >= 400) problems.push(`HTTP ${r.status()}: ${r.url()}`); });
}

// ---------------------------------------------------------------------------------------------
// A. Nel gioco
// ---------------------------------------------------------------------------------------------
{
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const problems = [];
  watch(page, problems);
  await page.goto(`${base}?bot=1`);
  await page.waitForFunction(() => window.__SF__?.scene() === 'titolo' && !window.__SF__.busy());
  const prima = await page.evaluate(() => window.__SF_AUDIO__.state());
  check('prima del primo input l\'audio è bloccato e nessun AudioContext esiste', prima.status === 'bloccato' && prima.context === null, JSON.stringify({ status: prima.status, context: prima.context }));
  check('il titolo ha già chiesto il suo cue, che aspetta lo sblocco', prima.wanted === 'titolo' && prima.cue === null, `${prima.wanted} / ${prima.cue}`);

  await page.keyboard.press('ArrowDown'); // il primo input: sblocca
  await page.waitForFunction(() => window.__SF_AUDIO__.state().cue === 'titolo', null, { timeout: 15000 });
  const dopo = await page.evaluate(() => window.__SF_AUDIO__.state());
  check('al primo input l\'audio si sblocca e parte il cue «titolo» (P7)', dopo.status === 'attivo' && dopo.cue === 'titolo', JSON.stringify({ status: dopo.status, context: dopo.context }));
  check('il contesto lavora a 44.100 Hz, la frequenza dei file', dopo.sampleRate === 44100, dopo.sampleRate);
  const stem = dopo.stems[0];
  check('titolo: loop sul file intero, 3.528.000 campioni = 80 s', stem.samples === 3528000 && stem.loopStart === 0 && stem.loopEnd === 80, JSON.stringify(stem));
  await page.waitForFunction(() => window.__SF_AUDIO__.state().sfxReady === 20, null, { timeout: 15000 }).catch(() => {});
  const poi = await page.evaluate(async () => {
    const a = window.__SF_AUDIO__.state();
    await new Promise((r) => setTimeout(r, 500));
    const b = window.__SF_AUDIO__.state();
    return { sfxReady: b.sfxReady, t0: a.time, t1: b.time, context: b.context, problems: b.problems };
  });
  check('tutti i 20 file degli effetti sono decodificati', poi.sfxReady === 20, poi.sfxReady);
  check('l\'orologio audio avanza (contesto in esecuzione)', poi.context === 'running' && poi.t1 > poi.t0, `${poi.context}: ${poi.t0.toFixed(3)} → ${poi.t1.toFixed(3)}`);
  check('il motore non ha registrato problemi', poi.problems.length === 0, poi.problems.join(' | '));

  // Le impostazioni arrivano al bus della musica: si apre la finestra e si porta il volume a zero.
  while (!/Impostazioni/.test(await page.evaluate(() => document.activeElement?.textContent ?? ''))) await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.waitForSelector('[role=dialog]');
  await page.locator('#imp-musicVolume').fill('0');
  await page.keyboard.press('Escape');
  const vol = await page.evaluate(() => window.__SF_AUDIO__.state().volumes);
  check('il volume della musica segue le impostazioni (settings:changed)', vol.music === 0, JSON.stringify(vol));
  check('nel gioco: nessun errore in console né richiesta fallita (P1)', problems.length === 0, problems.length ? problems.join(' | ') : `${avvisiDriver} avvisi del driver GL ignorati (GPU stall due to ReadPixels)`);
  await page.close();
}

// ---------------------------------------------------------------------------------------------
// B. Sul banco: render offline
// ---------------------------------------------------------------------------------------------
{
  const page = await browser.newPage();
  const problems = [];
  watch(page, problems);
  await page.goto(`${base}e2e/audio_harness.html`);

  const r = await page.evaluate(async () => {
    const SR = 44100;
    const { createAudioEngine } = await import('/src/audio/engine.js');
    const { soundsFor, CADENZA_MS } = await import('/src/audio/combat_map.js');
    const { CUES, SFX } = await import('/src/data/music/cues.js');
    const { EV } = await import('/src/combat/events.js');
    const out = {};
    const db = (x) => 20 * Math.log10(Math.max(x, 1e-12));
    const rms = (a, i0, i1) => { let s = 0; for (let i = i0; i < i1; i++) s += a[i] * a[i]; return Math.sqrt(s / (i1 - i0)); };
    const START = Math.round(0.06 * SR); // START_DELAY_S del motore: il `when` comune degli stem

    const manifest = await (await fetch('/assets/manifest.json')).json();
    const urlOf = (id) => `/${manifest.assets.find((a) => a.id === id).url}`;
    const decodeFile = async (id) => {
      const ctx = new OfflineAudioContext(2, SR, SR);
      return ctx.decodeAudioData(await (await fetch(urlOf(id))).arrayBuffer());
    };

    // --- A3: loop campione-accurato sui tre brani veri ---------------------------------------
    out.loop = {};
    for (const cue of ['titolo', 'ponte', 'battaglia']) {
      const asset = CUES[cue].stems[0].asset;
      const ref = await decodeFile(asset);
      const L = ref.length;
      const offline = new OfflineAudioContext(2, START + L + 2 * SR, SR);
      // limiter: false → si confronta l'uscita col file campione per campione; il limitatore (che
      // ritarda di 6 ms e sotto soglia non cambia il livello) è misurato a parte, più sotto.
      const engine = createAudioEngine({ settings: { musicVolume: 1, sfxVolume: 1 }, baseUrl: '/', limiter: false });
      engine.attach(offline);
      engine.playCue(cue, { fadeMs: 0 });
      await engine.settled();
      const state = engine.state();
      const res = await offline.startRendering();
      let maxDiff = 0;
      let peakAtSeam = 0;
      for (let c = 0; c < 2; c++) {
        const o = res.getChannelData(c);
        const x = ref.getChannelData(c);
        for (let n = L - SR; n < L + SR; n++) { // un secondo prima e uno dopo la giunzione
          const d = Math.abs(o[START + n] - x[n % L]);
          if (d > maxDiff) maxDiff = d;
          peakAtSeam = Math.max(peakAtSeam, Math.abs(o[START + n]));
        }
      }
      // controprova: niente silenzio a cavallo della giunzione (finestre di 10 ms)
      let minRms = Infinity;
      const o = res.getChannelData(0);
      for (let n = L - SR / 10; n < L + SR / 10; n += 441) minRms = Math.min(minRms, rms(o, START + n, START + n + 441));
      out.loop[cue] = {
        campioni_decodificati: L, campioni_attesi: CUES[cue].loop.endSample, sample_rate: ref.sampleRate,
        loopStart: state.stems[0].loopStart, loopEnd: state.stems[0].loopEnd,
        errore_massimo_vs_file: maxDiff, picco_intorno_alla_giunzione: peakAtSeam, rms_minimo_10ms_alla_giunzione_dB: db(minRms),
      };
    }

    // --- Stem sintetici per A4, A5 e i volumi -------------------------------------------------
    const mk = (seconds, fn) => {
      const ctx = new OfflineAudioContext(1, SR, SR);
      const b = ctx.createBuffer(1, Math.round(seconds * SR), SR);
      const d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = fn(i);
      return b;
    };
    const synthEngine = (offline, cues, buffers, settings = { musicVolume: 1, sfxVolume: 1 }, extra = {}) => {
      const engine = createAudioEngine({ cues, settings, fetchImpl: async () => ({ ok: false, status: 404 }), ...extra });
      engine.attach(offline);
      for (const [id, b] of Object.entries(buffers)) engine.provide(id, b);
      return engine;
    };

    // --- A4: due stem, clic ogni 0,5 s; il secondo layer si accende a 1 s con rampa di 1 s ----
    {
      const clicks = (amp) => mk(2, (i) => (i % (SR / 2) === 0 ? amp : 0));
      const cues = { prova: { stems: [{ asset: 'base' }, { asset: 'fase2', layer: 'fase2', on: false }], loop: { startSample: 0, endSample: 2 * SR, sampleRate: SR } } };
      const offline = new OfflineAudioContext(1, 6 * SR, SR);
      const engine = synthEngine(offline, cues, { base: clicks(0.5), fase2: clicks(0.25) }, undefined, { limiter: false });
      engine.playCue('prova', { fadeMs: 0 });
      await engine.settled();
      offline.suspend(1).then(() => { engine.setLayer('fase2', true, 1000); offline.resume(); });
      const d = (await offline.startRendering()).getChannelData(0);
      // dopo la rampa (da 2,2 s) ogni clic deve valere 0,75 in un solo campione: i due stem coincidono
      let worstOffset = 0;
      let clicksSeen = 0;
      let ampErr = 0;
      for (let k = 5; k < 11; k++) {
        const expected = START + k * (SR / 2);
        let best = -1;
        let bestV = 0;
        let energyElsewhere = 0;
        for (let i = expected - 500; i <= expected + 500; i++) {
          const v = Math.abs(d[i]);
          if (v > bestV) { bestV = v; best = i; }
          if (i !== expected) energyElsewhere = Math.max(energyElsewhere, v);
        }
        clicksSeen++;
        worstOffset = Math.max(worstOffset, Math.abs(best - expected), energyElsewhere > 1e-6 ? 1 : 0);
        ampErr = Math.max(ampErr, Math.abs(bestV - 0.75));
      }
      out.stem = { clic_misurati: clicksSeen, scarto_massimo_campioni: worstOffset, scarto_massimo_ms: (worstOffset / SR) * 1000,
        errore_ampiezza_somma: ampErr, primo_clic_solo_base: Math.abs(d[START]) };
    }
    // A4, «nessun silenzio»: base a 440 Hz e layer a 660 Hz; nel passaggio il livello non scende mai sotto la base
    {
      const sine = (f, amp) => mk(2, (i) => amp * Math.sin((2 * Math.PI * f * i) / SR));
      const cues = { prova: { stems: [{ asset: 'base' }, { asset: 'fase2', layer: 'fase2', on: false }], loop: { startSample: 0, endSample: 2 * SR, sampleRate: SR } } };
      const offline = new OfflineAudioContext(1, 6 * SR, SR);
      // senza limitatore: i due toni sommati (0,8 di picco) supererebbero la sua soglia, e qui si misura la rampa
      const engine = synthEngine(offline, cues, { base: sine(440, 0.4), fase2: sine(660, 0.4) }, undefined, { limiter: false });
      engine.playCue('prova', { fadeMs: 0 });
      await engine.settled();
      offline.suspend(1).then(() => { engine.setLayer('fase2', true, 2000); offline.resume(); });
      const d = (await offline.startRendering()).getChannelData(0);
      const w = Math.round(0.05 * SR);
      const baseRms = rms(d, START + w, START + 10 * w);
      let minRel = Infinity;
      for (let i = START + w; i + w < d.length; i += w) minRel = Math.min(minRel, db(rms(d, i, i + w) / baseRms));
      out.stem.livello_minimo_nel_passaggio_dB = minRel;
      out.stem.livello_finale_dB = db(rms(d, 4 * SR, 5 * SR) / baseRms);
    }

    // --- A5: ducking della Cadenza su un tono costante, passando da soundsFor() e perform() ----
    {
      const cues = { prova: { stems: [{ asset: 'tono' }], loop: { startSample: 0, endSample: 2 * SR, sampleRate: SR } } };
      const offline = new OfflineAudioContext(1, 6 * SR, SR);
      const engine = synthEngine(offline, cues, { tono: mk(2, (i) => 0.5 * Math.sin((2 * Math.PI * 441 * i) / SR)) }, { musicVolume: 1, sfxVolume: 0 });
      engine.playCue('prova', { fadeMs: 0 });
      await engine.settled();
      offline.suspend(1).then(() => { engine.perform(soundsFor(EV.CADENZA, { unitId: 'kaelen' })); offline.resume(); });
      const d = (await offline.startRendering()).getChannelData(0);
      const ref = rms(d, Math.round(0.2 * SR), Math.round(0.9 * SR));
      const t = (s) => Math.round(s * SR);
      const end = 1 + CADENZA_MS / 1000;
      // per tutta la mossa (dopo l'attacco di 60 ms), a finestre di 100 ms
      let lo = Infinity;
      let hi = -Infinity;
      for (let s = 1.1; s + 0.1 <= end; s += 0.1) {
        const v = db(rms(d, t(s), t(s + 0.1)) / ref);
        lo = Math.min(lo, v);
        hi = Math.max(hi, v);
      }
      out.duck = {
        durata_mossa_ms: CADENZA_MS, durante_medio_dB: db(rms(d, t(1.1), t(end)) / ref), durante_min_dB: lo, durante_max_dB: hi,
        dopo_dB: db(rms(d, t(end + 0.4), t(end + 1.4)) / ref), prima_dB: 0,
      };
    }
    // A5 sul brano vero: «battaglia» con e senza ducking, stesso tratto
    {
      const render = async (withDuck) => {
        const offline = new OfflineAudioContext(2, 6 * SR, SR);
        const engine = createAudioEngine({ settings: { musicVolume: 1, sfxVolume: 0 }, baseUrl: '/' });
        engine.attach(offline);
        engine.playCue('battaglia', { fadeMs: 0 });
        await engine.settled();
        if (withDuck) offline.suspend(1).then(() => { engine.duck(-6, 2800); offline.resume(); });
        return (await offline.startRendering()).getChannelData(0);
      };
      const a = await render(false);
      const b = await render(true);
      const t = (s) => Math.round(s * SR);
      out.duck.brano_vero_durante_dB = db(rms(b, t(1.1), t(3.8)) / rms(a, t(1.1), t(3.8)));
      out.duck.brano_vero_dopo_dB = db(rms(b, t(4.5), t(5.5)) / rms(a, t(4.5), t(5.5)));
    }

    // --- Volumi delle impostazioni -------------------------------------------------------------
    {
      const cues = { prova: { stems: [{ asset: 'tono' }], loop: { startSample: 0, endSample: SR, sampleRate: SR } } };
      const level = async (musicVolume) => {
        const offline = new OfflineAudioContext(1, 2 * SR, SR);
        const engine = synthEngine(offline, cues, { tono: mk(1, (i) => 0.5 * Math.sin((2 * Math.PI * 441 * i) / SR)) }, { musicVolume, sfxVolume: 1 });
        engine.playCue('prova', { fadeMs: 0 });
        await engine.settled();
        const d = (await offline.startRendering()).getChannelData(0);
        return rms(d, SR / 2, SR + SR / 2);
      };
      const pieno = await level(1);
      out.volumi = { musica_a_1_dB: db(pieno / (0.5 / Math.SQRT2)), musica_a_meta_dB: db((await level(0.5)) / pieno), musica_a_zero: await level(0) };
    }

    // --- Effetti veri: si decodificano tutti, suonano sul bus degli effetti, col panorama -------
    {
      const offline = new OfflineAudioContext(2, 4 * SR, SR);
      const engine = createAudioEngine({ settings: { musicVolume: 1, sfxVolume: 1 }, baseUrl: '/', limiter: false });
      engine.attach(offline);
      await engine.preloadSfx();
      const st = engine.state();
      engine.sfx('colpo', { pan: -1 });
      engine.sfx('sfiato', { pan: 1, delayMs: 1000 });
      engine.sfx('non-esiste');
      const res = await offline.startRendering();
      const l = res.getChannelData(0);
      const rr = res.getChannelData(1);
      const peak = (a, i0, i1) => { let m = 0; for (let i = i0; i < i1; i++) m = Math.max(m, Math.abs(a[i])); return m; };
      const refColpo = await decodeFile('sfx-colpo');
      const cadenza = await decodeFile('sfx-cadenza');
      const durate = {};
      for (const [id, def] of Object.entries(SFX)) durate[id] = (await decodeFile(def.assets[0])).duration;
      out.sfx = {
        decodificati: st.sfxReady, attesi: Object.values(SFX).flatMap((d) => d.assets).length,
        colpo_sinistra_picco: peak(l, 0, SR / 2), colpo_destra_picco: peak(rr, 0, SR / 2), colpo_file_picco: peak(refColpo.getChannelData(0), 0, refColpo.length),
        sfiato_destra_picco: peak(rr, SR, 3 * SR), sfiato_sinistra_picco: peak(l, SR, 3 * SR),
        cadenza_durata_ms: cadenza.duration * 1000, cadenza_ms_tabella: CADENZA_MS, durate_s: durate, problemi: engine.state().problems,
      };
    }

    // --- Limitatore sull'uscita: trasparente sotto soglia, tiene il picco quando i bus si sommano ---
    {
      const peakAfter = (d, from) => { let m = 0; for (let i = from; i < d.length; i++) m = Math.max(m, Math.abs(d[i])); return m; };
      const cues = { prova: { stems: [{ asset: 'a' }, { asset: 'b' }], loop: { startSample: 0, endSample: SR, sampleRate: SR } } };
      const sine = (f, amp) => mk(1, (i) => amp * Math.sin((2 * Math.PI * f * i) / SR));
      const render = async (amp, limiter) => {
        const offline = new OfflineAudioContext(1, 3 * SR, SR);
        const engine = synthEngine(offline, cues, { a: sine(441, amp), b: sine(630, amp) }, { musicVolume: 1, sfxVolume: 1 }, { limiter });
        engine.playCue('prova', { fadeMs: 0 });
        await engine.settled();
        return { d: (await offline.startRendering()).getChannelData(0), attivo: engine.state().limiter };
      };
      const sottoCon = await render(0.2, true); // somma: picco 0,4 = −8 dBFS, sotto la soglia
      const sottoSenza = await render(0.2, false);
      const sopraCon = await render(0.9, true); // somma: picco 1,8 = +5,1 dBFS
      const sopraSenza = await render(0.9, false);
      // il brano vero più i due effetti più forti, tutti i volumi al massimo
      const vero = async (limiter) => {
        const offline = new OfflineAudioContext(2, 5 * SR, SR);
        const engine = createAudioEngine({ settings: { musicVolume: 1, sfxVolume: 1 }, baseUrl: '/', limiter });
        engine.attach(offline);
        await engine.preloadSfx();
        engine.playCue('battaglia', { fadeMs: 0 });
        await engine.settled();
        for (const s of [1, 2, 3]) offline.suspend(s).then(() => { engine.sfx('cadenza', { gain: 2 }); engine.sfx('infranto', { gain: 2 }); engine.sfx('colpo-critico', { gain: 2 }); offline.resume(); });
        const res = await offline.startRendering();
        return Math.max(peakAfter(res.getChannelData(0), 0), peakAfter(res.getChannelData(1), 0));
      };
      out.limitatore = {
        attivo: sottoCon.attivo,
        sotto_soglia_differenza_dB: db(rms(sottoCon.d, SR, 2 * SR) / rms(sottoSenza.d, SR, 2 * SR)),
        sovraccarico_picco_senza_dBFS: db(peakAfter(sopraSenza.d, SR / 2)),
        sovraccarico_picco_con_dBFS: db(peakAfter(sopraCon.d, SR / 2)),
        sovraccarico_picco_con_attacco_compreso_dBFS: db(peakAfter(sopraCon.d, 0)),
        brano_piu_effetti_picco_senza_dBFS: db(await vero(false)),
        brano_piu_effetti_picco_con_dBFS: db(await vero(true)),
      };
    }

    // --- Variante del titolo che non esiste ancora: suona «titolo», non il silenzio -------------
    {
      const offline = new OfflineAudioContext(1, SR, SR);
      const seen = [];
      const engine = createAudioEngine({ baseUrl: '/', onProblem: (p) => seen.push(`${p.code}: ${p.detail}`) });
      engine.attach(offline);
      engine.playCue('titolo-A', { fadeMs: 0 });
      await engine.settled();
      const cue = engine.state().cue;
      const d = (await offline.startRendering()).getChannelData(0);
      out.variante = { chiesto: 'titolo-A', suona: cue, rms_dB: db(rms(d, START, d.length)), problemi: seen };
    }

    // --- File mancante e cue sconosciuto: silenzio, nessuna eccezione --------------------------
    {
      const offline = new OfflineAudioContext(1, SR, SR);
      const seen = [];
      const cues = { rotto: { stems: [{ asset: 'manca' }], loop: null } };
      const engine = createAudioEngine({ cues, fetchImpl: async () => ({ ok: false, status: 404 }), onProblem: (p) => seen.push(p.code) });
      engine.attach(offline);
      let threw = false;
      try {
        engine.playCue('rotto');
        engine.playCue('mai-sentito');
        engine.sfx('colpo');
        engine.duck(-6, 500);
        engine.setLayer('x', true, 100);
        engine.stop();
        await engine.settled();
      } catch { threw = true; }
      const d = (await offline.startRendering()).getChannelData(0);
      let m = 0;
      for (let i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i]));
      out.mancante = { eccezione: threw, picco_uscita: m, problemi: seen };
    }
    return out;
  });

  Object.assign(numbers, r);
  for (const [cue, m] of Object.entries(r.loop)) {
    check(`${cue}: il browser decodifica esattamente i campioni attesi (${m.campioni_attesi})`, m.campioni_decodificati === m.campioni_attesi && m.sample_rate === 44100, m.campioni_decodificati);
    check(`${cue}: l'uscita attraverso la giunzione è il file, campione per campione (A3)`, m.errore_massimo_vs_file <= 1e-6 && m.picco_intorno_alla_giunzione > 0.001, `errore massimo ${m.errore_massimo_vs_file.toExponential(2)}`);
  }
  check('stem: i due layer cadono sullo stesso campione, scarto ≤ 10 ms (A4)', r.stem.scarto_massimo_ms <= 10 && r.stem.errore_ampiezza_somma < 1e-4, `${r.stem.scarto_massimo_campioni} campioni, ${r.stem.clic_misurati} clic`);
  check('stem: nel passaggio il livello non scende mai sotto quello della base (nessun silenzio, A4)', r.stem.livello_minimo_nel_passaggio_dB > -0.2 && Math.abs(r.stem.livello_finale_dB - 3.01) < 0.2, `min ${r.stem.livello_minimo_nel_passaggio_dB.toFixed(2)} dB, finale ${r.stem.livello_finale_dB.toFixed(2)} dB`);
  check('ducking della Cadenza: −6 dB ±1 per tutta la mossa (A5)', r.duck.durante_min_dB >= -7 && r.duck.durante_max_dB <= -5, `medio ${r.duck.durante_medio_dB.toFixed(2)} dB, finestre ${r.duck.durante_min_dB.toFixed(2)}…${r.duck.durante_max_dB.toFixed(2)}`);
  check('ducking: finita la mossa la musica torna al suo livello', Math.abs(r.duck.dopo_dB) < 0.1, `${r.duck.dopo_dB.toFixed(3)} dB`);
  check('ducking sul brano «battaglia»: −6 dB ±1, poi 0', Math.abs(r.duck.brano_vero_durante_dB + 6) <= 1 && Math.abs(r.duck.brano_vero_dopo_dB) < 0.1, `${r.duck.brano_vero_durante_dB.toFixed(2)} dB / ${r.duck.brano_vero_dopo_dB.toFixed(3)} dB`);
  check('volume musica: 1 = livello del file, 0,5 = −12 dB, 0 = silenzio', Math.abs(r.volumi.musica_a_1_dB) < 0.05 && Math.abs(r.volumi.musica_a_meta_dB + 12.04) < 0.05 && r.volumi.musica_a_zero === 0, JSON.stringify(r.volumi));
  check('limitatore: attivo, e sotto la soglia non cambia il livello (±0,1 dB)', r.limitatore.attivo && Math.abs(r.limitatore.sotto_soglia_differenza_dB) <= 0.1, `${r.limitatore.sotto_soglia_differenza_dB.toFixed(3)} dB`);
  check('limitatore: due toni che sommati arrivano a +5 dBFS escono sotto 0 dBFS', r.limitatore.sovraccarico_picco_senza_dBFS > 4 && r.limitatore.sovraccarico_picco_con_dBFS <= 0, `senza ${r.limitatore.sovraccarico_picco_senza_dBFS.toFixed(2)} dBFS, con ${r.limitatore.sovraccarico_picco_con_dBFS.toFixed(2)} dBFS (attacco compreso ${r.limitatore.sovraccarico_picco_con_attacco_compreso_dBFS.toFixed(2)})`);
  check('limitatore: «battaglia» più tre effetti a +6 dB, volumi al massimo, non supera 0 dBFS', r.limitatore.brano_piu_effetti_picco_con_dBFS <= 0, `senza ${r.limitatore.brano_piu_effetti_picco_senza_dBFS.toFixed(2)} dBFS, con ${r.limitatore.brano_piu_effetti_picco_con_dBFS.toFixed(2)} dBFS`);
  check('dopo un finale: «titolo-A» non esiste ancora e suona «titolo», non il silenzio', r.variante.suona === 'titolo' && r.variante.rms_dB > -60 && r.variante.problemi.length === 1, `${r.variante.suona}, ${r.variante.rms_dB.toFixed(1)} dB; ${r.variante.problemi.join(' | ')}`);
  check('effetti: tutti decodificati, nessun problema tranne l\'id sconosciuto', r.sfx.decodificati === r.sfx.attesi && r.sfx.problemi.length === 1 && r.sfx.problemi[0].startsWith('sfx:'), `${r.sfx.decodificati}/${r.sfx.attesi}; ${r.sfx.problemi.join(' | ')}`);
  check('effetti: panorama (colpo a sinistra, sfiato a destra) e livello del file rispettati', r.sfx.colpo_destra_picco < 1e-6 && Math.abs(r.sfx.colpo_sinistra_picco - r.sfx.colpo_file_picco) < 1e-4 && r.sfx.sfiato_sinistra_picco < 1e-6 && r.sfx.sfiato_destra_picco > 0.1, JSON.stringify({ L: r.sfx.colpo_sinistra_picco, file: r.sfx.colpo_file_picco }));
  check('la durata del ducking coincide con il suono «cadenza» (±150 ms)', Math.abs(r.sfx.cadenza_durata_ms - r.sfx.cadenza_ms_tabella) <= 150, `${r.sfx.cadenza_durata_ms.toFixed(0)} ms / ${r.sfx.cadenza_ms_tabella} ms`);
  check('file mancante e id sconosciuti: nessuna eccezione, uscita muta, problemi registrati', !r.mancante.eccezione && r.mancante.picco_uscita === 0 && r.mancante.problemi.includes('file') && r.mancante.problemi.includes('cue'), r.mancante.problemi.join(','));
  check('sul banco: nessun errore in console né richiesta fallita', problems.length === 0, problems.join(' | '));
  await page.close();
}

await browser.close();
server.close();

let fail = 0;
for (const c of checks) {
  if (!c.ok) fail++;
  console.log(`${c.ok ? 'PASS' : 'FAIL'}  ${c.name}${c.detail ? `  (${c.detail})` : ''}`);
}
writeFileSync(`${outDir}/e2e-audio.json`, `${JSON.stringify({ comando: 'node e2e/audio.mjs', browser: 'Chromium headless (Playwright)', controlli: checks, misure: numbers }, null, 2)}\n`);
process.exit(fail ? 1 : 0);

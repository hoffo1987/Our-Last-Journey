// Motore audio (CONTRATTI §2): grafo Web Audio, brani in loop, stem sincroni, ducking, effetti.
//
//   stem → guadagno di layer ┐
//   stem → guadagno di layer ┴→ guadagno del cue (dissolvenze) → duck → bus musica ┐
//   effetto → guadagno → panorama ─────────────────────────────────→ bus effetti ──┴→ limitatore → uscita
//
// Niente DOM: il contesto audio, fetch e il caso sono iniettati, così il motore gira anche in un
// OfflineAudioContext (misure di A3–A5 in e2e/audio.mjs) e con un contesto finto in Node.
// Regola d'oro: nessun metodo lancia. Audio bloccato, file mancante, decodifica fallita: si
// registra un problema (`onProblem`) e il gioco continua in silenzio.

import { CUES, SFX } from '../data/music/cues.js';
import { LIMITER, clampPan, dbToGain, duckPlan, limiterMakeupDb, sfxGain, volumeToGain } from './gain.js';
import { evictions, loopPoints, pickVariant, resolveCue } from './loop.js';

const START_DELAY_S = 0.06; // margine fra la richiesta e il `when` comune degli stem
const VOLUME_SMOOTH_S = 0.03;
const MAX_DECODED_TRACKS = 2; // brani decodificati tenuti in memoria (≈ 35 MB l'uno)
const MAX_LOAD_ATTEMPTS = 3; // tentativi per file: un errore passeggero si riprova, un file che manca no

export function createAudioEngine({
  createContext,
  fetchImpl = globalThis.fetch?.bind(globalThis),
  manifestUrl = 'assets/manifest.json',
  baseUrl = '',
  cues = CUES,
  sfxTable = SFX,
  settings = { musicVolume: 0.8, sfxVolume: 0.9 },
  onProblem = () => {},
  random = Math.random,
  limiter = true, // limitatore di sicurezza sull'uscita; le misure campione per campione lo escludono
} = {}) {
  let ac = null;
  let status = 'bloccato'; // 'bloccato' | 'attivo' | 'assente'
  let unlocking = null;
  let owned = false; // il contesto l'ha creato unlock(): solo quello si riprende (un contesto offline no)
  let nodes = null; // { musicBus, sfxBus, duck }
  let volumes = { music: settings.musicVolume, sfx: settings.sfxVolume };

  let manifest = null; // Promise<Map id → voce>
  const bytes = new Map(); // id asset → Promise<ArrayBuffer | null>
  const decoded = new Map(); // id asset → Promise<AudioBuffer | null>
  const ready = new Map(); // id asset → AudioBuffer (già decodificato: gli effetti partono subito)
  const trackOrder = []; // id dei brani decodificati, dal meno recente
  const reported = new Set();
  const failures = new Map(); // id asset (o 'manifesto') → tentativi falliti

  let wanted = null; // { id, fadeMs } l'ultimo cue chiesto (anche prima dello sblocco)
  let current = null; // { id, gain, stems: [{ source, gain, layer }], startedAt }
  let seq = 0;
  let starting = null; // id del cue in caricamento
  const layers = new Map(); // nome → acceso?
  const lastSfx = new Map(); // id → { at, variant }

  function problem(code, detail) {
    const key = `${code}:${detail}`;
    if (reported.has(key)) return; // una volta sola per causa: niente raffiche
    reported.add(key);
    try {
      onProblem({ code, detail });
    } catch { /* chi ascolta i problemi non può crearne altri */ }
  }

  // --- Caricamento ---------------------------------------------------------------------------

  /** Un caricamento fallito non resta in memoria: la richiesta successiva riprova (fino a MAX_LOAD_ATTEMPTS). */
  function failed(key) {
    const n = (failures.get(key) ?? 0) + 1;
    failures.set(key, n);
    return n < MAX_LOAD_ATTEMPTS; // true: si può riprovare
  }

  function loadManifest() {
    if (!manifest) {
      const attempt = (async () => {
        const map = new Map();
        try {
          if (!fetchImpl) throw new Error('fetch non disponibile');
          const res = await fetchImpl(baseUrl + manifestUrl);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = await res.json();
          for (const a of data.assets ?? []) if (a.type === 'audio') map.set(a.id, a);
          failures.delete('manifesto');
        } catch (err) {
          problem('manifesto', String(err?.message ?? err));
          if (failed('manifesto') && manifest === attempt) manifest = null;
        }
        return map;
      })();
      manifest = attempt;
    }
    return manifest;
  }

  function loadBytes(assetId) {
    if (!bytes.has(assetId)) {
      const attempt = (async () => {
        try {
          const entry = (await loadManifest()).get(assetId);
          if (!entry) throw new Error('non è nel manifesto');
          const res = await fetchImpl(baseUrl + entry.url);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const raw = await res.arrayBuffer();
          failures.delete(assetId);
          return raw;
        } catch (err) {
          problem('file', `${assetId}: ${String(err?.message ?? err)}`);
          if (failed(assetId) && bytes.get(assetId) === attempt) bytes.delete(assetId);
          return null;
        }
      })();
      bytes.set(assetId, attempt);
    }
    return bytes.get(assetId);
  }

  function decode(buf) {
    // Forma a callback: funziona anche dove decodeAudioData non restituisce una Promise.
    return new Promise((resolve, reject) => {
      const p = ac.decodeAudioData(buf, resolve, reject);
      if (p?.then) p.then(resolve, reject);
    });
  }

  function loadBuffer(assetId, { track = false } = {}) {
    if (ready.has(assetId)) return Promise.resolve(ready.get(assetId));
    if (!ac) return Promise.resolve(null);
    if (!decoded.has(assetId)) {
      const attempt = (async () => {
        const forget = () => { if (decoded.get(assetId) === attempt) decoded.delete(assetId); };
        const raw = await loadBytes(assetId);
        if (!raw || !ac) {
          if (bytes.has(assetId) === false) forget(); // il download si può riprovare: anche la decodifica
          return null;
        }
        try {
          const buffer = await decode(raw.slice(0)); // la copia: decodeAudioData svuota il buffer che riceve
          ready.set(assetId, buffer);
          if (track) trackOrder.push(assetId);
          return buffer;
        } catch (err) {
          problem('decodifica', `${assetId}: ${String(err?.message ?? err)}`);
          if (failed(assetId)) { // byte forse troncati: si riscarica
            if (bytes.get(assetId)) bytes.delete(assetId);
            forget();
          }
          return null;
        }
      })();
      decoded.set(assetId, attempt);
    }
    return decoded.get(assetId);
  }

  function forgetOldTracks() {
    const keep = current ? cues[current.id].stems.map((s) => s.asset) : [];
    for (const id of evictions(trackOrder, keep, MAX_DECODED_TRACKS)) {
      trackOrder.splice(trackOrder.indexOf(id), 1);
      ready.delete(id);
      decoded.delete(id);
    }
  }

  /** Scarica (senza decodificare) i file audio di un gruppo del manifesto: si può fare prima dello sblocco. */
  async function prefetch(group) {
    const map = await loadManifest();
    await Promise.all([...map.values()].filter((a) => a.group === group).map((a) => loadBytes(a.id)));
  }

  async function preloadSfx() {
    const ids = new Set(Object.values(sfxTable).flatMap((d) => d.assets));
    await Promise.all([...ids].map((id) => loadBuffer(id)));
  }

  // --- Grafo ---------------------------------------------------------------------------------

  function buildGraph() {
    const musicBus = ac.createGain();
    const sfxBus = ac.createGain();
    const duck = ac.createGain();
    musicBus.gain.value = volumeToGain(volumes.music);
    sfxBus.gain.value = volumeToGain(volumes.sfx);
    duck.connect(musicBus);
    // Limitatore di sicurezza: A2 vale per i singoli file, ma musica ed effetti si sommano. Sotto la
    // soglia non tocca il livello (il guadagno di recupero del compressore è tolto subito dopo).
    let out = ac.destination;
    let comp = null;
    if (limiter && ac.createDynamicsCompressor) {
      comp = ac.createDynamicsCompressor();
      comp.threshold.value = LIMITER.thresholdDb;
      comp.knee.value = LIMITER.kneeDb;
      comp.ratio.value = LIMITER.ratio;
      comp.attack.value = LIMITER.attackS;
      comp.release.value = LIMITER.releaseS;
      const trim = ac.createGain();
      trim.gain.value = dbToGain(-limiterMakeupDb());
      comp.connect(trim);
      trim.connect(ac.destination);
      out = comp;
    }
    musicBus.connect(out);
    sfxBus.connect(out);
    nodes = { musicBus, sfxBus, duck, limiter: comp };
  }

  /**
   * Riprova lo sblocco: il primo input può non valere come gesto per il browser (Esc, un tocco che
   * diventa scorrimento) e il contesto resta sospeso. Si richiama a ogni richiesta che nasce da un
   * input e a ogni cambio di stato del contesto; se il contesto è già in esecuzione non fa nulla.
   */
  function resume() {
    try {
      if (!ac || !owned || typeof ac.resume !== 'function' || ac.state === 'running' || ac.state === 'closed') return;
      Promise.resolve(ac.resume()).catch((err) => problem('sblocco', String(err?.message ?? err)));
    } catch (err) {
      problem('sblocco', String(err?.message ?? err));
    }
  }

  /** Collega il motore a un contesto già pronto (OfflineAudioContext nelle misure, finto nei test). */
  function attach(context) {
    ac = context;
    buildGraph();
    status = 'attivo';
  }

  function unlock() {
    if (status === 'attivo') {
      resume();
      return Promise.resolve();
    }
    if (!unlocking) {
      unlocking = (async () => {
        try {
          if (!createContext) throw new Error('Web Audio non disponibile');
          const context = createContext();
          attach(context);
          owned = true;
          // resume() può restare in attesa se il browser non considera valido il gesto: non si aspetta,
          // e si riprova più tardi (vedi resume()). 'interrupted' è lo stato di Safari dopo una chiamata.
          context.addEventListener?.('statechange', () => { if (context.state === 'interrupted') resume(); });
          resume();
        } catch (err) {
          status = 'assente';
          ac = null;
          nodes = null;
          problem('contesto', String(err?.message ?? err));
          return;
        }
        if (wanted) startWanted();
        preloadSfx();
      })();
    }
    return unlocking;
  }

  // --- Musica --------------------------------------------------------------------------------

  function fadeOutAndStop(playing, fadeMs) {
    const now = ac.currentTime;
    const end = now + Math.max(0, fadeMs) / 1000;
    const g = playing.gain.gain;
    g.cancelScheduledValues(now);
    g.setValueAtTime(g.value, now);
    g.linearRampToValueAtTime(0, end);
    for (const s of playing.stems) {
      try { s.source.stop(end + 0.05); } catch { /* già fermo */ }
    }
  }

  async function startWanted() {
    const request = wanted;
    const token = ++seq;
    const def = cues[request.id];
    starting = request.id;
    const buffers = await Promise.all(def.stems.map((s) => loadBuffer(s.asset, { track: true })));
    if (token !== seq || wanted !== request || !ac) return; // nel frattempo è stato chiesto altro
    starting = null;
    if (buffers.some((b) => !b)) return; // file mancante: il problema è già registrato, si resta come si era
    if (current) fadeOutAndStop(current, request.fadeMs);

    const when = ac.currentTime + START_DELAY_S; // lo stesso istante per tutti gli stem (A4)
    const gain = ac.createGain();
    const level = dbToGain(def.gainDb ?? 0);
    if (request.fadeMs > 0) {
      gain.gain.setValueAtTime(0, when);
      gain.gain.linearRampToValueAtTime(level, when + request.fadeMs / 1000);
    } else {
      gain.gain.value = level;
    }
    gain.connect(nodes.duck);
    const stems = def.stems.map((s, i) => {
      const source = ac.createBufferSource();
      source.buffer = buffers[i];
      const { loopStart, loopEnd } = loopPoints(def.loop, buffers[i]);
      source.loop = true;
      source.loopStart = loopStart;
      source.loopEnd = loopEnd;
      const g = ac.createGain();
      const on = s.layer ? (layers.has(s.layer) ? layers.get(s.layer) : !!s.on) : true;
      g.gain.value = on ? 1 : 0;
      source.connect(g);
      g.connect(gain);
      source.start(when, 0);
      return { source, gain: g, layer: s.layer ?? null };
    });
    current = { id: request.id, gain, stems, startedAt: when };
    forgetOldTracks();
  }

  function playCue(id, { fadeMs = 1200 } = {}) {
    try {
      resume();
      const asked = id;
      id = resolveCue(asked, cues);
      if (id === null) {
        problem('cue', `sconosciuto: ${asked}`);
        stop({ fadeMs }); // meglio il silenzio del brano sbagliato
        return;
      }
      // Una variante non ancora scritta (titolo-A dopo un finale) suona il brano base, e lo si dice.
      if (id !== asked) problem('cue', `${asked} non esiste: suona «${id}»`);
      // È già quello che suona o che sta per suonare; se invece un tentativo è fallito, si riprova.
      if (wanted?.id === id && (status !== 'attivo' || current?.id === id || starting === id)) return;
      wanted = { id, fadeMs: Math.max(0, Number(fadeMs) || 0) };
      if (status === 'attivo') startWanted();
      else if (status === 'bloccato') prefetchCue(id);
    } catch (err) {
      problem('playCue', String(err?.message ?? err));
    }
  }

  function prefetchCue(id) {
    for (const s of cues[id].stems) loadBytes(s.asset);
  }

  function stop({ fadeMs = 1200 } = {}) {
    try {
      wanted = null;
      starting = null;
      seq++;
      if (status !== 'attivo' || !current) return;
      fadeOutAndStop(current, Math.max(0, Number(fadeMs) || 0));
      current = null;
    } catch (err) {
      problem('stop', String(err?.message ?? err));
    }
  }

  function setLayer(name, on, rampMs = 2000) {
    try {
      layers.set(name, !!on);
      if (status !== 'attivo' || !current) return;
      const now = ac.currentTime;
      for (const s of current.stems) {
        if (s.layer !== name) continue;
        const g = s.gain.gain;
        g.cancelScheduledValues(now);
        g.setValueAtTime(g.value, now);
        g.linearRampToValueAtTime(on ? 1 : 0, now + Math.max(0, Number(rampMs) || 0) / 1000);
      }
    } catch (err) {
      problem('setLayer', String(err?.message ?? err));
    }
  }

  function duck(db = -6, ms = 0) {
    try {
      if (status !== 'attivo') return;
      const now = ac.currentTime;
      const g = nodes.duck.gain;
      g.cancelScheduledValues(now);
      g.setValueAtTime(g.value, now);
      for (const p of duckPlan(db, ms).slice(1)) g.linearRampToValueAtTime(p.gain, now + p.t);
    } catch (err) {
      problem('duck', String(err?.message ?? err));
    }
  }

  // --- Effetti -------------------------------------------------------------------------------

  function sfx(id, { pan = 0, gain = 1, delayMs = 0 } = {}) {
    try {
      const def = sfxTable[id];
      if (!def) {
        problem('sfx', `sconosciuto: ${id}`);
        return;
      }
      if (status !== 'attivo') return; // audio non sbloccato: un effetto in ritardo sarebbe peggio del silenzio
      resume();
      const now = ac.currentTime;
      const last = lastSfx.get(id);
      if (last && (now - last.at) * 1000 < (def.minGapMs ?? 40) && !delayMs) return;
      const variant = pickVariant(def.assets.length, last?.variant ?? -1, random);
      const buffer = ready.get(def.assets[variant]);
      if (!buffer) {
        loadBuffer(def.assets[variant]); // la prossima volta ci sarà
        return;
      }
      lastSfx.set(id, { at: now, variant });
      const source = ac.createBufferSource();
      source.buffer = buffer;
      const g = ac.createGain();
      g.gain.value = sfxGain(def.gain, gain);
      source.connect(g);
      let tail = g;
      const p = clampPan(pan);
      if (p !== 0 && ac.createStereoPanner) {
        const panner = ac.createStereoPanner();
        panner.pan.value = p;
        g.connect(panner);
        tail = panner;
      }
      tail.connect(nodes.sfxBus);
      source.onended = () => {
        try { tail.disconnect(); } catch { /* già scollegato */ }
      };
      source.start(now + Math.max(0, Number(delayMs) || 0) / 1000);
    } catch (err) {
      problem('sfx', String(err?.message ?? err));
    }
  }

  /** Esegue il risultato di soundsFor() (src/audio/combat_map.js). */
  function perform(actions) {
    if (!actions) return;
    for (const s of actions.sfx ?? []) sfx(s.id, s);
    if (actions.duck) duck(actions.duck.db, actions.duck.ms);
  }

  // --- Volumi --------------------------------------------------------------------------------

  function setVolumes({ musicVolume, sfxVolume } = {}) {
    try {
      if (Number.isFinite(musicVolume)) volumes.music = musicVolume;
      if (Number.isFinite(sfxVolume)) volumes.sfx = sfxVolume;
      if (status !== 'attivo') return;
      resume();
      const now = ac.currentTime;
      nodes.musicBus.gain.setTargetAtTime(volumeToGain(volumes.music), now, VOLUME_SMOOTH_S);
      nodes.sfxBus.gain.setTargetAtTime(volumeToGain(volumes.sfx), now, VOLUME_SMOOTH_S);
    } catch (err) {
      problem('volumi', String(err?.message ?? err));
    }
  }

  function state() {
    return {
      status,
      context: ac?.state ?? null,
      sampleRate: ac?.sampleRate ?? null,
      time: ac?.currentTime ?? 0,
      wanted: wanted?.id ?? null,
      cue: current?.id ?? null,
      stems: current ? current.stems.map((s) => ({ layer: s.layer, gain: s.gain.gain.value, loopStart: s.source.loopStart, loopEnd: s.source.loopEnd, samples: s.source.buffer.length })) : [],
      layers: Object.fromEntries(layers),
      volumes: { ...volumes },
      limiter: !!nodes?.limiter,
      sfxReady: Object.values(sfxTable).flatMap((d) => d.assets).filter((id) => ready.has(id)).length,
      decodedTracks: [...trackOrder],
      problems: [...reported],
    };
  }

  return {
    unlock, playCue, stop, setLayer, duck, sfx, // CONTRATTI §2
    perform, setVolumes, prefetch, preloadSfx, attach, state, resume,
    /** Per misure e prove: consegna al motore un AudioBuffer già pronto (stem sintetici in e2e/audio.mjs). */
    provide(assetId, buffer) {
      ready.set(assetId, buffer);
    },
    /** Per le misure offline: aspetta che il cue chiesto sia partito (o che sia fallito). */
    async settled() {
      await Promise.all([...decoded.values()]);
      await Promise.resolve();
    },
  };
}

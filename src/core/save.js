// Salvataggi versionati (target P8). Un solo salvataggio di partita, più le impostazioni a parte:
// le impostazioni sopravvivono a «Ricomincia da zero» e alla cancellazione del finale A (D-01).
//
// Regole:
// - ogni salvataggio porta `version`; caricare una versione precedente la migra passo per passo
//   con funzioni pure; i campi che lo schema non conosce restano intatti (mai buttati);
// - un salvataggio illeggibile non viene mai sovrascritto in silenzio: si sposta in una chiave
//   di quarantena e il gioco lo dice;
// - la scrittura passa da una copia di riserva: se l'ultima scrittura si interrompe, resta la precedente.
//
// Il modulo non tocca il DOM: riceve un `storage` con getItem/setItem/removeItem
// (localStorage nel browser, una Map nei test).

export const SAVE_VERSION = 2;
export const KEYS = Object.freeze({
  save: 'solaris-fracta/save',
  backup: 'solaris-fracta/save.bak',
  quarantine: 'solaris-fracta/save.corrotto',
  settings: 'solaris-fracta/settings',
});

const FRAGMENT_IDS = ['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7'];
const FRAGMENT_STATES = new Set(['missing', 'kept', 'kaelen', 'lyra', 'nove']);
const ENDINGS = new Set([null, 'A', 'B', 'C']);

export const DEFAULT_SETTINGS = Object.freeze({
  version: 1,
  musicVolume: 0.8,
  sfxVolume: 0.9,
  reduceFlash: false, // P5: meno lampi e scuotimenti
  reduceMotion: false,
  textSpeed: 'normale', // 'lenta' | 'normale' | 'istantanea'
  telemetry: false, // la telemetria dei playtest si attiva solo con consenso esplicito
});

/** Un salvataggio nuovo, all'inizio della partita. */
export function newSave(nowIso) {
  return {
    version: SAVE_VERSION,
    createdAt: nowIso,
    updatedAt: nowIso,
    playtimeMs: 0,
    // Dove riprendere: un punto di controllo nominato dalla storia (es. "ponte:inizio", "brace").
    checkpoint: 'ponte:inizio',
    act: 1,
    // Stato del party fuori battaglia, nello stesso formato di normalizeParty() del motore.
    party: null,
    // Il Cantario: il registro che il giocatore legge e che i finali trasformano.
    cantario: {
      entries: [], // { id, title, text, state: 'letto' | 'custodito' | 'incastonato' | 'bruciato' | 'testimonianza' }
      ending: null, // null | 'A' | 'B' | 'C'
      erased: false, // finale A: i testi sono cancellati davvero, restano i titoli (D-01)
    },
    // Stato della storia: lo stato serializzato del runtime narrativo e le bandiere di design.
    story: { runtime: null, flags: {} },
    // Spazio libero per dati che non meritano uno schema (es. contatori di telemetria locale).
    extra: {},
    // Dalla versione 2 (PERSISTENZA §1, §8):
    concluso: null, // finale concluso: null | 'A' | 'B' | 'C'
    // Punto di ripresa dello scontro o del tempo di E1 in corso (null fuori dagli scontri):
    // { scontro, checkpoint, punto (retryPoint del motore), storia (stato del runtime all'attesa) }.
    riprova: null,
    riprovaScontro: null, // in Fase 2 del boss: l'inizio dello scontro (stessa forma di riprova)
    minutiNove: 0, // millisecondi di gioco dall'ingresso di I.05, senza i tentativi persi
  };
}

/**
 * Migrazioni: MIGRATIONS[n] porta un salvataggio dalla versione n alla n+1. Pure; i campi che non
 * conoscono restano come sono.
 * 1 → 2 (PERSISTENZA §8): `concluso` (il finale già scritto nel Cantario, altrimenti nessuno),
 * `riprova` e `riprovaScontro` vuoti, `minutiNove` a zero.
 */
export const MIGRATIONS = Object.freeze({
  1: (s) => ({
    ...s,
    version: 2,
    concluso: ENDINGS.has(s.cantario?.ending) ? s.cantario.ending : null,
    riprova: null,
    riprovaScontro: null,
    minutiNove: 0,
  }),
});

/** Migra un oggetto salvataggio fino a `target`. Pura: non muta l'ingresso. */
export function migrate(raw, migrations = MIGRATIONS, target = SAVE_VERSION) {
  if (!raw || typeof raw !== 'object') throw new SaveError('vuoto', 'Il salvataggio è vuoto o non è un oggetto.');
  let v = Number.isInteger(raw.version) ? raw.version : null;
  if (v === null) throw new SaveError('senza_versione', 'Il salvataggio non dichiara una versione.');
  if (v > target) {
    throw new SaveError('futuro', `Il salvataggio è della versione ${v}, questo gioco legge fino alla ${target}.`);
  }
  let cur = structuredCloneSafe(raw);
  while (v < target) {
    const step = migrations[v];
    if (typeof step !== 'function') throw new SaveError('migrazione_mancante', `Manca la migrazione dalla versione ${v}.`);
    cur = step(cur);
    if (!cur || cur.version !== v + 1) {
      throw new SaveError('migrazione_errata', `La migrazione dalla versione ${v} non ha prodotto la versione ${v + 1}.`);
    }
    v = cur.version;
  }
  return cur;
}

/** Controlla la forma di un salvataggio alla versione corrente. Restituisce l'elenco dei problemi. */
export function validate(save) {
  const problems = [];
  const need = (cond, msg) => { if (!cond) problems.push(msg); };
  need(save && typeof save === 'object', 'non è un oggetto');
  if (problems.length) return problems;
  need(save.version === SAVE_VERSION, `versione ${save.version} invece di ${SAVE_VERSION}`);
  need(typeof save.checkpoint === 'string' && save.checkpoint.length > 0, 'checkpoint mancante');
  need([1, 2, 3].includes(save.act), 'atto non valido');
  need(Number.isFinite(save.playtimeMs) && save.playtimeMs >= 0, 'tempo di gioco non valido');
  const c = save.cantario;
  need(c && Array.isArray(c.entries), 'Cantario mancante');
  if (c) {
    need(ENDINGS.has(c.ending), 'finale non valido');
    need(typeof c.erased === 'boolean', 'stato di cancellazione non valido');
    need(!c.erased || c.ending === 'A', 'solo il finale A cancella il Cantario');
  }
  if (save.party !== null) {
    const f = save.party?.fragments;
    need(f && typeof f === 'object', 'Frammenti mancanti');
    if (f) for (const id of FRAGMENT_IDS) need(FRAGMENT_STATES.has(f[id]), `stato non valido per ${id}`);
  }
  need(save.story && typeof save.story === 'object', 'stato della storia mancante');
  need(ENDINGS.has(save.concluso), 'finale concluso non valido');
  for (const k of ['riprova', 'riprovaScontro']) {
    const r = save[k];
    need(r === null || (typeof r === 'object' && typeof r.scontro === 'string' && typeof r.punto?.json === 'string'), `${k} non valido`);
  }
  need(Number.isFinite(save.minutiNove) && save.minutiNove >= 0, 'minuti di NOVE non validi');
  return problems;
}

export class SaveError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'SaveError';
    this.code = code;
  }
}

/** Archivio dei salvataggi su uno storage chiave/valore. */
export function createSaveStore(storage, { migrations = MIGRATIONS, now = () => new Date().toISOString() } = {}) {
  function readJson(key) {
    const text = storage.getItem(key);
    if (text == null) return { absent: true };
    try {
      return { value: JSON.parse(text) };
    } catch {
      return { corrupt: true, text };
    }
  }

  function quarantine(text, reason) {
    storage.setItem(KEYS.quarantine, JSON.stringify({ at: now(), reason, text }));
  }

  /**
   * Carica il salvataggio. Esiti:
   * { status: 'nessuno' } | { status: 'ok', save, migratedFrom? } |
   * { status: 'ripristinato', save, reason } (principale illeggibile, usata la copia di riserva) |
   * { status: 'illeggibile', reason } (principale e riserva illeggibili, principale in quarantena).
   */
  function load() {
    const main = readJson(KEYS.save);
    if (main.absent) return { status: 'nessuno' };
    const attempt = (r) => {
      if (r.absent) return { error: 'assente' };
      if (r.corrupt) return { error: 'JSON non leggibile' };
      try {
        const from = r.value?.version;
        const save = migrate(r.value, migrations);
        const problems = validate(save);
        if (problems.length) return { error: problems.join('; ') };
        return { save, migratedFrom: from !== SAVE_VERSION ? from : undefined };
      } catch (err) {
        return { error: err.message };
      }
    };
    const a = attempt(main);
    if (a.save) return { status: 'ok', save: a.save, ...(a.migratedFrom !== undefined && { migratedFrom: a.migratedFrom }) };
    const b = attempt(readJson(KEYS.backup));
    quarantine(storage.getItem(KEYS.save), a.error);
    if (b.save) {
      write(b.save, { keepBackup: false });
      return { status: 'ripristinato', save: b.save, reason: a.error };
    }
    storage.removeItem(KEYS.save);
    return { status: 'illeggibile', reason: a.error };
  }

  function write(save, { keepBackup = true } = {}) {
    const problems = validate(save);
    if (problems.length) throw new SaveError('non_valido', `Salvataggio non valido: ${problems.join('; ')}`);
    const stamped = { ...save, updatedAt: now() };
    const text = JSON.stringify(stamped);
    const prev = storage.getItem(KEYS.save);
    if (keepBackup && prev != null) storage.setItem(KEYS.backup, prev);
    storage.setItem(KEYS.save, text);
    return stamped;
  }

  /** «Ricomincia da zero»: toglie partita e riserva, lascia le impostazioni. */
  function wipe() {
    storage.removeItem(KEYS.save);
    storage.removeItem(KEYS.backup);
  }

  function loadSettings() {
    const r = readJson(KEYS.settings);
    if (r.absent || r.corrupt || typeof r.value !== 'object' || r.value === null) return { ...DEFAULT_SETTINGS };
    const out = { ...DEFAULT_SETTINGS };
    for (const k of Object.keys(DEFAULT_SETTINGS)) {
      if (k in r.value && typeof r.value[k] === typeof DEFAULT_SETTINGS[k]) out[k] = r.value[k];
    }
    out.musicVolume = clamp01(out.musicVolume);
    out.sfxVolume = clamp01(out.sfxVolume);
    if (!['lenta', 'normale', 'istantanea'].includes(out.textSpeed)) out.textSpeed = DEFAULT_SETTINGS.textSpeed;
    return out;
  }

  function saveSettings(settings) {
    const clean = { ...DEFAULT_SETTINGS, ...settings, version: DEFAULT_SETTINGS.version };
    storage.setItem(KEYS.settings, JSON.stringify(clean));
    return clean;
  }

  return { load, write, wipe, loadSettings, saveSettings };
}

/**
 * Finale A (D-01): i testi del Cantario sono cancellati davvero, restano i titoli.
 * Pura: restituisce un nuovo salvataggio. Il chiamante lo scrive dopo la doppia conferma.
 */
export function eraseCantario(save) {
  const entries = save.cantario.entries.map((e) => ({ id: e.id, title: e.title, text: '', state: 'bruciato' }));
  return { ...save, concluso: 'A', cantario: { ...save.cantario, entries, ending: 'A', erased: true } };
}

function clamp01(x) {
  return Math.min(1, Math.max(0, Number.isFinite(x) ? x : 0));
}

function structuredCloneSafe(v) {
  return typeof structuredClone === 'function' ? structuredClone(v) : JSON.parse(JSON.stringify(v));
}

/** Uno storage in memoria con la stessa interfaccia di localStorage (test e browser senza storage). */
export function memoryStorage(initial = {}) {
  const m = new Map(Object.entries(initial));
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: (k) => { m.delete(k); },
    keys: () => [...m.keys()],
  };
}

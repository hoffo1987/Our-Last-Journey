// P8: salvataggi versionati. Carica, migra, ripristina, non perde dati.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import {
  SAVE_VERSION, KEYS, newSave, migrate, validate, createSaveStore, memoryStorage, eraseCantario, SaveError, DEFAULT_SETTINGS,
  MIGRATIONS,
} from '../src/core/save.js';
import { createBattle, retryPoint } from '../src/combat/index.js';

const NOW = '2026-12-04T00:00:00.000Z';
const fixedNow = () => NOW;

function sampleSave() {
  const s = newSave(NOW);
  s.party = {
    heroes: { kaelen: { hp: 120, gauge: 30 }, lyra: { hp: 90, gauge: 0 }, nove: { hp: null, gauge: 55 } },
    fragments: { F1: 'kept', F2: 'kaelen', F3: 'missing', F4: 'missing', F5: 'missing', F6: 'missing', F7: 'missing' },
    flags: { pact: false, vigil: null },
    items: { tonic: 2, ember: 1 },
  };
  s.cantario.entries.push({ id: 'F1', title: 'Il rintocco piccolo', text: 'Una campana senza batacchio...', state: 'custodito' });
  s.story.flags.brennSecondQuestion = true;
  return s;
}

/** Lo stesso salvataggio come lo scriveva la versione 1 (senza i campi della 2). */
function sampleSaveV1() {
  const { concluso, riprova, riprovaScontro, minutiNove, ...rest } = sampleSave();
  return { ...rest, version: 1 };
}

test('un salvataggio nuovo è valido', () => {
  assert.deepEqual(validate(newSave(NOW)), []);
});

test('scrivere e rileggere restituisce lo stesso salvataggio (a parte updatedAt)', () => {
  const store = createSaveStore(memoryStorage(), { now: fixedNow });
  const s = sampleSave();
  store.write(s);
  const r = store.load();
  assert.equal(r.status, 'ok');
  assert.deepEqual(r.save, { ...s, updatedAt: NOW });
});

test('la seconda scrittura conserva la prima come copia di riserva', () => {
  const st = memoryStorage();
  const store = createSaveStore(st, { now: fixedNow });
  const a = sampleSave();
  store.write(a);
  const b = { ...a, checkpoint: 'brace' };
  store.write(b);
  assert.equal(JSON.parse(st.getItem(KEYS.backup)).checkpoint, 'ponte:inizio');
  assert.equal(JSON.parse(st.getItem(KEYS.save)).checkpoint, 'brace');
});

test('salvataggio principale illeggibile: si ripristina dalla riserva e il guasto va in quarantena', () => {
  const st = memoryStorage();
  const store = createSaveStore(st, { now: fixedNow });
  store.write(sampleSave());
  store.write({ ...sampleSave(), checkpoint: 'brace' });
  st.setItem(KEYS.save, '{"version":1, tronc');
  const r = store.load();
  assert.equal(r.status, 'ripristinato');
  assert.equal(r.save.checkpoint, 'ponte:inizio');
  assert.ok(st.getItem(KEYS.quarantine).includes('tronc'));
  assert.equal(store.load().status, 'ok');
});

test('principale e riserva illeggibili: nessuna sovrascrittura silenziosa, il guasto resta in quarantena', () => {
  const st = memoryStorage({ [KEYS.save]: 'non è json' });
  const store = createSaveStore(st, { now: fixedNow });
  const r = store.load();
  assert.equal(r.status, 'illeggibile');
  assert.ok(JSON.parse(st.getItem(KEYS.quarantine)).text.includes('non è json'));
  assert.equal(store.load().status, 'nessuno');
});

test('un salvataggio di una versione futura non si carica e non si cancella dalla quarantena', () => {
  const st = memoryStorage({ [KEYS.save]: JSON.stringify({ ...sampleSave(), version: SAVE_VERSION + 1 }) });
  const r = createSaveStore(st, { now: fixedNow }).load();
  assert.equal(r.status, 'illeggibile');
  assert.match(r.reason, /versione/);
  assert.ok(st.getItem(KEYS.quarantine));
});

test('la catena di migrazioni porta una versione vecchia alla corrente senza perdere campi', () => {
  // Migrazioni di prova: v1 -> v2 rinomina un campo, v2 -> v3 ne aggiunge uno. I campi ignoti restano.
  const migrations = {
    1: (s) => { const { checkpoint, ...rest } = s; return { ...rest, version: 2, resumeAt: checkpoint }; },
    2: (s) => ({ ...s, version: 3, difficulty: 'normale' }),
  };
  const old = { ...sampleSaveV1(), campoFuturo: { x: 1 } };
  const out = migrate(old, migrations, 3);
  assert.equal(out.version, 3);
  assert.equal(out.resumeAt, 'ponte:inizio');
  assert.equal(out.difficulty, 'normale');
  assert.deepEqual(out.campoFuturo, { x: 1 });
  assert.deepEqual(out.party, old.party);
  assert.deepEqual(out.cantario, old.cantario);
  assert.equal(old.version, 1, 'la migrazione non muta l\'ingresso');
});

test('un salvataggio v1 si carica come v2 senza perdere campi (PERSISTENZA §7, INV)', () => {
  assert.equal(SAVE_VERSION, 2);
  const v1 = { ...sampleSaveV1(), campoFuturo: { x: 1 } };
  v1.extra.posizione = { x: 3, z: 0.2 };
  const st = memoryStorage({ [KEYS.save]: JSON.stringify(v1) });
  const r = createSaveStore(st, { now: fixedNow }).load();
  assert.equal(r.status, 'ok');
  assert.equal(r.migratedFrom, 1);
  assert.equal(r.save.version, 2);
  for (const k of Object.keys(v1)) if (k !== 'version') assert.deepEqual(r.save[k], v1[k], `campo ${k}`);
  assert.equal(r.save.concluso, null);
  assert.equal(r.save.riprova, null);
  assert.equal(r.save.riprovaScontro, null);
  assert.equal(r.save.minutiNove, 0);
  assert.deepEqual(validate(r.save), []);
});

test('migrazione 1 → 2: un finale già scritto nel Cantario diventa `concluso`', () => {
  const v1 = sampleSaveV1();
  v1.cantario.ending = 'B';
  const out = migrate(v1);
  assert.equal(out.concluso, 'B');
  assert.equal(v1.version, 1, 'la migrazione non muta l\'ingresso');
  assert.equal(MIGRATIONS[1]({ ...sampleSaveV1() }).concluso, null);
});

test('il punto `riprova` (stato del motore e della storia) sopravvive a scrittura e lettura', () => {
  const battle = createBattle('E1', {}, 7);
  const s = sampleSave();
  s.checkpoint = 'ponte:e1';
  s.riprova = { scontro: 'E1', checkpoint: 'ponte:e1', punto: retryPoint(battle, 'corrente'), storia: '{"flow":"x"}' };
  s.minutiNove = 125_000;
  const store = createSaveStore(memoryStorage(), { now: fixedNow });
  store.write(s);
  const r = store.load();
  assert.equal(r.status, 'ok');
  assert.deepEqual(r.save.riprova, s.riprova);
  assert.equal(r.save.minutiNove, 125_000);
  assert.ok(validate({ ...s, riprova: { scontro: 'E1' } }).some((p) => p.includes('riprova')));
  assert.ok(validate({ ...s, minutiNove: -1 }).some((p) => p.includes('NOVE')));
  assert.ok(validate({ ...s, concluso: 'D' }).some((p) => p.includes('concluso')));
});

test('migrazione mancante o errata: errore esplicito', () => {
  assert.throws(() => migrate({ version: 1 }, {}, 2), (e) => e instanceof SaveError && e.code === 'migrazione_mancante');
  assert.throws(() => migrate({ version: 1 }, { 1: (s) => s }, 2), (e) => e.code === 'migrazione_errata');
  assert.throws(() => migrate({}, {}, 1), (e) => e.code === 'senza_versione');
});

test('il finale A cancella i testi e conserva i titoli (D-01); la convalida lo accetta solo per A', () => {
  const s = eraseCantario(sampleSave());
  assert.deepEqual(validate(s), []);
  assert.equal(s.cantario.entries[0].title, 'Il rintocco piccolo');
  assert.equal(s.cantario.entries[0].text, '');
  assert.equal(s.cantario.erased, true);
  assert.equal(s.concluso, 'A');
  const wrong = { ...s, cantario: { ...s.cantario, ending: 'B' } };
  assert.ok(validate(wrong).some((p) => p.includes('finale A')));
});

test('«Ricomincia da zero» toglie la partita ma lascia le impostazioni', () => {
  const st = memoryStorage();
  const store = createSaveStore(st, { now: fixedNow });
  store.write(sampleSave());
  store.saveSettings({ ...DEFAULT_SETTINGS, reduceFlash: true });
  store.wipe();
  assert.equal(store.load().status, 'nessuno');
  assert.equal(store.loadSettings().reduceFlash, true);
});

test('impostazioni corrotte o con tipi sbagliati: si torna ai valori predefiniti, campo per campo', () => {
  const st = memoryStorage({ [KEYS.settings]: JSON.stringify({ musicVolume: 7, sfxVolume: 'forte', textSpeed: 'warp', reduceFlash: true }) });
  const s = createSaveStore(st).loadSettings();
  assert.equal(s.musicVolume, 1);
  assert.equal(s.sfxVolume, DEFAULT_SETTINGS.sfxVolume);
  assert.equal(s.textSpeed, 'normale');
  assert.equal(s.reduceFlash, true);
});

test('proprietà: qualunque stato valido del party e del Cantario sopravvive a scrittura e lettura', () => {
  const frag = fc.constantFrom('missing', 'kept', 'kaelen', 'lyra', 'nove');
  const hero = fc.record({ hp: fc.option(fc.integer({ min: 0, max: 999 }), { nil: null }), gauge: fc.integer({ min: 0, max: 100 }) });
  const entry = fc.record({
    id: fc.constantFrom('F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7'),
    title: fc.string({ maxLength: 40 }),
    text: fc.string({ maxLength: 200 }),
    state: fc.constantFrom('letto', 'custodito', 'incastonato', 'bruciato', 'testimonianza'),
  });
  fc.assert(fc.property(
    fc.record({ kaelen: hero, lyra: hero, nove: hero }),
    fc.tuple(frag, frag, frag, frag, frag, frag, frag),
    fc.array(entry, { maxLength: 7 }),
    fc.constantFrom(1, 2, 3),
    fc.integer({ min: 0, max: 10_000_000 }),
    (heroes, fs, entries, act, playtimeMs) => {
      const s = newSave(NOW);
      s.party = {
        heroes,
        fragments: Object.fromEntries(fs.map((f, i) => [`F${i + 1}`, f])),
        flags: { pact: false, vigil: null },
        items: { tonic: 1, ember: 0 },
      };
      s.cantario.entries = entries;
      s.act = act;
      s.playtimeMs = playtimeMs;
      const store = createSaveStore(memoryStorage(), { now: fixedNow });
      store.write(s);
      const r = store.load();
      assert.equal(r.status, 'ok');
      assert.deepEqual(r.save, { ...s, updatedAt: NOW });
    },
  ), { numRuns: 300 });
});

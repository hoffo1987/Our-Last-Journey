// Tabella evento → suono: ogni evento del motore ha una sorte dichiarata, ogni suono citato esiste.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { EV } from '../src/combat/events.js';
import { CADENZA_DUCK_DB, CADENZA_MS, COMBAT_MAP, SILENT_EVENTS, soundsFor } from '../src/audio/combat_map.js';
import { CUES, SFX } from '../src/data/music/cues.js';

const root = new URL('../', import.meta.url);
const fragment = JSON.parse(readFileSync(new URL('assets/manifest.d/audio.json', root), 'utf8'));
const inManifest = new Map(fragment.assets.map((a) => [a.id, a]));

const CAMPIONI = { // un carico plausibile per tipo, dai commenti di src/combat/events.js
  [EV.DAMAGE]: { sourceId: 'kaelen', targetId: 'sordina-1', amount: 30, crit: false },
  [EV.ACTION]: { unitId: 'nove', abilityId: 'n_arc' },
  [EV.SFIATO]: { unitId: 'nove', forced: true, notes: ['E4', 'G4', 'A4'] },
};

test('ogni tipo di evento è mappato oppure è nell\'elenco esplicito dei silenziosi', () => {
  const tutti = Object.values(EV);
  for (const t of tutti) assert.ok((t in COMBAT_MAP) !== SILENT_EVENTS.includes(t), t);
  for (const t of Object.keys(COMBAT_MAP)) assert.ok(tutti.includes(t), `tipo sconosciuto nella tabella: ${t}`);
});

test('ogni suono prodotto dalla tabella esiste fra gli effetti', () => {
  for (const t of Object.keys(COMBAT_MAP)) {
    for (const carico of [CAMPIONI[t] ?? {}, { crit: true }, { unitId: 'nove' }]) {
      const r = soundsFor(t, carico);
      if (!r) continue;
      for (const s of r.sfx ?? []) assert.ok(SFX[s.id], `${t} → ${s.id}`);
    }
  }
});

test('danno: colpo e critico (le barriere sono uscite dal kit: voce 1b-13)', () => {
  assert.deepEqual(soundsFor(EV.DAMAGE, { crit: false }).sfx.map((s) => s.id), ['colpo']);
  assert.deepEqual(soundsFor(EV.DAMAGE, { crit: true }).sfx.map((s) => s.id), ['colpo-critico']);
});

test('nessuna voce per eventi che il motore non emette più (Saldo, Incrinato, barriera, rianimazione)', () => {
  for (const nome of ['BRACE', 'CRACKED', 'BARRIER', 'REVIVE']) assert.equal(EV[nome], undefined, nome);
  for (const tipo of ['brace', 'cracked', 'barrier', 'revive', 'timeline_delay', 'timeline_haste', 'broken']) {
    assert.ok(!(tipo in COMBAT_MAP), tipo);
    assert.equal(soundsFor(tipo, {}), null);
  }
});

test('voce 1b-21: gli eventi nuovi del motore per l’Atto I hanno una sorte dichiarata; quelli tolti non hanno voce', () => {
  // Nuovi: caduta e decisione su F1, ripresa, tentativo perso, lucchetto dell'Indugio.
  for (const nome of ['FRAGMENT_FOUND', 'FRAGMENT_DECISION', 'RETRY_POINT', 'ATTEMPT_LOST', 'INDUGIO_LUCCHETTO', 'VAMPATA', 'FRAGMENT_EMBEDDED']) {
    assert.equal(typeof EV[nome], 'string', nome);
    assert.ok((EV[nome] in COMBAT_MAP) !== SILENT_EVENTS.includes(EV[nome]), nome);
  }
  // F1 si stacca dalla campana: un rintocco, più piano dell'Infranto che lo precede.
  const r = soundsFor(EV.FRAGMENT_FOUND, { fragment: 'F1', heroId: 'kaelen', unitId: 'e7' });
  assert.deepEqual(r.sfx.map((s) => s.id), ['campana-ponte']);
  assert.ok(r.sfx[0].gain < 1 && r.sfx[0].delayMs > 0);
  for (const nome of ['FRAGMENT_DECISION', 'RETRY_POINT', 'ATTEMPT_LOST', 'INDUGIO_LUCCHETTO', 'VAMPATA']) assert.equal(soundsFor(EV[nome], {}), null, `${nome} è silenzioso per scelta`);
  // Tolti dalla voce 1b-05: la Vampata non ha più prezzo di Registro o di Eclissi.
  for (const nome of ['REGISTRO_BURN', 'ECLIPSE_FED']) assert.equal(EV[nome], undefined, nome);
  for (const tipo of ['registro_burn', 'eclipse_fed']) { assert.ok(!(tipo in COMBAT_MAP), tipo); assert.equal(soundsFor(tipo, {}), null); }
});

test('le meccaniche-firma hanno ciascuna il suo suono', () => {
  const atteso = {
    [EV.INFRANTO]: 'infranto', [EV.RESONANCE_REDUCED]: 'risonanza-incrinata', [EV.COUNTER]: 'contrattacco',
    [EV.INDUGIO]: 'ritardo', [EV.SPRONE]: 'anticipo', [EV.SFIATO]: 'sfiato', [EV.KO]: 'ko', [EV.CADENZA]: 'cadenza',
  };
  for (const [t, id] of Object.entries(atteso)) assert.equal(soundsFor(t, {}).sfx[0].id, id, t);
});

test('Cadenza Finale: suono e ducking di −6 dB per la durata della mossa (A5)', () => {
  const r = soundsFor(EV.CADENZA, { unitId: 'kaelen' });
  assert.deepEqual(r.duck, { db: CADENZA_DUCK_DB, ms: CADENZA_MS });
  assert.equal(CADENZA_DUCK_DB, -6);
  assert.ok(CADENZA_MS >= 1000);
});

test('il servo è solo di NOVE; eventi sconosciuti o carichi rotti non lanciano', () => {
  assert.equal(soundsFor(EV.ACTION, { unitId: 'kaelen' }), null);
  assert.equal(soundsFor(EV.ACTION, { unitId: 'nove' }).sfx[0].id, 'servo');
  assert.equal(soundsFor('inesistente', {}), null);
  assert.equal(soundsFor(EV.TURN_START, {}), null);
  assert.doesNotThrow(() => soundsFor(EV.DAMAGE, null));
  assert.doesNotThrow(() => soundsFor(EV.ACTION, undefined));
});

test('l\'elenco minimo degli effetti della slice c\'è tutto', () => {
  const minimo = ['ui-sposta', 'ui-conferma', 'ui-annulla', 'colpo', 'colpo-critico', 'risonanza-incrinata', 'infranto',
    'contrattacco', 'barriera', 'ritardo', 'anticipo', 'sfiato', 'cadenza', 'ko', 'campana-ponte', 'passi-pietra'];
  for (const id of minimo) assert.ok(SFX[id]?.assets.length >= 1, id);
});

test('ogni file citato da brani ed effetti è nel frammento di manifesto, esiste e ha la provenienza', () => {
  const prov = readFileSync(new URL('assets/provenance/audio.json', root), 'utf8');
  const ids = [...Object.values(CUES).flatMap((c) => c.stems.map((s) => s.asset)), ...Object.values(SFX).flatMap((d) => d.assets)];
  for (const id of ids) {
    const a = inManifest.get(id);
    assert.ok(a, `${id} nel manifesto`);
    assert.equal(a.type, 'audio');
    assert.ok(existsSync(new URL(a.url, root)), a.url);
    assert.ok(prov.includes(`"${a.provenance.split('#')[1]}"`), a.provenance);
    assert.ok(prov.includes(`"${a.url}"`), `${a.url} elencato nella provenienza`);
  }
  // e nessun file audio nel manifesto resta senza uso
  for (const a of fragment.assets) assert.ok(ids.includes(a.id), `${a.id} non è usato da nessun cue o effetto`);
  assert.equal(inManifest.get('musica-titolo').group, 'avvio');
});

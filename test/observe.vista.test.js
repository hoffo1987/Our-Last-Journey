// Voce 1b-20 (PIANO_1B): la vista `observe()` è il contratto fra il motore e l'interfaccia di battaglia.
// Questo test tiene fermo l'elenco dei campi scritto in testa a src/combat/observe.js:
//  - la vista ha esattamente quei campi (uno in più o in meno fa fallire il test: il contratto si cambia qui);
//  - ciò che il giocatore non vede non è nella vista, in nessuna forma;
//  - due stati che differiscono solo per ciò che è nascosto danno la stessa vista.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createBattle, applyAction, runEnemyTurn, observe, observePreview, isOver, cloneState } from '../src/combat/index.js';
import { ENCOUNTERS } from '../src/data/combat/encounters.js';
import { RULES } from '../src/data/combat/rules.js';
import { POLICIES } from '../sim/policies.js';
import { makeRng } from '../src/combat/rng.js';
import { KEPT } from './support/harness.js';

const CONTRATTO = {
  vista: ['encounterId', 'wave', 'tempo', 'over', 'overReason', 'turnCount', 'actorId', 'actorSide', 'eclipse', 'registro', 'decisione', 'caduta',
    'ancore', 'ripresa', 'diTurno', 'heroes', 'enemies', 'ordito', 'legalActions', 'items', 'fragments', 'notions', 'controcanto'],
  casella: ['slot', 'masked', 'unitId', 'side', 'telegraph', 'targets', 'lucchetto', 'ancora'],
  eroe: ['id', 'name', 'alive', 'erased', 'hp', 'maxHp', 'atk', 'def', 'speed', 'posture', 'heat', 'overheated', 'sustained', 'gauge', 'covered',
    'clarity', 'vampataUsata', 'incastonati', 'lastAction'],
  nemico: ['id', 'defId', 'name', 'family', 'boss', 'phase', 'hp', 'maxHp', 'shield', 'maxShield', 'infranto', 'lucchetto', 'notes', 'rage', 'guard',
    'known', 'telegraph', 'telegraphHidden', 'telegraphTargets', 'prossimoColpo'],
  azione: ['type', 'id', 'target', 'fragment', 'name', 'free', 'support', 'riceve', 'notion', 'evidenziata', 'flagged'],
  azioneObbligatori: ['type', 'name', 'free', 'support', 'riceve', 'notion', 'evidenziata', 'flagged'],
  eclipse: ['stage', 'effectiveStage', 'clear', 'anchors'],
  decisione: ['fragment', 'title', 'heroId', 'heroName', 'notion', 'notionText'],
  controcanto: ['unlocked', 'ready', 'cost', 'usesLeft'],
  telegraph: ['abilityId', 'name', 'area'],
  prossimoColpo: ['abilityId', 'name', 'area', 'heavy', 'annuncia'],
};
// Nomi di campo che nella vista non devono comparire a nessuna profondità.
const NASCOSTI = ['rng', 'seed', 'at', 'seq', 'dopo', 'now', 'pattern', 'step', 'charging', 'revealed', 'weak', 'resist', 'absorb', 'crit', 'cadGain',
  'heroHpFloor', 'cadeSoloInfranto', 'giaInfranto', 'counter', 'sinceErase', 'lastHeroActor', 'controcantoUses', 'rank', 'json', 'base',
  'enemyCount', 'turnFlags', 'openingEvents', 'party', 'units', 'resisteIndugio'];
// (weak/resist/absorb compaiono solo dentro `known`, che contiene le relazioni scoperte: lì sono ammessi.)

const uguali = (a, b, cosa) => assert.deepEqual([...a].sort(), [...b].sort(), cosa);

function controllaForma(v, dove) {
  uguali(Object.keys(v), CONTRATTO.vista, `${dove}: campi della vista`);
  assert.equal(v.ordito.length, RULES.orditoSlots);
  for (const c of v.ordito) uguali(Object.keys(c), CONTRATTO.casella, `${dove}: casella`);
  for (const h of v.heroes) uguali(Object.keys(h), CONTRATTO.eroe, `${dove}: eroe`);
  for (const e of v.enemies) {
    uguali(Object.keys(e), CONTRATTO.nemico, `${dove}: nemico`);
    if (e.known) uguali(Object.keys(e.known), ['weak', 'resist', 'absorb', 'neutral'], `${dove}: known`);
    if (e.telegraph) uguali(Object.keys(e.telegraph), CONTRATTO.telegraph, `${dove}: telegraph`);
    if (e.prossimoColpo) uguali(Object.keys(e.prossimoColpo), CONTRATTO.prossimoColpo, `${dove}: prossimoColpo`);
  }
  for (const a of v.legalActions) {
    for (const k of Object.keys(a)) assert.ok(CONTRATTO.azione.includes(k), `${dove}: campo imprevisto dell'azione: ${k}`);
    for (const k of CONTRATTO.azioneObbligatori) assert.ok(k in a, `${dove}: all'azione manca ${k}`);
  }
  uguali(Object.keys(v.eclipse), CONTRATTO.eclipse, `${dove}: eclipse`);
  uguali(Object.keys(v.controcanto), CONTRATTO.controcanto, `${dove}: controcanto`);
  uguali(Object.keys(v.ancore), ['tenute', 'max'], `${dove}: ancore`);
  uguali(Object.keys(v.registro), ['active'], `${dove}: registro`);
  if (v.decisione) uguali(Object.keys(v.decisione), CONTRATTO.decisione, `${dove}: decisione`);
  if (v.caduta) uguali(Object.keys(v.caduta), ['fragment', 'heroId'], `${dove}: caduta`);
  if (v.ripresa) uguali(Object.keys(v.ripresa), ['kind', 'tempo'], `${dove}: ripresa`);
  if (v.diTurno) uguali(Object.keys(v.diTurno), ['unitId', 'side'], `${dove}: diTurno`);
}

function controllaNascosti(x, dove, percorso = '') {
  if (x === null || typeof x !== 'object') return;
  if (Array.isArray(x)) { x.forEach((y, i) => controllaNascosti(y, dove, `${percorso}[${i}]`)); return; }
  for (const k of Object.keys(x)) {
    const dentroKnown = /\.known$/.test(percorso) && ['weak', 'resist', 'absorb'].includes(k);
    if (!dentroKnown) assert.ok(!NASCOSTI.includes(k), `${dove}: campo nascosto nella vista: ${percorso}.${k}`);
    controllaNascosti(x[k], dove, `${percorso}.${k}`);
  }
}

/** Visita le viste di una battaglia intera. */
function visita(encounterId, party, seed, policy, fn) {
  let s = createBattle(encounterId, party, seed);
  const ctx = { rng: makeRng(seed + 1), memory: {}, preview: null };
  for (let g = 0; g < 4000 && !isOver(s); g++) {
    const v = observe(s);
    fn(v, s);
    if (v.actorSide === 'hero') { const cur = s; ctx.preview = (a) => observePreview(cur, a); s = applyAction(s, policy.decide(v, ctx)).state; } else s = runEnemyTurn(s).state;
  }
  fn(observe(s), s);
  return s;
}

test('1b-20: la vista ha esattamente i campi del contratto, e niente di ciò che è nascosto (400 battaglie)', () => {
  const viste = { n: 0, decisione: 0, sagome: 0, ancore: 0, evidenziate: 0 };
  const scontri = Object.keys(ENCOUNTERS);
  for (let i = 0; i < 400; i++) {
    const enc = scontri[i % scontri.length];
    const party = i % 3 === 0 ? {} : { fragments: i % 3 === 1 ? KEPT : { ...KEPT, F1: 'kaelen', F4: 'lyra' }, flags: { pact: i % 2 === 0 }, items: { tonic: 2 } };
    const pol = [() => POLICIES.random(), () => POLICIES.expert({ vampata: 'emergency' }), () => POLICIES.greedy(), () => POLICIES.imperfect()][i % 4]();
    visita(enc, party, 5000 + i, pol, (v, s) => {
      const dove = `${enc} seme ${5000 + i} turno ${s.turnCount}`;
      controllaForma(v, dove);
      controllaNascosti(v, dove);
      viste.n++;
      if (v.decisione) viste.decisione++;
      if (v.ordito.some((c) => c.masked)) viste.sagome++;
      if (v.ordito.some((c) => c.ancora)) viste.ancore++;
      if (v.legalActions.some((a) => a.evidenziata)) viste.evidenziate++;
      // Sagome: lo schieramento si vede, chi è e che colpo porta no.
      for (const c of v.ordito) if (c.masked) { assert.equal(c.unitId, null); assert.equal(c.telegraph, null); assert.ok(c.side === 'hero' || c.side === 'enemy'); assert.equal(c.ancora, false); }
      // Il conto «n/7» e le caselle tenute dicono la stessa cosa.
      assert.equal(v.ancore.max, 7);
      assert.equal(v.ancore.tenute, Object.values(v.fragments).filter((x) => x === 'kept').length);
      assert.ok(v.ordito.filter((c) => c.ancora).length <= v.ancore.tenute);
      // Senza F1, `known` contiene solo ciò che è stato scoperto colpendo.
      if (!v.notions.includes('tutteDebolezze')) for (const e of v.enemies) if (e.known) {
        const u = s.units.find((x) => x.id === e.id);
        for (const rel of ['weak', 'resist', 'absorb', 'neutral']) for (const el of e.known[rel]) assert.equal(u.revealed[el], rel, `${dove}: ${e.id} ${el}`);
      }
      // Senza F2 e F7, niente bersagli e niente prossimo colpo.
      if (!v.notions.includes('bersagliAnnunciati')) { for (const e of v.enemies) assert.equal(e.telegraphTargets, null); for (const c of v.ordito) assert.equal(c.targets, null); }
      if (!v.notions.includes('prossimoColpo')) for (const e of v.enemies) assert.equal(e.prossimoColpo, null);
      // Gli incastoni contati accanto a ogni eroe.
      for (const h of v.heroes) assert.equal(h.incastonati, Object.values(v.fragments).filter((x) => x === h.id).length);
    });
  }
  assert.ok(viste.n > 10000, `viste controllate: ${viste.n}`);
  assert.ok(viste.decisione >= 50 && viste.sagome > 100 && viste.ancore > 100 && viste.evidenziate > 20, JSON.stringify(viste));
});

test('1b-20: due stati che differiscono solo per ciò che è nascosto danno la stessa vista; la vista non è lo stato', () => {
  for (let i = 0; i < 60; i++) {
    const enc = ['E1', 'E2', 'E3', 'E4'][i % 4];
    let s = createBattle(enc, i % 2 ? { fragments: { F4: 'kept', F6: 'kept' } } : {}, 300 + i);
    const ctx = { rng: makeRng(i), memory: {}, preview: null };
    for (let g = 0; g < 6 + (i % 9) && !isOver(s); g++) s = s.units.find((u) => u.id === s.current).side === 'hero' ? applyAction(s, POLICIES.random().decide(observe(s), ctx)).state : runEnemyTurn(s).state;
    if (isOver(s)) continue;
    const base = JSON.stringify(observe(s));
    const t = cloneState(s);
    t.rng = [1, 2, 3, 4]; t.seed = 99; // il caso
    for (const u of t.units) if (u.side === 'enemy') {
      u.atk += 50; u.def += 7; u.crit = 0.9; // statistiche dei nemici
      if (!u.charging) u.step += 1; // dove sono nel loro ciclo (senza F7 non si vede)
      for (const el of ['fire', 'ice', 'lightning', 'light', 'physical']) if (!(el in u.revealed) && !u.weak.includes(el)) { u.weak.push(el); break; } // una debolezza non scoperta (senza F1)
    }
    t.eclipse.sinceErase += 1; t.lastHeroActor = 'lyra'; t.enemyCount += 3;
    assert.equal(JSON.stringify(observe(t)), base, `${enc}, caso ${i}`);
    // La vista è un oggetto nuovo: modificarla non tocca lo stato.
    const prima = JSON.stringify(s);
    const v = observe(s);
    v.heroes[0].hp = -1; v.ordito.length = 0; v.fragments.F1 = 'kept'; v.items.tonic = 9; v.enemies.forEach((e) => { if (e.known) e.known.weak.push('x'); });
    assert.equal(JSON.stringify(s), prima);
    assert.equal(JSON.stringify(observe(s)), base);
  }
});

test('1b-20: in E1 la vista dice il tempo, la decisione su F1 con il nome di chi riceve, e da dove ripartirebbe «Riprova»', () => {
  const tempi = new Set();
  let decisioni = 0;
  for (let i = 0; i < 40; i++) {
    visita('E1', {}, 100 + i, i % 2 ? POLICIES.expert() : POLICIES.random(), (v, s) => {
      if (v.over) return;
      tempi.add(v.tempo);
      assert.equal(v.tempo, ENCOUNTERS.E1.waves[v.wave].tempo);
      assert.deepEqual(v.ripresa, { kind: v.tempo === 1 ? 'scontro' : 'tempo', tempo: v.tempo });
      assert.equal(v.heroes.length, [1, 2, 3, 3][v.wave], 'solo gli eroi presenti');
      if (v.decisione) {
        decisioni++;
        assert.equal(v.decisione.heroId, v.actorId);
        assert.equal(v.decisione.heroName, v.heroes.find((h) => h.id === v.actorId).name);
        assert.deepEqual(v.legalActions.map((a) => [a.name, a.riceve, a.notion]), [[`Incastona in ${v.decisione.heroName}`, v.actorId, 'tutteDebolezze'], ['Custodisci', null, 'tutteDebolezze']]);
        assert.deepEqual(v.caduta, { fragment: 'F1', heroId: v.actorId });
      }
      if (!s.caduta) assert.equal(v.caduta, null);
    });
  }
  assert.deepEqual([...tempi].sort(), [1, 2, 3, 4]);
  assert.equal(decisioni, 40);
  for (const id of ['E2', 'E3', 'E4']) { const v = observe(createBattle(id, {}, 1)); assert.equal(v.tempo, null); assert.deepEqual(v.ripresa, { kind: 'scontro', tempo: null }); }
});

test('1b-20: il contratto è scritto in testa a observe.js (che cosa si vede, che cosa no)', () => {
  const testo = readFileSync(new URL('../src/combat/observe.js', import.meta.url), 'utf8');
  const testa = testo.slice(0, testo.indexOf('import '));
  assert.match(testa, /CONTRATTO DELLA VISTA/);
  assert.match(testa, /CHE COSA IL GIOCATORE VEDE/);
  assert.match(testa, /CHE COSA NON VEDE/);
  // Ogni campo del contratto è nominato nel commento.
  for (const k of [...CONTRATTO.vista, ...CONTRATTO.casella, ...CONTRATTO.eroe, ...CONTRATTO.nemico, ...CONTRATTO.azione, ...CONTRATTO.decisione]) {
    assert.ok(new RegExp(`\\b${k}\\b`).test(testa), `il commento in testa a observe.js non nomina «${k}»`);
  }
});

// Voci 1b-12, 1b-13, 1b-14 (PIANO_1B): il kit degli eroi è la tabella unica di NARRATIVA §5.8.
//  - per ogni azione, l'intacco della Risonanza è quello della tabella (per eroe, elemento, postura);
//  - nessun'altra azione è disponibile a Kaelen, Lyra e NOVE;
//  - l'Indugio si misura in caselle, sposta esattamente quelle dichiarate, e non si ripete (lucchetto);
//  - ogni azione che ha NOVE per bersaglio ne regge il calore.
// La tabella qui sotto è scritta a mano dalla narrativa: è l'oracolo, non una copia dei dati.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createBattle, applyAction, runEnemyTurn, observe, observePreview, previewOrdito, getLegalActions, isOver, cloneState,
} from '../src/combat/index.js';
import { RULES } from '../src/data/combat/rules.js';
import { ABILITIES, ITEMS } from '../src/data/combat/abilities.js';
import { HEROES, HERO_IDS } from '../src/data/combat/heroes.js';
import { ENEMIES } from '../src/data/combat/enemies.js';
import { intacco } from '../src/combat/damage.js';
import { makeRng } from '../src/combat/rng.js';
import { POLICIES } from '../sim/policies.js';
import { bossParty } from '../sim/scenarios.js';
import { unit, ids, ofType, advanceTo, KEPT } from './support/harness.js';

// NARRATIVA §5.8, colonna «Intacca la Risonanza?»: [eroe, azione, postura, sul debole?, intacco atteso].
// `null` come postura = l'eroe non ha posture. Le azioni senza elemento stanno in SENZA_COLPO.
const TABELLA = [
  ['kaelen', 'k_strike', 'egida', false, 0], ['kaelen', 'k_strike', 'egida', true, 0], // Colpo: solo in Affondo
  ['kaelen', 'k_strike', 'affondo', false, 1], ['kaelen', 'k_strike', 'affondo', true, 1],
  ['kaelen', 'k_cleave', 'affondo', false, 2], ['kaelen', 'k_cleave', 'affondo', true, 2], // Spaccata: sì, di 2
  ['kaelen', 'k_step', 'egida', false, 3], ['kaelen', 'k_step', 'affondo', false, 3], ['kaelen', 'k_step', 'affondo', true, 3], // Passo Avanti: sì, di 3
  ['lyra', 'l_ray', null, false, 0], ['lyra', 'l_ray', null, true, 0], // Lyra: mai, nemmeno sulla debolezza
  ['lyra', 'l_frost', null, false, 0], ['lyra', 'l_frost', null, true, 0],
  ['lyra', 'l_now', null, false, 0], ['lyra', 'l_now', null, true, 0],
  ['nove', 'n_arc', null, false, 0], ['nove', 'n_arc', null, true, 1], // NOVE: di 1 se è una debolezza
  ['nove', 'n_jet', null, false, 0], ['nove', 'n_jet', null, true, 1],
  ['nove', 'n_surge', null, false, 0], ['nove', 'n_surge', null, true, 1],
  ['nove', 'n_full', null, false, 0], ['nove', 'n_full', null, true, 1],
];
const SENZA_COLPO = ['k_cover', 'l_indugio', 'l_sprone', 'l_heal', 'n_vent', 'chiama']; // «no» nella tabella
// Tutto ciò che un eroe può fare in battaglia (§5.8), per eroe: abilità e Cadenza.
const KIT = {
  kaelen: ['k_strike', 'k_cleave', 'k_cover', 'k_step', 'chiama'],
  lyra: ['l_ray', 'l_frost', 'l_indugio', 'l_sprone', 'l_heal', 'l_now', 'chiama'],
  nove: ['n_arc', 'n_jet', 'n_surge', 'n_vent', 'n_full', 'chiama'],
};

/** Stato al turno di `heroId` in PROVA, con Cadenza piena, e1 a Risonanza 5 e debole o no a `element`. */
function banco(heroId, posture, element, weak) {
  const s = cloneState(advanceTo(createBattle('PROVA', {}, 4), heroId, (x) => getLegalActions(x, x.current).find((a) => a.id === 'chiama')));
  const h = unit(s, heroId);
  h.gauge = RULES.cadenza.max; h.heat = 0;
  if (posture) h.posture = posture;
  for (const e of s.units.filter((u) => u.side === 'enemy')) {
    e.maxShield = 5; e.shield = 5; e.hp = e.maxHp = 100000;
    e.weak = weak ? [element] : []; e.resist = []; e.absorb = [];
  }
  return s;
}

test('kit: per ogni azione, l’intacco della Risonanza è quello della tabella di NARRATIVA §5.8 (eseguito dal motore)', () => {
  for (const [hero, id, posture, weak, atteso] of TABELLA) {
    const ab = ABILITIES[id];
    const s = banco(hero, posture, ab.element, weak);
    const target = ab.target === 'allEnemies' ? null : 'e1';
    const r = applyAction(s, { type: 'ability', id, target });
    const colpiti = ab.target === 'allEnemies' ? ['e1', 'e2', 'e3'] : ['e1'];
    for (const e of ['e1', 'e2', 'e3']) {
      assert.equal(5 - unit(r.state, e).shield, colpiti.includes(e) ? atteso : 0, `${hero} ${ab.name} (${posture ?? '—'}, ${weak ? 'debolezza' : 'neutro'}) su ${e}`);
    }
    assert.equal(ofType(r.events, 'damage').filter((d) => !d.reaction).length, colpiti.length, `${ab.name}: un colpo per bersaglio`);
    assert.equal(ofType(r.events, 'damage')[0].relation, weak ? 'weak' : 'neutral');
  }
  // La Scarica intacca solo chi è debole al Fulmine, non gli altri bersagli dello stesso colpo.
  const s = banco('nove', null, 'lightning', false);
  unit(s, 'e2').weak = ['lightning'];
  const r = applyAction(s, { type: 'ability', id: 'n_surge', target: null });
  assert.deepEqual(['e1', 'e2', 'e3'].map((e) => 5 - unit(r.state, e).shield), [0, 1, 0]);
});

test('kit: la tabella copre ogni azione con un elemento; le altre non intaccano; un colpo assorbito nemmeno', () => {
  const coperte = new Set(TABELLA.map((r) => r[1]));
  for (const h of HERO_IDS) {
    for (const id of [...HEROES[h].abilities, HEROES[h].cadenza]) {
      if (ABILITIES[id].element) assert.ok(coperte.has(id), `${id} manca dalla tabella`);
      else assert.ok(SENZA_COLPO.includes(id), `${id}: azione senza colpo non prevista`);
    }
  }
  for (const id of SENZA_COLPO) {
    const ab = ABILITIES[id];
    assert.equal(ab.element, undefined, id);
    assert.equal(ab.risonanza ?? ab.intaccaSuDebolezza, undefined, `${id} non intacca`);
  }
  // Solo le abilità di NOVE hanno `intaccaSuDebolezza`; solo quelle di Kaelen `risonanza`.
  for (const id of Object.keys(ABILITIES)) {
    const ab = ABILITIES[id];
    if (ab.intaccaSuDebolezza != null) assert.ok(KIT.nove.includes(id), `${id}: intaccaSuDebolezza fuori dal kit di NOVE`);
    if (ab.risonanza != null) assert.ok(KIT.kaelen.includes(id), `${id}: risonanza fuori dal kit di Kaelen`);
  }
  for (const id of Object.keys(ITEMS)) assert.equal(ITEMS[id].element, undefined, 'gli oggetti non colpiscono');
  // Funzione pura: assorbito ⇒ 0 sempre; il Controcanto intacca di quanto dice la regola, in ogni postura.
  const kA = { side: 'hero', posture: 'affondo' }, kE = { side: 'hero', posture: 'egida' };
  assert.equal(intacco(kA, ABILITIES.k_cleave, 'absorb'), 0);
  assert.equal(intacco({ side: 'hero' }, ABILITIES.n_jet, 'absorb'), 0);
  assert.equal(intacco({ side: 'hero' }, ABILITIES.n_jet, 'resist'), 0);
  assert.equal(intacco(kE, { element: 'physical', risonanza: RULES.controcanto.risonanza }, 'neutral'), RULES.controcanto.risonanza);
  assert.equal(intacco(kA, { element: 'physical', risonanza: RULES.controcanto.risonanza }, 'neutral'), RULES.controcanto.risonanza, 'non si somma all’1 dell’Affondo');
  assert.ok(RULES.controcanto.risonanza > 0, 'Controcanto: «sì» nella tabella');
  assert.equal(intacco({ side: 'enemy' }, { element: 'physical' }, 'weak'), 0, 'i colpi dei nemici non intaccano');
});

test('kit: nessun’altra azione è disponibile a Kaelen, Lyra e NOVE (dati e azioni lecite, in ogni postura e stato)', () => {
  for (const h of HERO_IDS) assert.deepEqual([...HEROES[h].abilities, HEROES[h].cadenza].sort(), [...KIT[h]].sort(), `kit di ${h} nei dati`);
  assert.deepEqual(Object.keys(ITEMS), ['tonic'], 'il solo oggetto è il Tonico');
  // Le abilità degli eroi nei dati sono esattamente quelle dei tre kit: niente Saldo, barriere, Scintilla.
  const diEroi = Object.keys(ABILITIES).filter((id) => /^(k|l|n)_/.test(id) || id === 'chiama').sort();
  assert.deepEqual(diEroi, [...new Set(Object.values(KIT).flat())].sort());
  // Posture e vincoli della tabella.
  assert.deepEqual([ABILITIES.k_cleave.posture, ABILITIES.k_cleave.rank], ['affondo', 'heavy'], 'Spaccata: solo in Affondo, lenta');
  assert.deepEqual([ABILITIES.k_cover.posture, ABILITIES.k_cover.rank], ['egida', 'rapid'], 'Dietro di me: solo in Egida, rapida');
  assert.equal(ABILITIES.n_surge.rank, 'heavy', 'Scarica: lenta');
  assert.equal(ABILITIES.chiama.rank, 'rapid');
  // In gioco: per 300 battaglie casuali, ogni azione lecita di ogni eroe sta nel suo kit.
  const policy = POLICIES.random();
  const viste = { kaelen: new Set(), lyra: new Set(), nove: new Set() };
  for (let i = 0; i < 300; i++) {
    const enc = ['E1', 'E2', 'E3', 'E4', 'PROVA'][i % 5];
    let s = createBattle(enc, enc === 'E4' ? bossParty(i % 2 ? 'zero' : 'typical', true) : { fragments: KEPT, items: { tonic: 2 } }, 4000 + i);
    const ctx = { rng: makeRng(i), memory: {}, preview: null };
    for (let k = 0; k < 400 && !isOver(s); k++) {
      const u = unit(s, s.current);
      if (u.side !== 'hero') { s = runEnemyTurn(s).state; continue; }
      for (const a of getLegalActions(s, u.id)) {
        if (a.type === 'ability') { assert.ok(KIT[u.id].includes(a.id), `${u.id}: ${a.id} fuori dal kit`); viste[u.id].add(a.id); }
        else if (a.type === 'item') assert.equal(a.id, 'tonic');
        else assert.ok(['stance', 'embed', 'decisione', 'controcanto', 'pass'].includes(a.type), `tipo d'azione imprevisto: ${a.type}`);
        if (a.type === 'stance') assert.equal(u.id, 'kaelen', 'solo Kaelen ha posture');
        if (a.type === 'ability' && ABILITIES[a.id].posture) assert.equal(ABILITIES[a.id].posture, u.posture);
      }
      s = applyAction(s, policy.decide(observe(s), ctx)).state;
    }
  }
  for (const h of HERO_IDS) assert.deepEqual([...viste[h]].sort(), [...KIT[h]].sort(), `ogni azione del kit di ${h} è stata offerta almeno una volta`);
});

test('kit: Lyra non ha barriere e nessuno ha Saldo, Incrinato o rianimazioni (stato ed eventi)', () => {
  let s = createBattle('PROVA', { items: { tonic: 2 } }, 12);
  const policy = POLICIES.random();
  const ctx = { rng: makeRng(5), memory: {}, preview: null };
  const tipi = new Set();
  for (let k = 0; k < 300 && !isOver(s); k++) {
    const r = unit(s, s.current).side === 'hero' ? applyAction(s, policy.decide(observe(s), ctx)) : runEnemyTurn(s);
    for (const e of r.events) { tipi.add(e.type); assert.equal('absorbedByBarrier' in e, false); }
    s = r.state;
    for (const u of s.units) for (const k2 of ['barrier', 'braced', 'cracked']) assert.equal(k2 in u, false, `${u.id}.${k2}`);
    assert.equal('rimando' in s, false);
  }
  for (const t of ['barrier', 'brace', 'cracked', 'revive']) assert.equal(tipi.has(t), false, `evento ${t}`);
});

// ---------------------------------------------------------------- Indugio (voce 1b-13)
/** Caselle dichiarate dalla voce: valore dell'abilità, +1 con F4 custodito, −resistenza, minimo 1. */
function caselleDichiarate(state, targetId) {
  const f4 = state.party.fragments.F4 === 'kept' ? 1 : 0;
  return Math.max(RULES.indugioMin, ABILITIES.l_indugio.slots + f4 - (ENEMIES[unit(state, targetId).defId].resisteIndugio ?? 0));
}

test('Indugio: sposta il bersaglio esattamente delle caselle dichiarate, e non riordina nessun altro (oracolo di C1)', () => {
  assert.equal(ABILITIES.l_indugio.slots, 2, 'valore di partenza: 2 caselle');
  const policy = POLICIES.random();
  let provati = 0;
  const perCaselle = {};
  for (let i = 0; i < 400; i++) {
    const enc = ['PROVA', 'E2', 'E3', 'E4'][i % 4];
    const party = enc === 'E4' ? bossParty(['zero', 'typical', 'seven'][i % 3], false) : { fragments: i % 3 ? KEPT : {} };
    let s = createBattle(enc, party, 8000 + i);
    const ctx = { rng: makeRng(i), memory: {}, preview: null };
    for (let k = 0; k < 120 && !isOver(s); k++) {
      const u = unit(s, s.current);
      if (u.side !== 'hero') { s = runEnemyTurn(s).state; continue; }
      if (u.id === 'lyra') {
        for (const a of getLegalActions(s, 'lyra').filter((x) => x.id === 'l_indugio')) {
          // Riferimento: l'Ordito dopo un'azione di Lyra dello stesso rango che non sposta nessuno (il Raggio).
          const base = ids(previewOrdito(s, { type: 'ability', id: 'l_ray', target: a.target }, { slots: 24 }).after);
          const pv = previewOrdito(s, a, { slots: 24 });
          const dopo = ids(pv.after);
          const r = applyAction(s, a);
          const ev = ofType(r.events, 'indugio');
          assert.equal(ev.length, 1);
          // Una mossa che il Registro segnala è dimezzata, per difetto (anche le caselle dell'Indugio).
          const segnata = observe(s).legalActions.find((x) => x.id === 'l_indugio' && x.target === a.target).flagged;
          const dichiarate = segnata ? Math.floor(caselleDichiarate(s, a.target) * RULES.registro.effectMult) : caselleDichiarate(s, a.target);
          assert.deepEqual(ev[0], { type: 'indugio', targetId: a.target, slots: dichiarate }, `${enc} seme ${8000 + i}`);
          assert.equal(dopo.indexOf(a.target) - base.indexOf(a.target), dichiarate, `${enc} seme ${8000 + i} turno ${s.turnCount}: caselle nell’anteprima`);
          const senza = (l) => l.filter((id) => id !== a.target).slice(0, 12);
          const comuni = Math.min(senza(dopo).length, senza(base).length);
          assert.ok(comuni >= 6);
          assert.deepEqual(senza(dopo).slice(0, comuni), senza(base).slice(0, comuni), 'gli altri turni restano nello stesso ordine');
          const inCampo = new Set(r.state.units.filter((x) => x.alive && x.present).map((x) => x.id));
          if (!isOver(r.state)) assert.deepEqual(ids(previewOrdito(r.state, null, { slots: 23 }).before).filter((id) => inCampo.has(id)).slice(0, 12), dopo.filter((id) => inCampo.has(id)).slice(0, 12), 'l’anteprima è l’ordine eseguito');
          assert.equal(pv.shifts.find((x) => x.unitId === a.target)?.delta ?? 0, dichiarate, 'lo spostamento mostrato è quello dichiarato');
          assert.equal(unit(r.state, a.target).lucchetto, dichiarate > 0);
          assert.deepEqual(ofType(r.events, 'indugio_lucchetto').filter((e) => e.on), dichiarate > 0 ? [{ type: 'indugio_lucchetto', targetId: a.target, on: true, cause: 'indugio' }] : []);
          provati++; perCaselle[dichiarate] = (perCaselle[dichiarate] ?? 0) + 1;
        }
      }
      s = applyAction(s, policy.decide(observe(s), ctx)).state;
    }
  }
  assert.ok(provati > 1500, `Indugi provati: ${provati}`);
  for (const n of ['1', '2', '3']) assert.ok(perCaselle[n] > 0, `mai visto un Indugio di ${n} caselle (resistenza senza F4, base, F4 custodito)`);
  // I due nemici che resistono perdono una casella; nessuno scende sotto una.
  assert.deepEqual(Object.values(ENEMIES).filter((e) => e.resisteIndugio).map((e) => e.id).sort(), ['corista', 'malakor']);
});

test('Indugio non ripetibile (INV): un nemico col lucchetto non riceve mai un Indugio; il lucchetto cade quando agisce', () => {
  let indugi = 0, infranti = 0, negati = 0, tolti = 0;
  for (let i = 0; i < 500; i++) {
    const enc = ['PROVA', 'E2', 'E3', 'E4', 'E1'][i % 5];
    const policy = i % 2 ? POLICIES.random() : POLICIES.imperfect();
    let s = createBattle(enc, enc === 'E4' ? bossParty('typical', true) : { fragments: KEPT }, 12000 + i);
    const ctx = { rng: makeRng(i), memory: {}, preview: null };
    for (let k = 0; k < 500 && !isOver(s); k++) {
      const u = unit(s, s.current);
      const prima = s;
      let r;
      if (u.side === 'hero') {
        const bloccati = s.units.filter((e) => e.side === 'enemy' && e.alive && e.lucchetto).map((e) => e.id);
        const lecite = getLegalActions(s, u.id);
        for (const id of bloccati) {
          assert.ok(!lecite.some((a) => a.id === 'l_indugio' && a.target === id), `Indugio lecito su ${id} col lucchetto`);
          if (u.id === 'lyra' && !u.erased && !u.overheated) {
            assert.throws(() => applyAction(s, { type: 'ability', id: 'l_indugio', target: id }), /non legale/);
            negati++;
          }
        }
        ctx.preview = (x) => observePreview(prima, x);
        const a = policy.decide(observe(s), ctx);
        if (a.id === 'l_indugio') assert.equal(unit(s, a.target).lucchetto, false);
        r = applyAction(s, a);
      } else {
        // Il nemico che agisce (o perde il turno da Infranto) esce dal suo turno senza lucchetto.
        assert.equal(u.lucchetto, false, `${u.id}: al suo turno il lucchetto è già caduto`);
        r = runEnemyTurn(s);
      }
      // Un lucchetto cade solo all'inizio del turno del nemico che lo porta.
      for (const e of ofType(r.events, 'indugio_lucchetto').filter((x) => !x.on)) {
        tolti++;
        const iniziato = r.events.findIndex((x) => x.type === 'turn_start' && x.unitId === e.targetId);
        assert.ok(iniziato > r.events.indexOf(e), `${e.targetId}: lucchetto caduto fuori dal suo turno`);
      }
      // Il lucchetto messo da questa azione resta, a meno che il turno seguente sia proprio il suo (allora agisce e cade).
      const cadutoSubito = (id) => r.state.current === id && ofType(r.events, 'indugio_lucchetto').some((e) => e.targetId === id && !e.on);
      for (const e of ofType(r.events, 'indugio')) {
        indugi++;
        assert.equal(unit(prima, e.targetId).lucchetto, false, 'Indugio su un nemico già fermo');
        if (e.slots > 0) assert.ok(unit(r.state, e.targetId).lucchetto || cadutoSubito(e.targetId));
      }
      for (const e of ofType(r.events, 'infranto')) {
        infranti++;
        assert.ok(ofType(r.events, 'indugio_lucchetto').some((x) => x.targetId === e.targetId && x.on) || unit(prima, e.targetId).lucchetto, 'anche l’Infranto mette il lucchetto');
        if (unit(r.state, e.targetId).alive) assert.ok(unit(r.state, e.targetId).lucchetto || cadutoSubito(e.targetId));
      }
      // La vista porta il lucchetto: sul nemico e sulla sua prossima casella.
      if (!isOver(r.state)) {
        const v = observe(r.state);
        for (const e of v.enemies) {
          assert.equal(e.lucchetto, unit(r.state, e.id).lucchetto);
          const caselle = v.ordito.filter((c) => c.lucchetto);
          if (!e.lucchetto) assert.ok(!caselle.some((c) => c.unitId === e.id));
        }
        assert.ok(v.ordito.filter((c) => c.lucchetto).length <= v.enemies.filter((e) => e.lucchetto).length, 'al più una casella col lucchetto per nemico');
      }
      s = r.state;
    }
  }
  assert.ok(indugi > 300 && infranti > 100 && negati > 300 && tolti > 300, `indugi ${indugi}, infranti ${infranti}, negati ${negati}, lucchetti caduti ${tolti}`);
});

test('Indugio: il lucchetto si vede sull’Ordito, sulla prossima casella del nemico fermato', () => {
  const s = createBattle('PROVA', {}, 9);
  assert.equal(s.current, 'lyra');
  assert.ok(observe(s).ordito.every((c) => c.lucchetto === false));
  const r = applyAction(s, { type: 'ability', id: 'l_indugio', target: 'e2' });
  const v = observe(r.state);
  const conLucchetto = v.ordito.filter((c) => c.lucchetto);
  assert.equal(conLucchetto.length, 1);
  assert.equal(conLucchetto[0].unitId, 'e2');
  assert.equal(conLucchetto[0].slot, v.ordito.findIndex((c) => c.unitId === 'e2'), 'è la sua prossima casella');
  assert.equal(v.enemies.find((e) => e.id === 'e2').lucchetto, true);
});

// ---------------------------------------------------------------- Reggere il calore (voce 1b-14)
test('NOVE: ogni azione di un compagno che lo ha per bersaglio regge il calore; le azioni su altri no', () => {
  // Le cinque della narrativa: Dietro di me, Sprone, Cura, Chiama, Tonico. Sono tutte e sole le azioni con un compagno per bersaglio.
  const suCompagno = [...Object.values(ABILITIES), ...Object.values(ITEMS)].filter((a) => a.target === 'ally' || a.target === 'allyOther').map((a) => a.id).sort();
  assert.deepEqual(suCompagno, ['chiama', 'k_cover', 'l_heal', 'l_sprone', 'tonic']);
  const caldo = (hero) => {
    let s = advanceTo(createBattle('E3', { items: { tonic: 1 } }, 4), 'nove');
    unit(s, 'nove').heat = 70;
    for (const u of s.units) if (u.side === 'hero') u.hp = u.maxHp;
    s = applyAction(s, { type: 'ability', id: 'n_arc', target: 'e1' }).state;
    assert.equal(unit(s, 'nove').overheated, true);
    for (const u of s.units) if (u.side === 'hero') u.hp = u.maxHp;
    s = advanceTo(s, hero);
    for (const u of s.units) if (u.side === 'hero') u.hp = u.maxHp;
    return s;
  };
  for (const [hero, a] of [['kaelen', { type: 'ability', id: 'k_cover' }], ['lyra', { type: 'ability', id: 'l_sprone' }], ['lyra', { type: 'ability', id: 'l_heal' }], ['kaelen', { type: 'ability', id: 'chiama' }], ['lyra', { type: 'ability', id: 'chiama' }], ['lyra', { type: 'item', id: 'tonic' }]]) {
    const s = caldo(hero);
    const su = applyAction(s, { ...a, target: 'nove' });
    assert.deepEqual(ofType(su.events, 'heat_sustained').map((e) => [e.unitId, e.by]), [['nove', hero]], `${a.id} su NOVE`);
    const altro = hero === 'kaelen' ? 'lyra' : 'kaelen';
    const suAltro = applyAction(s, { ...a, target: altro });
    assert.equal(ofType(suAltro.events, 'heat_sustained').length, 0, `${a.id} su ${altro} non regge il calore di NOVE`);
  }
  // Non sostenuto: lo Sfiato forzato è l'unica azione di turno di NOVE.
  let s = caldo('kaelen');
  while (s.current !== 'nove') {
    s = unit(s, s.current).side === 'hero' ? applyAction(s, getLegalActions(s, s.current).find((x) => x.type === 'ability' && ABILITIES[x.id].element)).state : runEnemyTurn(s).state;
    for (const u of s.units) if (u.side === 'hero') u.hp = u.maxHp;
  }
  assert.deepEqual(getLegalActions(s, 'nove').filter((x) => x.type !== 'embed').map((x) => x.id), ['n_vent']);
});

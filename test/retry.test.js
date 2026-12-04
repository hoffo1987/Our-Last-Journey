// Voce 1b-18 (PIANO_1B): riprova dopo una sconfitta (D-26, NARRATIVA §8.4).
// Fatto qui: il punto all'inizio di ogni scontro e di ogni tempo di E1, `retryPoint`, `retry`,
// gli eventi RETRY_POINT e ATTEMPT_LOST. RINVIATO con il boss (1b-08, 1b-19): il rialzo al cambio
// di fase e il punto della Fase 2 — l'ultimo test lo dichiara, e fallirà quando qualcuno li scrive.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBattle, applyAction, runEnemyTurn, observe, isOver, getLegalActions, retryPoint, retry, cloneState, exportParty } from '../src/combat/index.js';
import { ENCOUNTERS } from '../src/data/combat/encounters.js';
import { RULES } from '../src/data/combat/rules.js';
import { POLICIES } from '../sim/policies.js';
import { makeRng } from '../src/combat/rng.js';
import { hashEvents, invariantErrors, KEPT, boss, topUp, step } from './support/harness.js';

const unit = (s, id) => s.units.find((u) => u.id === id);
const eroe = (s) => unit(s, s.current).side === 'hero';
const senzaEventi = (s) => ({ ...s, openingEvents: [] });

/** Gioca con una politica; `prima(stato)` può mutare lo stato prima di ogni passo. Restituisce stato, eventi, stati visitati. */
function gioca(state, policy, seedBot, { prima = null, fino = () => false, max = 4000 } = {}) {
  let s = state;
  const ctx = { rng: makeRng(seedBot), memory: {}, preview: null };
  const events = [], azioni = [];
  for (let i = 0; i < max && !isOver(s); i++) {
    if (prima) { s = cloneState(s); prima(s); }
    let r;
    if (eroe(s)) { const a = policy.decide(observe(s), ctx); azioni.push(a); r = applyAction(s, a); } else r = runEnemyTurn(s);
    s = r.state; events.push(...r.events);
    if (fino(r.events, s)) break;
  }
  return { state: s, events, azioni };
}

test('1b-18: il motore scrive un punto di ripresa all’inizio di ogni scontro e di ogni tempo di E1', () => {
  for (const id of Object.keys(ENCOUNTERS)) {
    const s = createBattle(id, { fragments: KEPT }, 3);
    const tempo = ENCOUNTERS[id].waves[0].tempo ?? null;
    assert.deepEqual(s.openingEvents.filter((e) => e.type === 'retry_point'), [{ type: 'retry_point', kind: 'scontro', encounterId: id, wave: 0, tempo, turnCount: 0, now: s.now }]);
    const p = retryPoint(s);
    assert.equal(p.kind, 'scontro');
    assert.equal(retryPoint(s, 'scontro'), p);
    assert.equal(typeof p.json, 'string');
    assert.throws(() => retryPoint(s, 'altro'), /sconosciuto/);
  }
  // E1: un punto per tempo, nello stesso passo in cui il tempo comincia.
  for (let seed = 0; seed < 30; seed++) {
    let s = createBattle('E1', {}, seed);
    const ctx = { rng: makeRng(seed), memory: {}, preview: null };
    const pol = seed % 2 ? POLICIES.greedy() : POLICIES.random();
    const tempi = [1];
    while (!isOver(s)) {
      const r = eroe(s) ? applyAction(s, pol.decide(observe(s), ctx)) : runEnemyTurn(s);
      const onda = r.events.filter((e) => e.type === 'wave_start');
      const punti = r.events.filter((e) => e.type === 'retry_point');
      assert.equal(punti.length, r.state.over ? 0 : onda.length, 'un punto per ogni tempo che comincia, e solo allora');
      if (punti.length) {
        tempi.push(punti[0].tempo);
        assert.deepEqual(punti[0], { type: 'retry_point', kind: 'tempo', encounterId: 'E1', wave: r.state.wave, tempo: r.state.wave + 1, turnCount: r.state.turnCount, now: r.state.now });
        // In E1 la ripresa riparte dal tempo in corso (D-26); l'inizio dello scontro resta a disposizione.
        assert.equal(retryPoint(r.state).tempo, r.state.wave + 1);
        assert.equal(retryPoint(r.state, 'scontro').tempo, 1);
        assert.equal(retryPoint(r.state, 'scontro').kind, 'scontro');
      } else if (!r.state.over) {
        assert.equal(retryPoint(r.state).json, retryPoint(s).json, 'fra un tempo e l’altro il punto non cambia');
      }
      s = r.state;
    }
    if (s.over === 'victory') assert.deepEqual(tempi, [1, 2, 3, 4]);
  }
});

test('1b-18: dopo `retry` lo stato è uguale al punto, campo per campo (Frammenti, scorte, vita, PRNG compresi)', () => {
  const casi = [['E1', {}], ['E2', { fragments: KEPT, items: { tonic: 2 }, heroes: { kaelen: { hp: 120, gauge: 35 }, lyra: { hp: 0 } } }], ['E3', { fragments: { ...KEPT, F1: 'nove' }, items: { tonic: 1 } }], ['E4', { fragments: KEPT, flags: { pact: true }, items: { tonic: 2 } }]];
  for (const [id, party] of casi) {
    for (let seed = 0; seed < 6; seed++) {
      const inizio = createBattle(id, party, 40 + seed);
      const p = retryPoint(inizio);
      const copia = JSON.stringify(p);
      const avanti = gioca(inizio, POLICIES.random(), seed, { max: 25 }).state;
      const di_nuovo = retry(retryPoint(avanti, 'scontro'));
      assert.deepEqual(di_nuovo, senzaEventi(inizio), `${id}: stato ripristinato`);
      assert.deepEqual(invariantErrors(di_nuovo), []);
      assert.deepEqual(observe(di_nuovo), observe(inizio), 'e la vista è la stessa');
      assert.equal(JSON.stringify(p), copia, 'retry non muta il punto');
      assert.deepEqual(retry(JSON.parse(copia)), di_nuovo, 'il punto sopravvive a un salvataggio (JSON)');
      assert.deepEqual(exportParty(di_nuovo), exportParty(inizio));
    }
  }
  assert.throws(() => retry(null), /non valido/);
  assert.throws(() => retry({ kind: 'scontro' }), /non valido/);
});

test('1b-18: in E1 si riparte dal tempo in corso, e il punto è lo stato esatto di quell’inizio', () => {
  for (let seed = 0; seed < 20; seed++) {
    const inizio = createBattle('E1', {}, 70 + seed);
    const stati = { 1: inizio };
    let s = inizio;
    const ctx = { rng: makeRng(seed), memory: {}, preview: null };
    const pol = POLICIES.expert();
    while (!isOver(s)) {
      const r = eroe(s) ? applyAction(s, pol.decide(observe(s), ctx)) : runEnemyTurn(s);
      s = r.state;
      if (r.events.some((e) => e.type === 'retry_point')) stati[s.wave + 1] = s;
      if (!isOver(s)) {
        const t = s.wave + 1;
        assert.deepEqual(retry(retryPoint(s)), senzaEventi(stati[t]), `seed ${seed}: dal tempo ${t} si torna all'inizio del tempo ${t}`);
        assert.deepEqual(retry(retryPoint(s, 'scontro')), senzaEventi(inizio), 'e dallo scontro, all’inizio del tempo 1');
      }
    }
    assert.equal(Object.keys(stati).length, 4);
    // Dopo una ripresa dal tempo 3, l'altra voce porta ancora all'inizio dello scontro.
    const dal3 = retry(retryPoint(stati[3]));
    assert.deepEqual(retry(retryPoint(dal3, 'scontro')), senzaEventi(inizio));
  }
});

test('1b-18: ciò che si è speso nel tentativo perso non sopravvive (incastono, Vampata, Tonici, vita)', () => {
  // E1, tempo 4: F1 cade, lo si incastona, poi si perde.
  let persi = 0;
  for (let seed = 0; seed < 12; seed++) {
    const a4 = gioca(createBattle('E1', {}, 200 + seed), POLICIES.expert(), seed, { fino: (ev, s) => s.wave === 3 }).state;
    assert.equal(a4.wave, 3);
    const punto = retryPoint(a4);
    assert.equal(punto.tempo, 4);
    const perso = gioca(a4, POLICIES.expert({ f1: 'incastona' }), seed, {
      prima: (s) => { if (s.caduta && !s.decisione && !eroe(s)) for (const u of s.units) if (u.side === 'hero') u.hp = Math.min(u.hp, 1); },
    });
    if (perso.state.over !== 'defeat') continue;
    persi++;
    const f1 = perso.state.party.fragments.F1;
    assert.ok(['kaelen', 'lyra', 'nove'].includes(f1), 'nel tentativo perso F1 era stato incastonato');
    assert.equal(unit(perso.state, f1).vampataUsata, true);
    const lost = perso.events.filter((e) => e.type === 'attempt_lost');
    assert.deepEqual(lost, [{ type: 'attempt_lost', kind: 'tempo', encounterId: 'E1', wave: 3, tempo: 4, turni: lost[0].turni, istanti: perso.state.now - punto.now }]);
    // (il conto dei turni si chiude un passo dopo la sconfitta: l'evento porta quello dell'istante in cui si perde)
    assert.ok(perso.state.turnCount - punto.turnCount - lost[0].turni >= 0 && perso.state.turnCount - punto.turnCount - lost[0].turni <= 1);
    assert.ok(lost[0].turni > 0 && lost[0].istanti > 0);
    assert.equal(perso.events.at(-1).type, 'battle_end');
    const di_nuovo = retry(retryPoint(perso.state));
    assert.deepEqual(di_nuovo, senzaEventi(a4));
    assert.equal(di_nuovo.party.fragments.F1, 'missing', 'F1 non è ancora caduto');
    assert.equal(di_nuovo.caduta, null);
    assert.equal(di_nuovo.decisione, null);
    for (const u of di_nuovo.units) if (u.side === 'hero') assert.equal(u.vampataUsata, false);
    assert.equal(di_nuovo.over, null);
    // E si può rigiocare davvero: F1 cade di nuovo, una volta.
    const rifatto = gioca(di_nuovo, POLICIES.expert(), seed + 1);
    assert.equal(rifatto.events.filter((e) => e.type === 'fragment_found').length, 1);
    assert.equal(rifatto.state.over, 'victory');
    assert.equal(rifatto.events.filter((e) => e.type === 'attempt_lost').length, 0, 'ATTEMPT_LOST solo alla sconfitta');
  }
  assert.ok(persi >= 6, `tentativi persi: ${persi}`);
  // E2: un Frammento custodito bruciato e un Tonico bevuto nel tentativo perso tornano com'erano.
  const party = { fragments: KEPT, items: { tonic: 2 }, heroes: { kaelen: { hp: 200 } } };
  const inizio = createBattle('E2', party, 5);
  let s = inizio;
  while (!eroe(s)) s = runEnemyTurn(s).state;
  s = applyAction(s, { type: 'embed', fragment: 'F2' }).state;
  s = applyAction(s, getLegalActions(s, s.current).find((a) => a.type === 'item')).state;
  assert.equal(s.party.items.tonic, 1);
  assert.ok(['kaelen', 'lyra', 'nove'].includes(s.party.fragments.F2));
  const perso = gioca(s, POLICIES.random(), 1, { prima: (x) => { for (const u of x.units) if (u.side === 'hero' && u.alive) u.hp = 1; } });
  assert.equal(perso.state.over, 'defeat');
  assert.deepEqual(perso.events.filter((e) => e.type === 'attempt_lost').map((e) => [e.kind, e.encounterId, e.tempo]), [['scontro', 'E2', null]]);
  const r = retry(retryPoint(perso.state));
  assert.deepEqual(r.party, inizio.party);
  assert.equal(r.party.fragments.F2, 'kept', 'di nuovo custodito, con il suo testo');
  assert.equal(r.party.items.tonic, 2);
  assert.equal(unit(r, 'kaelen').hp, 200);
  for (const u of r.units) if (u.side === 'hero') assert.equal(u.vampataUsata, false);
});

test('1b-18: stesso punto, stessi input ⇒ il nuovo tentativo è identico al primo (C2)', () => {
  for (let seed = 0; seed < 15; seed++) {
    const a3 = gioca(createBattle('E1', {}, 900 + seed), POLICIES.greedy(), seed, { fino: (ev, s) => s.wave === 2 }).state;
    const primo = gioca(a3, POLICIES.imperfect(), 77 + seed);
    const punto = JSON.parse(JSON.stringify(retryPoint(a3))); // come uscirebbe da un salvataggio
    assert.equal(punto.tempo, 3);
    const secondo = gioca(retry(punto), POLICIES.imperfect(), 77 + seed);
    assert.equal(hashEvents(secondo.events), hashEvents(primo.events), `seed ${seed}`);
    assert.deepEqual(secondo.azioni, primo.azioni);
    assert.deepEqual(secondo.state, primo.state);
    // Input diversi: partita diversa (il punto non «registra» il tentativo).
    const terzo = gioca(retry(punto), POLICIES.random(), 5 + seed);
    assert.notEqual(hashEvents(terzo.events), hashEvents(primo.events));
  }
});

test('1b-18, RINVIATO con il boss: al cambio di fase non c’è ancora né il rialzo né il punto della Fase 2', () => {
  // PIANO_1B 1b-18: rialzo a RULES.cambioFase.rialzo e punto «fase» dopo il rialzo. Tocca il
  // bilanciamento del boss (M8, M9), che in questo passaggio non si tocca: quando la voce si esegue,
  // questo test va sostituito con quelli del piano (tre eroi in piedi nel punto della Fase 2, ecc.).
  assert.equal(RULES.cambioFase, undefined);
  let s = createBattle('E4', { fragments: KEPT }, 1);
  const eventi = [];
  for (let i = 0; i < 400 && !isOver(s) && boss(s).phase === 0; i++) { s = topUp(s); if (eroe(s)) boss(s).hp = Math.min(boss(s).hp, 5); const r = step(s); eventi.push(...r.events); s = r.state; }
  assert.equal(boss(s).phase, 1);
  assert.equal(eventi.filter((e) => e.type === 'retry_point').length, 0);
  assert.equal(retryPoint(s).kind, 'scontro');
});

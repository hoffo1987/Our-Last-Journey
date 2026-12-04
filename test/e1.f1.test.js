// Voce 1b-04 (PIANO_1B): F1 dentro E1, con il Rintocco finale annunciato (NARRATIVA §8.2, I.07; D-24).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBattle, applyAction, runEnemyTurn, observe, observePreview, previewOrdito, isOver, getLegalActions, exportParty } from '../src/combat/index.js';
import { ABILITIES } from '../src/data/combat/abilities.js';
import { ENEMIES } from '../src/data/combat/enemies.js';
import { FRAGMENTS } from '../src/data/combat/fragments.js';
import { RULES } from '../src/data/combat/rules.js';
import { POLICIES } from '../sim/policies.js';
import { makeRng } from '../src/combat/rng.js';
import { playChecked, invariantErrors } from './support/harness.js';

const unit = (s, id) => s.units.find((u) => u.id === id);
const campanaro = (s) => s.units.find((u) => u.defId === 'campanaro');
const eroe = (s) => unit(s, s.current).side === 'hero';

/** Gioca E1 fino alla caduta di F1 (lo stato in attesa di decisione) e restituisce stato ed eventi del passo. */
function finoAllaCaduta(seed, policy = POLICIES.expert()) {
  let s = createBattle('E1', {}, seed);
  const ctx = { rng: makeRng(seed + 3), memory: {}, preview: null };
  for (let guard = 0; guard < 3000 && !isOver(s); guard++) {
    const prima = s;
    const azione = eroe(s) ? policy.decide(observe(s), ctx) : null;
    const r = azione ? applyAction(s, azione) : runEnemyTurn(s);
    s = r.state;
    if (r.events.some((e) => e.type === 'fragment_found')) return { state: s, events: r.events, prima, azione, ctx, policy };
  }
  throw new Error(`seed ${seed}: F1 non è caduto`);
}

function continua(state, policy, ctx, scelta, fino = () => false) {
  let s = state;
  const ev = [];
  for (let guard = 0; guard < 3000 && !isOver(s); guard++) {
    const a = eroe(s) ? (s.decisione ? getLegalActions(s, s.current).find((x) => x.id === scelta) : policy.decide(observe(s), ctx)) : null;
    const r = a ? applyAction(s, a) : runEnemyTurn(s);
    s = r.state; ev.push(...r.events);
    if (fino(r.events, s)) break;
  }
  return { state: s, events: ev };
}

test('1b-04: F1 cade una sola volta, al primo Infranto del Campanaro, e lo scontro aspetta la decisione', () => {
  const politiche = [() => POLICIES.expert(), () => POLICIES.greedy(), () => POLICIES.random(), () => POLICIES.imperfect()];
  for (let i = 0; i < 200; i++) {
    const seed = 4000 + i;
    let s = createBattle('E1', {}, seed);
    const policy = politiche[i % 4]();
    const ctx = { rng: makeRng(seed), memory: {}, preview: null };
    const log = [];
    let infrantiCampanaro = 0;
    while (!isOver(s)) {
      const r = eroe(s) ? applyAction(s, policy.decide(observe(s), ctx)) : runEnemyTurn(s);
      const camp = campanaro(r.state);
      for (const e of r.events) if (e.type === 'infranto' && camp && e.targetId === camp.id) infrantiCampanaro++;
      const trovato = r.events.filter((e) => e.type === 'fragment_found');
      if (trovato.length) {
        // Lo stesso passo: Infranto del Campanaro, poi F1, poi l'annuncio del Rintocco finale.
        const tipi = r.events.map((e) => e.type);
        assert.ok(tipi.indexOf('infranto') >= 0 && tipi.indexOf('infranto') < tipi.indexOf('fragment_found'));
        assert.equal(infrantiCampanaro, 1, 'al PRIMO Infranto');
        assert.deepEqual(trovato, [{ type: 'fragment_found', fragment: 'F1', heroId: s.current, unitId: camp.id }], 'la decisione spetta a chi ha causato l’Infranto');
        const dopo = r.events.slice(tipi.indexOf('fragment_found') + 1).find((e) => e.type === 'telegraph');
        assert.deepEqual(dopo, { type: 'telegraph', unitId: camp.id, abilityId: 'c_rintocco_finale', name: 'Rintocco finale' });
        // In attesa: stesso eroe di turno, stesso istante, stesso conto dei turni; solo due azioni.
        assert.equal(r.state.current, s.current);
        assert.equal(r.state.now, s.now, '`now` non cambia');
        assert.equal(r.state.turnCount, s.turnCount, 'il turno non è chiuso');
        assert.deepEqual(getLegalActions(r.state, r.state.current), [
          { type: 'decisione', id: 'incastona', fragment: 'F1' }, { type: 'decisione', id: 'custodisci', fragment: 'F1' }]);
        assert.equal(r.state.party.fragments.F1, 'missing', 'finché non si decide non è né custodito né incastonato');
        assert.throws(() => runEnemyTurn(r.state), /Non è il turno di un nemico/);
        assert.throws(() => applyAction(r.state, { type: 'ability', id: 'k_strike', target: camp.id }), /non legale/);
      }
      assert.deepEqual(invariantErrors(r.state), []);
      log.push(...r.events);
      s = r.state;
    }
    assert.equal(log.filter((e) => e.type === 'fragment_found').length, 1, `seed ${seed}: F1 cade una volta sola, in ogni partita`);
    assert.equal(log.filter((e) => e.type === 'fragment_decision').length, 1);
    assert.ok(['kept', 'kaelen', 'lyra', 'nove'].includes(exportParty(s).fragments.F1), 'a fine scontro F1 è custodito o incastonato');
    assert.equal(s.decisione, null);
    // Prima del primo Infranto il Campanaro non cade (i colpi rimbalzano finché la Risonanza regge).
    const ko = log.findIndex((e) => e.type === 'ko' && e.unitId === campanaro(s)?.id);
    if (ko >= 0) assert.ok(ko > log.findIndex((e) => e.type === 'fragment_decision'), 'il Campanaro cade solo dopo la decisione');
  }
  assert.equal(ENEMIES.campanaro.cadeSoloInfranto, true);
});

test('1b-04: durante l’attesa il tempo non avanza e l’anteprima non cambia; le due scelte lasciano lo stesso Ordito', () => {
  for (let seed = 0; seed < 40; seed++) {
    const c = finoAllaCaduta(seed);
    const annunciato = previewOrdito(c.prima, c.azione).after.map((e) => e.unitId); // l'anteprima dell'azione che ha fatto cadere F1
    const esiti = ['incastona', 'custodisci'].map((id) => {
      const a = getLegalActions(c.state, c.state.current).find((x) => x.id === id);
      const pv = previewOrdito(c.state, a).after.map((e) => e.unitId);
      const r = applyAction(c.state, a);
      const reale = previewOrdito(r.state, null).before.map((e) => e.unitId);
      assert.deepEqual(pv, reale.slice(0, pv.length), `seed ${seed}, ${id}: anteprima = eseguito`);
      assert.deepEqual(annunciato, pv, `seed ${seed}, ${id}: è l'Ordito già annunciato dall'azione dell'Infranto`);
      assert.equal(r.state.turnCount, c.state.turnCount + 1, 'la decisione chiude il turno sospeso');
      assert.notEqual(r.state.current, null);
      assert.deepEqual(observePreview(c.state, a).after.map((x) => x.unitId).slice(1), observe(r.state).ordito.map((x) => x.unitId).slice(0, 7), 'anteprima mascherata = Ordito a schermo');
      return { r, reale };
    });
    assert.deepEqual(esiti[0].reale, esiti[1].reale, 'incastonare o custodire non sposta nessuno');
    assert.deepEqual(esiti[0].r.state.rng, esiti[1].r.state.rng, 'la decisione non consuma il caso');
  }
});

test('1b-04: il Rintocco finale è visibile sull’Ordito dall’istante della caduta, colpisce tutti e non si annulla (C1 b)', () => {
  assert.deepEqual({ ...ABILITIES.c_rintocco_finale }, { id: 'c_rintocco_finale', name: 'Rintocco finale', target: 'all', element: 'physical', power: ABILITIES.c_rintocco_finale.power, heavy: true });
  assert.equal(ABILITIES.s_first_toll, undefined);
  let colpiti = 0;
  for (let seed = 0; seed < 60; seed++) {
    const c = finoAllaCaduta(100 + seed, seed % 2 ? POLICIES.expert() : POLICIES.random());
    const camp = campanaro(c.state);
    assert.equal(camp.charging, 'c_rintocco_finale');
    // Già nello stato in attesa, e dopo ciascuna scelta: il nemico porta l'annuncio, e la sua prossima
    // casella lo mostra appena è fra le otto (l'Infranto lo ha spinto indietro di un turno intero).
    const annuncio = { abilityId: 'c_rintocco_finale', name: 'Rintocco finale', area: 'all' };
    const controlla = (st) => {
      const v = observe(st);
      assert.deepEqual(v.enemies.find((e) => e.id === camp.id).telegraph, annuncio);
      const sue = v.ordito.filter((x) => x.unitId === camp.id);
      if (!sue.length) return 0;
      assert.deepEqual(sue[0].telegraph, annuncio, 'la sua prossima casella porta il Rintocco finale');
      assert.equal(sue[0].lucchetto, true, 'Infranto: porta il lucchetto finché non agisce');
      for (const x of sue.slice(1)) assert.equal(x.telegraph, null, 'solo la prossima');
      return 1;
    };
    for (const st of [c.state, ...['incastona', 'custodisci'].map((id) => applyAction(c.state, getLegalActions(c.state, c.state.current).find((x) => x.id === id)).state)]) controlla(st);
    // …e a ogni stato successivo, finché non agisce: mai un turno del Campanaro senza annuncio visibile prima.
    let st = applyAction(c.state, getLegalActions(c.state, c.state.current).find((x) => x.id === 'custodisci')).state;
    let inVista = 0;
    for (let g = 0; g < 60 && !isOver(st) && st.current !== camp.id && campanaro(st)?.alive; g++) {
      inVista += controlla(st);
      st = eroe(st) ? applyAction(st, POLICIES.greedy().decide(observe(st), { rng: makeRng(g), memory: {}, preview: null })).state : runEnemyTurn(st).state;
    }
    if (!isOver(st) && st.current === camp.id) assert.ok(inVista >= 1, 'prima di cadere, il Rintocco è stato sull’Ordito');
    // Il Rintocco arriva al primo turno in cui il Campanaro agisce (se è ancora in piedi), su tutti.
    const fine = continua(c.state, c.policy, c.ctx, 'custodisci', (ev) => ev.some((e) => e.type === 'enemy_action' && e.unitId === camp.id));
    const primo = fine.events.find((e) => e.type === 'enemy_action' && e.unitId === camp.id);
    if (!primo) { assert.ok(fine.events.some((e) => e.type === 'ko' && e.unitId === camp.id), 'se non colpisce è perché è caduto prima'); continue; }
    colpiti++;
    assert.equal(primo.abilityId, 'c_rintocco_finale', `seed ${seed}: la sua prima azione dopo F1 è il Rintocco finale`);
    const vivi = fine.events.slice(0, fine.events.indexOf(primo)).reduce((set, e) => { if (e.type === 'ko') set.delete(e.unitId); return set; }, new Set(c.state.units.filter((u) => u.side === 'hero' && u.alive).map((u) => u.id)));
    assert.deepEqual([...primo.targets].sort(), [...vivi].sort(), 'su tutti');
    // Fra la caduta e il Rintocco nessun altro Infranto può cancellarlo: Infranto, non si incrina di nuovo.
    assert.equal(fine.events.slice(0, fine.events.indexOf(primo)).filter((e) => e.type === 'infranto' && e.targetId === camp.id).length, 0);
    // Poi il Campanaro torna al suo ciclo: il Rintocco finale è uno solo.
    const resto = continua(fine.state, c.policy, c.ctx, 'custodisci');
    assert.equal(resto.events.filter((e) => e.abilityId === 'c_rintocco_finale').length, 0);
  }
  assert.ok(colpiti >= 20, `il Rintocco è andato a segno in ${colpiti} partite su 60`);
});

test('1b-04: il Rintocco si attutisce con l’Egida e con «Dietro di me» (che compare ora, evidenziato); nessuna vita imposta', () => {
  let provati = 0;
  for (let seed = 0; seed < 80 && provati < 25; seed++) {
    const c = finoAllaCaduta(500 + seed);
    const camp = campanaro(c.state);
    // Prima della caduta «Dietro di me» non c'è; dopo, Kaelen in Egida lo trova fra le azioni, evidenziato.
    let s = applyAction(c.state, getLegalActions(c.state, c.state.current).find((x) => x.id === 'custodisci')).state;
    let guard = 0;
    while (!isOver(s) && s.current !== 'kaelen' && ++guard < 50 && s.current !== camp.id) s = eroe(s) ? applyAction(s, c.policy.decide(observe(s), c.ctx)).state : runEnemyTurn(s).state;
    if (isOver(s) || s.current !== 'kaelen' || !campanaro(s)?.alive || campanaro(s).charging !== 'c_rintocco_finale') continue;
    provati++;
    const k = unit(s, 'kaelen');
    if (k.posture !== 'egida') s = applyAction(s, { type: 'stance' }).state;
    const v = observe(s);
    const dietro = v.legalActions.filter((a) => a.id === 'k_cover');
    assert.ok(dietro.length >= 1, '«Dietro di me» è lecito dopo la caduta di F1');
    assert.ok(dietro.every((a) => a.evidenziata === true), 'ed è evidenziato');
    assert.ok(v.legalActions.filter((a) => a.id !== 'k_cover').every((a) => !a.evidenziata));
    // Stesso stato, stesso caso: il Rintocco su Lyra coperta, su Lyra scoperta, su Kaelen in Egida e in Affondo.
    const colpo = (prepara) => {
      const x = JSON.parse(JSON.stringify(s));
      for (const u of x.units) if (u.side === 'hero' && u.alive) u.hp = u.maxHp;
      prepara(x);
      x.current = campanaro(x).id;
      const r = runEnemyTurn(x);
      assert.equal(r.events.find((e) => e.type === 'enemy_action').abilityId, 'c_rintocco_finale');
      return Object.fromEntries(r.events.filter((e) => e.type === 'damage' && !e.reaction && e.sourceId === camp.id).map((e) => [e.targetId, e.amount]));
    };
    const scoperta = colpo(() => {});
    const coperta = colpo((x) => { unit(x, 'lyra').covered = true; });
    const affondo = colpo((x) => { unit(x, 'kaelen').posture = 'affondo'; });
    assert.ok(coperta.lyra < scoperta.lyra, `«Dietro di me» attutisce (${coperta.lyra} < ${scoperta.lyra})`);
    assert.ok(Math.abs(coperta.lyra - scoperta.lyra * RULES.coverMult) <= 1);
    assert.ok(scoperta.kaelen < affondo.kaelen, `l’Egida attutisce (${scoperta.kaelen} < ${affondo.kaelen})`);
    assert.ok(coperta.lyra > 0 && scoperta.kaelen > 0, 'si attutisce, non si annulla');
  }
  assert.ok(provati >= 10, `casi provati: ${provati}`);
  // Nessun valore di vita imposto: in 150 partite, nessun danno «scritto» su un eroe e nessuna vita fissata al 15 %.
  for (let seed = 0; seed < 150; seed++) {
    const r = playChecked({ encounterId: 'E1', party: {}, seed: 800 + seed, policy: seed % 2 ? POLICIES.greedy() : POLICIES.random(), collect: true });
    assert.deepEqual(r.mismatches, [], `seed ${seed}: l'Ordito non mente nemmeno attorno alla decisione`);
    assert.equal(r.log.filter((e) => e.type === 'damage' && e.scripted && ['kaelen', 'lyra', 'nove'].includes(e.targetId)).length, 0);
  }
});

test('1b-04: «Incastona» è la Vampata di chi ha causato l’Infranto, e la vista lo nomina; «Custodisci» lascia F1 nel Cantario', () => {
  const visti = new Set();
  for (let seed = 0; seed < 120; seed++) {
    const c = finoAllaCaduta(1200 + seed, seed % 3 ? POLICIES.expert() : POLICIES.random());
    const chi = c.state.current;
    visti.add(chi);
    const v = observe(c.state);
    const nome = unit(c.state, chi).name;
    assert.deepEqual(v.decisione, { fragment: 'F1', title: FRAGMENTS.F1.title, heroId: chi, heroName: nome, notion: 'tutteDebolezze', notionText: 'Vedrai le debolezze di ogni nemico.' });
    assert.deepEqual(v.legalActions.map((a) => [a.type, a.id, a.name, a.riceve, a.free]), [
      ['decisione', 'incastona', `Incastona in ${nome}`, chi, false], ['decisione', 'custodisci', 'Custodisci', null, false]]);
    // Incastona: Vampata di quell'eroe.
    const ferito = JSON.parse(JSON.stringify(c.state));
    unit(ferito, chi).hp = 7;
    const inc = applyAction(ferito, { type: 'decisione', id: 'incastona', fragment: 'F1' });
    assert.deepEqual(inc.events.slice(0, 3).map((e) => e.type), ['fragment_decision', 'fragment_embedded', 'vampata']);
    assert.deepEqual(inc.events[0], { type: 'fragment_decision', fragment: 'F1', heroId: chi, scelta: 'incastona' });
    assert.equal(inc.state.party.fragments.F1, chi);
    assert.equal(unit(inc.state, chi).hp, unit(inc.state, chi).maxHp, 'rimesso in forze, lui solo');
    assert.equal(unit(inc.state, chi).vampataUsata, true);
    for (const u of inc.state.units) if (u.side === 'hero' && u.id !== chi) assert.equal(u.hp, unit(ferito, u.id).hp);
    assert.equal(observe(inc.state).decisione, null);
    // Custodisci: nel Cantario, con la Nozione; lo si può ancora bruciare più avanti, con l'eroe di turno.
    const cus = applyAction(ferito, { type: 'decisione', id: 'custodisci', fragment: 'F1' });
    assert.deepEqual(cus.events[0], { type: 'fragment_decision', fragment: 'F1', heroId: chi, scelta: 'custodisci' });
    assert.equal(cus.state.party.fragments.F1, 'kept');
    assert.equal(unit(cus.state, chi).hp, 7);
    assert.ok(observe(cus.state).notions.includes('tutteDebolezze'));
    let s = cus.state;
    while (!isOver(s) && !eroe(s)) s = runEnemyTurn(s).state;
    if (!isOver(s)) {
      const emb = observe(s).legalActions.filter((a) => a.type === 'embed');
      assert.deepEqual(emb.map((a) => [a.fragment, a.riceve, a.name, a.free]), [['F1', s.current, `Incastona in ${unit(s, s.current).name}`, true]]);
      const dopo = applyAction(s, { type: 'embed', fragment: 'F1' }).state;
      assert.equal(dopo.party.fragments.F1, s.current);
      assert.equal(dopo.current, s.current, 'non spende il turno');
    }
  }
  assert.ok(visti.size >= 2, `eroi che hanno causato l'Infranto: ${[...visti].join(', ')}`);
});

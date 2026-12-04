// Voce 1b-06 (PIANO_1B; D-19, C13): l'Ordito ha sempre otto caselle, le Àncore sono al più sette,
// e vale la regola unica dell'ottava casella (PIANO_1B §4.14): dall'inizio dell'Ombra alla caduta
// di Malakor è buia in ogni stato; non la aprono le Àncore, né la Vampata, né la tregua del
// Controcanto. Una casella oscurata resta occupata e dice di che schieramento è.
// INV su 10.000 battaglie: il controllo guarda OGNI vista data a una politica e l'anteprima
// dell'azione scelta. L'inizio dell'Ombra è rilevato dalla vista, non dal campo del motore.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBattle, applyAction, runEnemyTurn, observe, observePreview, previewOrdito, isOver, cloneState } from '../src/combat/index.js';
import { anchorCount } from '../src/combat/state.js';
import { RULES } from '../src/data/combat/rules.js';
import { FRAGMENT_IDS } from '../src/data/combat/fragments.js';
import { makeRng } from '../src/combat/rng.js';
import { POLICIES } from '../sim/policies.js';
import { bossParty } from '../sim/scenarios.js';
import { unit, boss, phase2, KEPT } from './support/harness.js';

const OTTO = 8;
const PIANO = [
  // [battaglie, incontro, party, politica]
  [1500, 'E1', () => ({}), () => POLICIES.random()],
  [1500, 'E2', () => ({ fragments: { F1: 'kept', F2: 'kept', F3: 'kept' }, items: { tonic: 2 } }), () => POLICIES.random()],
  [1500, 'E3', () => ({ fragments: KEPT, items: { tonic: 2 } }), () => POLICIES.imperfect()],
  [1200, 'E4', () => bossParty('zero', true), () => POLICIES.imperfect({ vampata: 'emergency' })],
  [1200, 'E4', () => bossParty('typical', true), () => POLICIES.imperfect({ vampata: 'emergency' })],
  [1000, 'E4', () => bossParty('seven', true), () => POLICIES.expert()],
  [1100, 'E4', () => bossParty('zero', true), () => POLICIES.expert({ vampata: 'burn' })],
  [1000, 'E4', () => bossParty('typical', false), () => POLICIES.random()],
];

/** Controlli su una lista di otto caselle (la vista o l'anteprima «dopo»). */
function controllaCaselle(caselle, { ombraIniziata, dove, nemiciColLucchetto = Infinity }) {
  assert.equal(caselle.length, OTTO, `${dove}: l'Ordito ha ${caselle.length} caselle`);
  caselle.forEach((c, i) => {
    assert.equal(c.slot, i, dove);
    assert.ok(c.side === 'hero' || c.side === 'enemy', `${dove}: casella ${i} senza schieramento`);
    if (c.masked) assert.deepEqual([c.unitId, c.telegraph], [null, null], `${dove}: una casella oscurata non dice di chi è né che colpo porta`);
    else assert.equal(typeof c.unitId, 'string', dove);
    // Il lucchetto dell'Indugio si disegna anche sopra una sagoma (NARRATIVA §6.5), ma solo su una casella nemica.
    if (c.lucchetto) assert.equal(c.side, 'enemy', `${dove}: lucchetto su una casella non nemica`);
  });
  const sagomeColLucchetto = caselle.filter((c) => c.masked && c.lucchetto).length;
  assert.ok(sagomeColLucchetto <= nemiciColLucchetto, `${dove}: ${sagomeColLucchetto} sagome col lucchetto per ${nemiciColLucchetto} nemici fermati`);
  if (ombraIniziata) assert.equal(caselle[OTTO - 1].masked, true, `${dove}: l'ottava casella deve restare buia dall'Ombra alla caduta di Malakor`);
}

test('C13 (INV): 10.000 battaglie — sempre otto caselle, Àncore ≤ 7, ottava buia dall’Ombra alla caduta di Malakor, ogni casella oscurata ha il suo schieramento', () => {
  assert.equal(RULES.orditoSlots, OTTO);
  assert.equal(RULES.ancoreMax, 7);
  const visto = { battaglie: 0, viste: 0, anteprime: 0, oscurate: 0, ottavaBuia: 0, conVampata: 0, nellaTregua: 0, conSetteAncore: 0, cadute: 0 };
  PIANO.forEach(([n, enc, party, mk], riga) => {
    const policy = mk();
    for (let i = 0; i < n; i++) {
      const seed = 31000 + riga * 100003 + i;
      let s = createBattle(enc, party(), seed);
      const ctx = { rng: makeRng(seed ^ 0x2545f491), memory: {}, preview: null };
      let ombraIniziata = false;
      for (let k = 0; k < 6000 && !isOver(s); k++) {
        const v = observe(s);
        const dove = `${enc} seme ${seed} turno ${s.turnCount}`;
        ombraIniziata = ombraIniziata || v.eclipse.stage >= 2;
        assert.deepEqual(v.diTurno, { unitId: s.current, side: unit(s, s.current).side }, `${dove}: l'unità di turno si vede sempre, a parte`);
        assert.ok(v.eclipse.anchors <= 7 && v.eclipse.anchors === Object.values(v.fragments).filter((x) => x === 'kept').length, `${dove}: Àncore`);
        controllaCaselle(v.ordito, { ombraIniziata, dove, nemiciColLucchetto: v.enemies.filter((e) => e.lucchetto).length });
        visto.viste++;
        visto.oscurate += v.ordito.filter((c) => c.masked).length;
        if (ombraIniziata) {
          visto.ottavaBuia++;
          if (v.eclipse.clear) { visto.conVampata++; assert.ok(v.ordito.slice(0, 7).every((c) => !c.masked), `${dove}: la Vampata apre le prime sette`); }
          if (v.eclipse.stage === 0) { visto.nellaTregua++; assert.deepEqual(v.ordito.map((c) => c.masked), [false, false, false, false, false, false, false, true], `${dove}: nella tregua del Controcanto è buia solo l'ottava`); }
          if (v.eclipse.anchors === 7) visto.conSetteAncore++;
        } else if (v.eclipse.effectiveStage === 0) {
          assert.ok(v.ordito.every((c) => !c.masked), `${dove}: senza Eclissi nessuna casella è oscurata`);
        }
        if (v.actorSide !== 'hero') { s = runEnemyTurn(s).state; continue; }
        const cur = s;
        ctx.preview = (a) => observePreview(cur, a);
        const a = policy.decide(v, ctx);
        controllaCaselle(observePreview(s, a).after, { ombraIniziata, dove: `${dove}, anteprima di ${a.id ?? a.type}` });
        visto.anteprime++;
        s = applyAction(s, a).state;
      }
      visto.battaglie++;
      if (ombraIniziata && s.over === 'victory') visto.cadute++;
    }
  });
  assert.ok(visto.battaglie >= 10000, `battaglie: ${visto.battaglie}`);
  // Copertura: ogni stato che la regola nomina è stato davvero osservato.
  for (const k of ['oscurate', 'ottavaBuia', 'conVampata', 'nellaTregua', 'conSetteAncore']) assert.ok(visto[k] > 0, `mai osservato: ${k}`);
  console.log(`C13: ${JSON.stringify(visto)}`);
});

test('C13: le Àncore sono i Frammenti custoditi, al massimo sette; con sette, dall’Ombra restano leggibili le prime sette caselle', () => {
  for (let n = 0; n <= 7; n++) {
    const fragments = Object.fromEntries(FRAGMENT_IDS.map((f, i) => [f, i < n ? 'kept' : 'lyra']));
    const { state } = phase2({ fragments });
    assert.equal(anchorCount(state), n);
    const s = cloneState(state);
    s.eclipse.stage = 2; s.ottavaBuia = true;
    assert.deepEqual(observe(s).ordito.map((c) => c.masked), Array.from({ length: OTTO }, (_, i) => i >= n), `${n} Àncore: leggibili le prime ${n}`);
  }
  // Il tetto vale anche se lo stato del party fosse malformato.
  const s = createBattle('E4', { fragments: KEPT }, 1);
  s.party.fragments.F8 = 'kept';
  assert.ok(anchorCount(s) <= 7);
});

test('C13: la regola unica dell’ottava casella nasce con l’Ombra (non prima) e dura fino alla fine, Vampata e tregua comprese', () => {
  let { state: s } = phase2(bossParty('zero', true));
  assert.equal(s.eclipse.stage, 1);
  assert.equal(observe(s).ordito[7].masked, true, 'primo stadio, sette Àncore: l’ottava è oltre le Àncore');
  assert.equal(s.ottavaBuia, false, 'ma la regola unica non è ancora scattata');
  // Si arriva all'Ombra giocando (senza colpire: Chiama), poi si prova ogni stato.
  let guard = 0;
  while (s.eclipse.stage < 2) {
    assert.ok(++guard < 200);
    for (const u of s.units) if (u.alive) u.hp = u.maxHp;
    s = unit(s, s.current).side === 'hero' ? applyAction(s, observe(s).legalActions.find((a) => a.id === 'chiama')).state : runEnemyTurn(s).state;
  }
  while (unit(s, s.current).side !== 'hero') { for (const u of s.units) if (u.alive) u.hp = u.maxHp; s = runEnemyTurn(s).state; }
  assert.equal(s.ottavaBuia, true);
  for (const u of s.units) if (u.side === 'hero') { u.hp = u.maxHp; u.gauge = 100; u.erased = false; }
  assert.equal(observe(s).ordito[7].masked, true);
  // Vampata: chi brucia vede chiaro, ma non l'ottava casella.
  const vampata = applyAction(s, { type: 'embed', fragment: 'F6' }).state;
  const vv = observe(vampata);
  assert.equal(vv.eclipse.clear, true);
  assert.deepEqual(vv.ordito.map((c) => c.masked), [false, false, false, false, false, false, false, true]);
  assert.ok(vv.ordito[7].side === 'hero' || vv.ordito[7].side === 'enemy');
  assert.deepEqual(observePreview(vampata, vv.legalActions.find((a) => a.id === 'chiama')).after.map((c) => c.masked), [false, false, false, false, false, false, false, true]);
  // Tregua del Controcanto: lo stadio si scioglie, l'ottava casella no.
  const tregua = applyAction(s, { type: 'controcanto', target: 'e1' }).state;
  if (!isOver(tregua)) {
    assert.equal(tregua.eclipse.stage, 0);
    assert.deepEqual(observe(tregua).ordito.map((c) => c.masked), [false, false, false, false, false, false, false, true]);
  }
  // La verità del motore (previewOrdito) non è mascherata: la maschera sta solo nell'osservazione.
  assert.equal(previewOrdito(tregua).before.length, OTTO + 1, 'l’unità di turno più otto caselle');
  assert.ok(previewOrdito(tregua).before.every((e) => typeof e.unitId === 'string'));
  assert.equal(boss(tregua).alive, true);
});

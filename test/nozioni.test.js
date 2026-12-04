// Voce 1b-15 (PIANO_1B): Nozioni e sfumature dei Frammenti, come le scrive NARRATIVA §6.3.
//  - per ogni Frammento, custodirlo cambia la vista SOLO nel punto che la Nozione dichiara;
//  - le Nozioni fanno ciò che dicono (F1…F7), anche durante l'Eclissi;
//  - nessuna sfumatura tocca la velocità: per ogni configurazione la velocità è quella di base (C1 d);
//  - codice e riga a schermo della Nozione stanno nei dati, parola per parola dalla narrativa.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  createBattle, applyAction, runEnemyTurn, observe, observePreview, getLegalActions, isOver, cloneState, heroStats,
} from '../src/combat/index.js';
import { RULES } from '../src/data/combat/rules.js';
import { ABILITIES } from '../src/data/combat/abilities.js';
import { HEROES, HERO_IDS } from '../src/data/combat/heroes.js';
import { FRAGMENTS, FRAGMENT_IDS } from '../src/data/combat/fragments.js';
import { makeRng } from '../src/combat/rng.js';
import { POLICIES } from '../sim/policies.js';
import { unit, boss, ofType, advanceTo, damageTo, phase2, KEPT } from './support/harness.js';

const NARRATIVA = readFileSync(new URL('../docs/gate0/NARRATIVA_STRUTTURA.md', import.meta.url), 'utf8');
/** Le righe della tabella di §6.3: { F1: { titolo, nozione, riga }, … }. */
function tabella63() {
  const out = {};
  for (const line of NARRATIVA.split('\n')) {
    const m = /^\| (F[1-7]) \| ([^|]+) \|/.exec(line);
    if (!m || out[m[1]]) continue;
    const celle = line.split('|').map((c) => c.trim());
    out[m[1]] = { titolo: celle[2], nozione: celle[6], riga: celle[7].replace(/^«|»$/g, '') };
  }
  return out;
}

// Che cosa la Nozione dichiara di cambiare NELLA VISTA (percorsi, con * per gli indici).
// F4, F5, F6 non mostrano niente: cambiano un effetto (li provano i test più sotto).
const DICHIARATO = {
  F1: ['enemies.*.known'],
  F2: ['enemies.*.telegraphTargets', 'ordito.*.targets'],
  F3: ['enemies.*.hp', 'enemies.*.maxHp'],
  F4: [], F5: [], F6: [],
  F7: ['enemies.*.prossimoColpo'],
};
// Custodire un Frammento ha sempre anche questi effetti, che non sono la Nozione: il suo stato,
// l'elenco delle Nozioni attive, un'Àncora in più, e il comando «Incastona» per quel Frammento.
const SEMPRE = ['fragments', 'notions', 'eclipse.anchors', 'ancore.tenute', 'legalActions'];

/** Percorsi (con * al posto degli indici) in cui due viste differiscono. */
function differenze(a, b, path = '') {
  if (a === b) return [];
  const obj = (x) => x !== null && typeof x === 'object';
  if (!obj(a) || !obj(b) || Array.isArray(a) !== Array.isArray(b)) return [path];
  const out = new Set();
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const p = Array.isArray(a) ? `${path}.*` : (path ? `${path}.${k}` : k);
    for (const d of differenze(a[k], b[k], p)) out.add(d);
  }
  return [...out];
}
const sotto = (path, prefissi) => prefissi.some((p) => path === p || path.startsWith(`${p}.`));

/** Stati di prova per un party: Malakor che annuncia (Fase 1), un turno qualunque, l'Ombra (Fase 2). */
function stati(fragments) {
  const party = { fragments, flags: { pact: true } };
  const annuncia = createBattle('E4', party, 5);
  boss(annuncia).charging = 'm_sentenza';
  const piano = createBattle('E4', party, 5);
  const ombra = cloneState(phase2(party).state);
  ombra.eclipse.stage = 2; ombra.ottavaBuia = true; boss(ombra).charging = 'm_aurora';
  return { annuncia, piano, ombra };
}

test('Nozioni: i dati portano codice e riga a schermo di NARRATIVA §6.3, parola per parola; titoli allineati', () => {
  const doc = tabella63();
  assert.deepEqual(Object.keys(doc), FRAGMENT_IDS);
  for (const f of FRAGMENT_IDS) {
    assert.equal(FRAGMENTS[f].title, doc[f].titolo, `${f}: titolo`);
    assert.equal(FRAGMENTS[f].notionText, doc[f].riga, `${f}: riga a schermo`);
    assert.equal(typeof FRAGMENTS[f].notion, 'string', `${f}: ogni Frammento ha una Nozione`);
  }
  assert.equal(FRAGMENTS.F3.title, 'Tavola dei rintocchi');
  assert.equal(FRAGMENTS.F7.title, 'VII');
  assert.equal(new Set(FRAGMENT_IDS.map((f) => FRAGMENTS[f].notion)).size, 7, 'sette Nozioni distinte');
  // La vista elenca le Nozioni attive con lo stesso codice dei dati.
  assert.deepEqual(observe(createBattle('E4', { fragments: KEPT }, 1)).notions, FRAGMENT_IDS.map((f) => FRAGMENTS[f].notion));
});

test('Nozioni: custodire un Frammento cambia la vista solo nel punto che la sua Nozione dichiara', () => {
  for (const f of FRAGMENT_IDS) {
    // Due sfondi: nessun altro Frammento, e tutti gli altri custoditi.
    for (const [nome, altri] of [['solo', {}], ['con gli altri sei', KEPT]]) {
      const senza = stati({ ...altri, [f]: 'missing' });
      const con = stati({ ...altri, [f]: 'kept' });
      const cambiati = new Set();
      for (const k of ['annuncia', 'piano']) {
        const v0 = observe(senza[k]), v1 = observe(con[k]);
        for (const d of differenze(v0, v1)) {
          if (sotto(d, SEMPRE)) continue;
          assert.ok(sotto(d, DICHIARATO[f]), `${f} (${nome}, ${k}): la vista cambia in «${d}», che la Nozione non dichiara`);
          cambiati.add(d);
        }
        // I comandi di turno sono gli stessi: cambia solo «Incastona» per quel Frammento.
        const comandi = (v) => v.legalActions.filter((a) => !(a.type === 'embed' && a.fragment === f));
        assert.deepEqual(comandi(v1), comandi(v0), `${f}: comandi`);
        assert.equal(v1.eclipse.anchors, v0.eclipse.anchors + 1, `${f}: custodire dà un'Àncora`);
      }
      // …e in ciascuno dei punti dichiarati la vista cambia davvero.
      for (const p of DICHIARATO[f]) assert.ok([...cambiati].some((d) => sotto(d, [p])), `${f} (${nome}): «${p}» non cambia mai`);
    }
  }
});

test('F1: le debolezze di OGNI nemico si vedono dall’inizio dello scontro (non solo Sordine e cristalli)', () => {
  for (const [enc, party] of [['PROVA', {}], ['E2', {}], ['E3', {}], ['E4', { flags: {} }]]) {
    const con = createBattle(enc, { ...party, fragments: { F1: 'kept' } }, 3);
    const senza = createBattle(enc, party, 3);
    for (const e of observe(con).enemies) {
      const u = unit(con, e.id);
      assert.deepEqual([e.known.weak, e.known.resist, e.known.absorb], [u.weak, u.resist, u.absorb], `${enc} ${e.defId}`);
    }
    for (const e of observe(senza).enemies) assert.deepEqual([e.known.weak, e.known.resist, e.known.absorb], [[], [], []], `${enc} ${e.defId} senza F1`);
  }
});

test('F2: di ogni colpo annunciato si vede il bersaglio, ed è quello che il colpo prende', () => {
  let annunciati = 0;
  for (let i = 0; i < 150; i++) {
    const enc = ['E2', 'E3', 'E4'][i % 3];
    let s = createBattle(enc, { fragments: KEPT, flags: { pact: false } }, 700 + i);
    const policy = POLICIES.random();
    const ctx = { rng: makeRng(i), memory: {}, preview: null };
    for (let k = 0; k < 200 && !isOver(s); k++) {
      const u = unit(s, s.current);
      const v = observe(s);
      const attiva = v.notions.includes('bersagliAnnunciati'); // la politica casuale può bruciare F2: allora la Nozione si spegne
      if (!attiva) { assert.ok(v.enemies.every((e) => e.telegraphTargets === null) && v.ordito.every((c) => c.targets === null)); }
      for (const e of attiva ? v.enemies : []) {
        const carica = unit(s, e.id).charging;
        assert.equal(e.telegraphTargets === null, !carica, 'bersagli se e solo se c’è un colpo annunciato');
        // Sull'Ordito il bersaglio sta sulla casella del colpo, anche se la casella è una sagoma.
        const caselle = v.ordito.filter((c) => c.targets);
        if (carica && u.id !== e.id) {
          const c = v.ordito.find((x) => x.targets && (x.masked || x.unitId === e.id));
          if (c) assert.deepEqual(c.targets, e.telegraphTargets);
        }
        assert.ok(caselle.length <= v.enemies.filter((x) => unit(s, x.id).charging).length);
      }
      if (u.side !== 'hero') {
        const r = runEnemyTurn(s);
        if (u.charging && attiva) {
          const atteso = v.enemies.find((e) => e.id === u.id).telegraphTargets;
          const colpo = ofType(r.events, 'enemy_action').find((e) => e.unitId === u.id && e.abilityId === u.charging);
          if (colpo) { assert.deepEqual(colpo.targets, atteso, `${enc} seme ${700 + i}: il bersaglio visto è quello colpito`); annunciati++; }
        }
        s = r.state;
      } else s = applyAction(s, policy.decide(v, ctx)).state;
    }
  }
  assert.ok(annunciati > 80, `colpi annunciati verificati: ${annunciati}`);
  // Anche su una casella oscurata: resta una sagoma (né chi, né quale colpo), ma porta il bersaglio.
  const buio = cloneState(phase2({ fragments: { F2: 'kept' } }).state);
  boss(buio).charging = 'm_aurora';
  const vb = observe(buio);
  const casella = vb.ordito.find((c) => c.targets);
  assert.ok(casella && casella.masked && casella.slot >= vb.eclipse.anchors, 'la casella del colpo è oltre l’unica Àncora');
  assert.deepEqual([casella.unitId, casella.telegraph, casella.side], [null, null, 'enemy']);
  assert.deepEqual([...casella.targets].sort(), buio.units.filter((u) => u.side === 'hero' && u.alive).map((u) => u.id).sort());
  // Senza F2: nessun bersaglio, da nessuna parte.
  const s = createBattle('E4', { fragments: { ...KEPT, F2: 'missing' } }, 5);
  boss(s).charging = 'm_sentenza';
  const v = observe(s);
  assert.equal(v.enemies[0].telegraphTargets, null);
  assert.ok(v.ordito.every((c) => c.targets === null));
});

test('F3: la vita dei boss resta leggibile, anche durante l’Eclissi (e solo con F3)', () => {
  for (const stage of [0, 1, 2, 3]) {
    const mk = (f3) => { const s = cloneState(phase2({ fragments: { ...KEPT, F3: f3 } }).state); s.eclipse.stage = stage; s.ottavaBuia = stage >= 2; return observe(s).enemies[0]; };
    assert.deepEqual([mk('kept').hp, mk('kept').maxHp], [1500, 1500], `stadio ${stage}, F3 custodito`);
    assert.deepEqual([mk('missing').hp, mk('missing').maxHp], [null, null], `stadio ${stage}, senza F3`);
    assert.deepEqual([mk('lyra').hp, mk('lyra').maxHp], [null, null], `stadio ${stage}, F3 incastonato: Nozione spenta`);
  }
  // I nemici normali mostrano la vita comunque: F3 riguarda i boss.
  assert.ok(observe(createBattle('E2', {}, 1)).enemies.every((e) => e.hp === e.maxHp && e.hp > 0));
});

test('F4: l’Indugio sposta una casella in più; l’anteprima lo mostra', () => {
  assert.equal(FRAGMENTS.F4.notionValue, 1);
  for (const [enc, base] of [['E3', ABILITIES.l_indugio.slots], ['E4', ABILITIES.l_indugio.slots - 1]]) {
    const target = enc === 'E3' ? 'e1' : 'e1'; // E3: un cristallo (nessuna resistenza); E4: Malakor (ne toglie una)
    const caselle = (f4) => {
      const s = advanceTo(createBattle(enc, { fragments: { ...KEPT, F4: f4 } }, 2), 'lyra', (x) => getLegalActions(x, x.current).find((a) => a.id === 'chiama'));
      const a = { type: 'ability', id: 'l_indugio', target };
      const prima = observePreview(s, { type: 'ability', id: 'l_ray', target }).after.findIndex((c) => c.unitId === target);
      const dopo = observePreview(s, a).after.findIndex((c) => c.unitId === target);
      const ev = ofType(applyAction(s, a).events, 'indugio')[0].slots;
      assert.equal(dopo - prima, ev, 'anteprima ed effetto nella stessa unità');
      return ev;
    };
    assert.equal(caselle('missing'), base, `${enc}: senza F4`);
    assert.equal(caselle('kept'), base + 1, `${enc}: F4 custodito`);
    assert.equal(caselle('nove'), base, `${enc}: F4 incastonato`);
  }
});

test('F5: lo Sfiato ripara un poco NOVE; F6: il contrattacco in Egida è più forte', () => {
  const sfiato = (f5) => {
    const s = advanceTo(createBattle('E4', { fragments: { ...KEPT, F5: f5 } }, 4), 'nove', (x) => getLegalActions(x, x.current).find((a) => a.id === 'chiama'));
    unit(s, 'nove').heat = 50; unit(s, 'nove').hp = 100;
    const r = applyAction(s, { type: 'ability', id: 'n_vent', target: null });
    return { ev: ofType(r.events, 'sfiato')[0], hp: unit(r.state, 'nove').hp };
  };
  assert.equal(sfiato('missing').ev.repaired, false);
  assert.equal(sfiato('missing').hp, 100);
  assert.equal(sfiato('kept').ev.repaired, true);
  assert.equal(sfiato('kept').hp, 100 + Math.round(unit(createBattle('E4', { fragments: KEPT }, 4), 'nove').maxHp * FRAGMENTS.F5.notionValue));
  // F6: stesso stato, stesso PRNG, solo la Nozione in più ⇒ il contrattacco vale notionValue volte.
  let base = createBattle('E3', { fragments: { F6: 'missing' } }, 2);
  while (unit(base, base.current).side === 'hero') base = applyAction(base, getLegalActions(base, base.current).find((a) => a.id === 'chiama')).state;
  for (const u of base.units) if (u.side === 'enemy') u.charging = null;
  assert.equal(unit(base, 'kaelen').posture, 'egida');
  const forte = cloneState(base); forte.party.fragments.F6 = 'kept';
  const foe = base.current;
  const d0 = damageTo(runEnemyTurn(base).events, foe, { reaction: true });
  const d1 = damageTo(runEnemyTurn(forte).events, foe, { reaction: true });
  assert.ok(d0 > 0, 'in Egida Kaelen contrattacca');
  assert.ok(Math.abs(d1 / d0 - FRAGMENTS.F6.notionValue) < 0.15, `contrattacco ×${(d1 / d0).toFixed(2)}`);
});

test('F7: dell’avversario si legge il prossimo colpo anche quando non è annunciato, ed è quello che poi fa', () => {
  let letti = 0, nonAnnunciati = 0, alBuio = 0;
  for (let i = 0; i < 40; i++) {
    let s = createBattle('E4', { fragments: KEPT, flags: { pact: i % 2 === 0 } }, 300 + i);
    const policy = POLICIES.imperfect();
    const ctx = { rng: makeRng(i), memory: {}, preview: null };
    for (let k = 0; k < 400 && !isOver(s); k++) {
      const u = unit(s, s.current);
      const v = observe(s);
      const pc = v.enemies[0].prossimoColpo;
      assert.ok(pc && typeof pc.name === 'string' && pc.name.length > 0);
      if (u.side === 'hero') { const cur = s; ctx.preview = (a) => observePreview(cur, a); s = applyAction(s, policy.decide(v, ctx)).state; continue; }
      // Al turno di Malakor la vista dice ciò che sta per fare: annunciare (carica) o colpire.
      const r = runEnemyTurn(s);
      const fatto = r.events.find((e) => (e.type === 'telegraph' || e.type === 'enemy_action') && e.unitId === u.id);
      if (fatto) {
        assert.equal(pc.abilityId, fatto.abilityId, `seme ${300 + i} turno ${s.turnCount}`);
        assert.equal(pc.annuncia, fatto.type === 'telegraph');
        assert.equal(pc.name, ABILITIES[fatto.abilityId].name);
        assert.equal(pc.area, ABILITIES[fatto.abilityId].target === 'all' ? 'all' : 'single');
        letti++;
        if (!u.charging) nonAnnunciati++;
        if (s.eclipse.stage >= 2) alBuio++;
      }
      s = r.state;
    }
  }
  assert.ok(letti > 300 && nonAnnunciati > 150, `colpi letti ${letti}, non annunciati ${nonAnnunciati}`);
  assert.ok(alBuio > 0, 'la Nozione vale anche nell’Ombra: non è annullata dall’Eclissi');
  // Senza F7 (mancante o incastonato) il campo è vuoto per ogni nemico.
  for (const f7 of ['missing', 'kaelen']) assert.equal(observe(createBattle('E4', { fragments: { ...KEPT, F7: f7 } }, 1)).enemies[0].prossimoColpo, null);
});

test('sfumature (C1 d): nessuna tocca la velocità; per OGNI configurazione la velocità degli eroi è quella di base', () => {
  for (const f of FRAGMENT_IDS) assert.equal('speed' in FRAGMENTS[f].nuance, false, `${f}: sfumatura sulla velocità`);
  assert.deepEqual(FRAGMENTS.F2.nuance, {}, 'F2 ha perso speed: 1');
  // Tutte le 5^7 configurazioni (mancante, custodito, incastonato su ciascuno dei tre).
  const stati5 = ['missing', 'kept', ...HERO_IDS];
  let n = 0;
  const cfg = {};
  const giro = (i) => {
    if (i === FRAGMENT_IDS.length) {
      for (const h of HERO_IDS) if (heroStats(h, cfg).speed !== HEROES[h].speed) assert.fail(`${JSON.stringify(cfg)}: velocità di ${h}`);
      n++;
      return;
    }
    for (const st of stati5) { cfg[FRAGMENT_IDS[i]] = st; giro(i + 1); }
  };
  giro(0);
  assert.equal(n, 5 ** 7);
  // In battaglia, anche dopo una Vampata: la velocità non cambia e l'Ordito degli altri non si muove.
  // (una Vampata per eroe per scontro, voce 1b-05: ogni Frammento si prova in uno scontro suo)
  for (const f of FRAGMENT_IDS) {
    let s = createBattle('E4', { fragments: KEPT }, 9 + FRAGMENT_IDS.indexOf(f));
    while (unit(s, s.current).side !== 'hero') s = runEnemyTurn(s).state;
    for (const u of s.units) if (u.side === 'hero') u.hp = u.maxHp;
    s = applyAction(s, { type: 'embed', fragment: f }).state;
    for (const h of HERO_IDS) assert.equal(unit(s, h).speed, HEROES[h].speed, `dopo aver incastonato ${f}`);
    s = applyAction(s, getLegalActions(s, s.current).find((a) => a.id === 'chiama')).state;
  }
  assert.equal(RULES.ancoreMax, 7);
});

test('1b-15: con il cursore su «Custodisci» l’anteprima mostra che cosa la Nozione rende visibile; ed è ciò che poi si vede', () => {
  const eroe = (s) => unit(s, s.current).side === 'hero';
  let conNovita = 0;
  for (let i = 0; i < 40; i++) {
    // E1 fino alla caduta di F1, con politiche diverse (la cieca scopre meno debolezze dell'esperta).
    let s = createBattle('E1', {}, 5150 + i);
    const pol = i % 2 ? POLICIES.expert() : POLICIES.greedy();
    const ctx = { rng: makeRng(i), memory: {}, preview: null };
    while (!isOver(s) && !s.decisione) s = eroe(s) ? applyAction(s, pol.decide(observe(s), ctx)).state : runEnemyTurn(s).state;
    assert.ok(s.decisione, `seed ${5150 + i}: F1 è caduto`);
    const v = observe(s);
    const [incastona, custodisci] = v.legalActions;
    assert.deepEqual([incastona.id, custodisci.id], ['incastona', 'custodisci']);
    const pi = observePreview(s, incastona);
    const pc = observePreview(s, custodisci);
    assert.deepEqual(Object.keys(pc).sort(), ['after', 'rivela']);
    assert.equal(pi.rivela, null, '«Incastona» spegne la Nozione: non rivela niente');
    assert.deepEqual(pi.after, pc.after.map((c) => ({ ...c })), 'le due scelte lasciano lo stesso Ordito');
    // Ciò che l'anteprima promette è ciò che la vista mostra dopo aver custodito, campo per campo.
    const dopo = observe(applyAction(s, custodisci).state);
    assert.equal(pc.rivela.fragment, 'F1');
    assert.equal(pc.rivela.notion, FRAGMENTS.F1.notion);
    assert.equal(pc.rivela.notionText, 'Vedrai le debolezze di ogni nemico.');
    for (const e of v.enemies) {
      const promesso = pc.rivela.enemies.find((x) => x.id === e.id);
      const vero = dopo.enemies.find((x) => x.id === e.id);
      if (JSON.stringify(vero.known) === JSON.stringify(e.known)) { assert.equal(promesso, undefined, 'un nemico di cui non cambia niente non compare'); continue; }
      assert.deepEqual(promesso, { id: e.id, known: vero.known }, `seed ${5150 + i}: solo il campo che la Nozione dichiara`);
      // Il Campanaro è debole a fulmine e ghiaccio: il ghiaccio in E1 non si scopre colpendo (nessuno lo ha).
      assert.ok(promesso.known.weak.includes('ice') && !e.known.weak.includes('ice'));
      conNovita++;
    }
    // L'anteprima non tocca lo stato, e dopo «Incastona» la vista resta quella di prima.
    assert.deepEqual(observe(s), v);
    assert.deepEqual(observe(applyAction(s, incastona).state).enemies.map((e) => e.known), v.enemies.map((e) => e.known));
  }
  assert.ok(conNovita >= 30, `anteprime con una debolezza nuova: ${conNovita}`);
  // Ogni altra azione non rivela niente.
  let s = createBattle('E2', { fragments: KEPT }, 3);
  while (unit(s, s.current).side !== 'hero') s = runEnemyTurn(s).state;
  for (const a of getLegalActions(s, s.current)) assert.equal(observePreview(s, a).rivela, null, a.type);
});

test('1b-15: l’anteprima di «Custodisci» mostra, per ogni Nozione, solo ciò che quella Nozione dichiara (F1, F2, F3, F7; niente per F4–F6)', () => {
  const ATTESI = { F1: ['known'], F2: ['telegraphTargets'], F3: ['hp', 'maxHp'], F4: [], F5: [], F6: [], F7: ['prossimoColpo'] };
  for (const f of FRAGMENT_IDS) {
    // Il boss in Fase 2 (Eclissi) con un colpo annunciato: una decisione aperta su `f`, costruita a mano.
    const { state } = phase2({ fragments: {} });
    const s = JSON.parse(JSON.stringify(state));
    boss(s).charging = 'm_aurora';
    s.decisione = { fragment: f, heroId: s.current, rank: 'standard' };
    const azione = getLegalActions(s, s.current).find((a) => a.id === 'custodisci');
    const r = observePreview(s, azione).rivela;
    assert.deepEqual({ fragment: r.fragment, notion: r.notion, notionText: r.notionText }, { fragment: f, notion: FRAGMENTS[f].notion, notionText: FRAGMENTS[f].notionText });
    const campi = [...new Set(r.enemies.flatMap((e) => Object.keys(e).filter((k) => k !== 'id')))].sort();
    assert.deepEqual(campi, [...ATTESI[f]].sort(), `${f}: campi rivelati`);
    if (!ATTESI[f].length) assert.deepEqual(r.enemies, [], `${f}: un nemico di cui non cambia niente non compare`);
    else assert.deepEqual(r.enemies.map((e) => e.id), [boss(s).id]);
    const dopo = observe(applyAction(s, azione).state);
    const prima = observe(s);
    for (const e of r.enemies) for (const k of ATTESI[f]) {
      assert.notDeepEqual(e[k], prima.enemies.find((x) => x.id === e.id)[k]);
      if (k !== 'prossimoColpo' && k !== 'telegraphTargets') assert.deepEqual(e[k], dopo.enemies.find((x) => x.id === e.id)[k], `${f}: ${k} è ciò che poi si vede`);
    }
  }
});

test('1b-20, NARRATIVA §6.5: il lucchetto dell’Indugio si disegna anche sopra una sagoma, sulla prossima casella del nemico', () => {
  const { state } = phase2({ fragments: {} }); // zero Àncore: nell'Eclissi tutte le caselle sono sagome
  const s = JSON.parse(JSON.stringify(state));
  assert.ok(observe(s).ordito.every((c) => c.masked && c.lucchetto === false));
  boss(s).lucchetto = true;
  const v = observe(s);
  const con = v.ordito.filter((c) => c.lucchetto);
  assert.equal(con.length, 1, 'una casella sola: la sua prossima');
  assert.equal(con[0].masked, true);
  assert.deepEqual({ unitId: con[0].unitId, side: con[0].side, telegraph: con[0].telegraph }, { unitId: null, side: 'enemy', telegraph: null }, 'resta una sagoma: dice che è di un nemico, non di chi');
  assert.equal(con[0].slot, v.ordito.findIndex((c) => c.side === 'enemy'), 'è la PRIMA casella nemica');
  assert.equal(v.enemies[0].lucchetto, true);
});

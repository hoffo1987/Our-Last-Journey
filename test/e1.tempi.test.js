// Voce 1b-03 (PIANO_1B): E1 in quattro tempi (NARRATIVA §8.2, I.03–I.07; D-24).
//  - in ogni tempo le azioni lecite sono solo quelle del tempo;
//  - un tempo non rende disponibile una meccanica che beats.json insegna in un altro beat;
//  - nei tempi 1–3 nessun eroe cade (lezioni di una meccanica sola), nel tempo 4 il pavimento non c'è.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createBattle, applyAction, runEnemyTurn, observe, isOver, getLegalActions } from '../src/combat/index.js';
import { ENCOUNTERS } from '../src/data/combat/encounters.js';
import { ENEMIES } from '../src/data/combat/enemies.js';
import { ABILITIES } from '../src/data/combat/abilities.js';
import { HEROES } from '../src/data/combat/heroes.js';
import { POLICIES } from '../sim/policies.js';
import { makeRng } from '../src/combat/rng.js';

const BEATS = JSON.parse(readFileSync(new URL('../docs/gate0/beats.json', import.meta.url), 'utf8')).beats;
const beat = (id) => BEATS.find((b) => b.id === id);
const TEMPI = ENCOUNTERS.E1.waves;

// Le azioni di ogni tempo, scritte a mano da NARRATIVA §8.2 e PIANO_1B 1b-03 (non lette dai dati).
// Un'idea per tempo; le abilità in lingua piana entrano nel menu quando NARRATIVA §8.3 lo dice: Colpo in
// I.03; Raggio in I.04; Arco e Scarica in I.05; Spaccata e Cura in I.06; Dietro di me in I.07.
const ATTESE = [
  { tempo: 1, beat: 'I.03', eroi: ['kaelen'], azioni: { kaelen: ['k_strike'] }, postura: false },
  { tempo: 2, beat: 'I.04', eroi: ['kaelen', 'lyra'], azioni: { kaelen: ['k_strike'], lyra: ['l_indugio', 'l_ray'] }, postura: false },
  { tempo: 3, beat: 'I.05', eroi: ['kaelen', 'lyra', 'nove'], azioni: { kaelen: ['k_strike'], lyra: ['l_indugio', 'l_ray'], nove: ['n_arc', 'n_surge', 'n_vent'] }, postura: false },
  { tempo: 4, beat: 'I.06', eroi: ['kaelen', 'lyra', 'nove'], azioni: { kaelen: ['k_cleave', 'k_strike'], lyra: ['l_heal', 'l_indugio', 'l_ray', 'l_sprone'], nove: ['n_arc', 'n_surge', 'n_vent'] }, postura: true },
];
// Dopo la caduta di F1 (I.07) nel tempo 4 si aggiungono: «Dietro di me», la decisione, l'incastono.
const DOPO_F1 = { kaelen: ['k_cover'] };

/** Le voci del Lessico che un'azione (o un nemico) porta a schermo: la chiave è il nome in beats.json. */
function vociDi(azione) {
  if (azione.type === 'stance') return ['Affondo'];
  if (azione.type === 'decisione') return ['Frammento', 'Incastona o custodisci', 'Vampata'];
  if (azione.type === 'embed') return ['Frammento', 'Vampata'];
  if (azione.type !== 'ability') return [`?${azione.type}`];
  const ab = ABILITIES[azione.id];
  const out = [];
  if (ab.posture === 'affondo') out.push('Affondo'); // la Spaccata si usa solo in Affondo
  if (ab.effect === 'delay') out.push('Indugio', 'Ordito');
  if (ab.effect === 'haste') out.push('Sprone');
  if (ab.effect === 'vent') out.push('Sfiato');
  if (ab.fuorigiri) out.push('Fuorigiri');
  if (ab.cadenza) out.push('Cadenza');
  return out;
}

/** Gioca E1 con una politica e chiama `visita(stato, tempo)` a ogni turno di un eroe. */
function gioca(seed, policy, visita) {
  let s = createBattle('E1', {}, seed);
  const ctx = { rng: makeRng(seed + 7), memory: {}, preview: null };
  for (let guard = 0; guard < 3000 && !isOver(s); guard++) {
    const u = s.units.find((x) => x.id === s.current);
    if (u.side === 'hero') {
      visita(s, TEMPI[s.wave].tempo);
      s = applyAction(s, policy.decide(observe(s), ctx)).state;
    } else s = runEnemyTurn(s).state;
  }
  return s;
}

test('1b-03: E1 ha quattro tempi, ognuno col suo beat, i suoi eroi e il suo elenco di azioni', () => {
  assert.deepEqual(TEMPI.map((w) => w.tempo), [1, 2, 3, 4]);
  assert.deepEqual(TEMPI.map((w) => w.beat), ATTESE.map((a) => a.beat));
  let presenti = [];
  TEMPI.forEach((w, i) => {
    presenti = [...presenti, ...w.heroes];
    assert.deepEqual(presenti, ATTESE[i].eroi, `tempo ${w.tempo}: eroi presenti`);
    assert.equal(beat(w.beat).incontro, 'E1');
    const allowed = Object.fromEntries(Object.entries(w.allowed).map(([h, ids]) => [h, [...ids].sort()]));
    assert.deepEqual(allowed, ATTESE[i].azioni, `tempo ${w.tempo}: allowed`);
    for (const h of presenti) assert.ok(w.allowed[h], `tempo ${w.tempo}: ${h} ha un elenco (niente kit intero per omissione)`);
    assert.equal(!w.noStance, ATTESE[i].postura, `tempo ${w.tempo}: cambio di postura`);
    assert.equal(w.noItems, true);
  });
  assert.deepEqual(TEMPI.map((w) => w.heroHpFloor ?? 0), [1, 1, 1, 0], 'il pavimento resta nei tempi 1–3 e si toglie nel 4');
  assert.deepEqual(TEMPI.map((w) => w.enemies), [['sordina_prima'], ['sordina', 'sordina'], ['sordina', 'sordina', 'sordina', 'sordina'], ['campanaro']]);
  assert.deepEqual(TEMPI[3].caduta.sblocca, DOPO_F1);
  // La Risonanza si insegna nel tempo 4: prima, nessun nemico ha la barra.
  TEMPI.forEach((w) => { for (const e of w.enemies) assert.equal(ENEMIES[e].shield > 0, w.tempo === 4, `${e}: Risonanza solo nel tempo 4`); });
  // Il colpo pesante è annunciato dall'ingresso nei tempi 1 e 2.
  assert.deepEqual(TEMPI[0].startCharging, { 0: 's_toll' });
  assert.deepEqual(TEMPI[1].startCharging, { 1: 's_toll' });
});

test('1b-03: in ogni tempo le azioni lecite sono solo quelle del tempo (400 partite, quattro politiche)', () => {
  const viste = new Map(); // tempo → eroe → insieme di azioni viste lecite
  const politiche = [() => POLICIES.random(), () => POLICIES.greedy(), () => POLICIES.expert(), () => POLICIES.imperfect()];
  let vittorie = 0;
  for (let i = 0; i < 400; i++) {
    const fine = gioca(9000 + i, politiche[i % 4](), (s, tempo) => {
      const u = s.units.find((x) => x.id === s.current);
      const att = ATTESE[tempo - 1];
      const f1 = s.caduta?.fatta === true; // dopo la caduta di F1 (voce 1b-04)
      for (const a of getLegalActions(s, u.id)) {
        if (a.type === 'ability') {
          const lecite = [...att.azioni[u.id], ...((f1 && DOPO_F1[u.id]) || [])];
          assert.ok(lecite.includes(a.id), `tempo ${tempo}, ${u.id}: ${a.id} non è del tempo`);
          if (!viste.has(tempo)) viste.set(tempo, {});
          ((viste.get(tempo)[u.id]) ??= new Set()).add(a.id);
        } else if (a.type === 'stance') assert.ok(att.postura, `tempo ${tempo}: cambio di postura`);
        else assert.ok(tempo === 4 && (a.type === 'decisione' || a.type === 'embed'), `tempo ${tempo}: azione di tipo ${a.type}`);
        assert.notEqual(a.type, 'item');
        assert.notEqual(a.type, 'controcanto');
        if (a.type === 'ability') assert.ok(!ABILITIES[a.id].cadenza, 'nessuna Cadenza in E1 (si insegna in II.07)');
      }
      // Tempi 1–3: Kaelen resta in Egida.
      if (tempo < 4) assert.equal(s.units.find((x) => x.id === 'kaelen').posture, 'egida');
    });
    if (fine.over === 'victory') vittorie++;
  }
  // Ogni azione di ogni tempo è stata davvero offerta almeno una volta.
  for (const att of ATTESE) for (const [h, ids] of Object.entries(att.azioni)) {
    assert.deepEqual([...viste.get(att.tempo)[h]].filter((id) => !(DOPO_F1[h] ?? []).includes(id)).sort(), ids, `tempo ${att.tempo}, ${h}`);
  }
  assert.ok(vittorie > 0);
});

test('1b-03: un tempo non insegna una meccanica che beats.json assegna a un altro beat', () => {
  const gia = new Set(['Egida']); // la postura con cui Kaelen entra: I.03 la insegna, nessun comando la porta
  assert.deepEqual(beat('I.03').insegna, ['Egida']);
  for (const w of TEMPI) {
    const nuove = new Set();
    const azioni = Object.entries(w.allowed).flatMap(([, ids]) => ids.map((id) => ({ type: 'ability', id })));
    if (!w.noStance) azioni.push({ type: 'stance' });
    for (const a of azioni) for (const v of vociDi(a)) if (!gia.has(v)) nuove.add(v);
    if (w.enemies.some((e) => ENEMIES[e].shield > 0)) for (const v of ['Risonanza', 'Infranto']) if (!gia.has(v)) nuove.add(v);
    const insegna = beat(w.beat).insegna;
    for (const v of nuove) assert.ok(insegna.includes(v), `tempo ${w.tempo}: «${v}» non è fra le voci di ${w.beat} (${insegna.join(', ')})`);
    for (const v of insegna) assert.ok(nuove.has(v) || gia.has(v), `tempo ${w.tempo}: ${w.beat} insegna «${v}», ma nessuna azione del tempo la porta`);
    assert.ok(nuove.size <= 4, `tempo ${w.tempo}: al più 4 voci nuove`);
    for (const v of nuove) gia.add(v);
    if (w.caduta) {
      // I.07, dentro il tempo 4: la decisione e l'incastono; «Dietro di me» è lingua piana, non una voce del Lessico.
      const dopo = new Set([...vociDi({ type: 'decisione' }), ...vociDi({ type: 'embed' })]);
      for (const ids of Object.values(w.caduta.sblocca)) for (const id of ids) for (const v of vociDi({ type: 'ability', id })) dopo.add(v);
      assert.deepEqual([...dopo].sort(), [...beat(w.caduta.beat).insegna].sort());
    }
  }
  // Niente elementi in E1: si insegnano in E2 (D-24). Lyra ha solo la Luce, NOVE solo il Fulmine.
  const elementi = (h) => [...new Set(TEMPI.flatMap((w) => w.allowed[h] ?? []).map((id) => ABILITIES[id].element).filter(Boolean))];
  assert.deepEqual(elementi('lyra'), ['light']);
  assert.deepEqual(elementi('nove'), ['lightning']);
  for (const h of Object.keys(HEROES)) for (const w of TEMPI) for (const id of w.allowed[h] ?? []) assert.ok([...HEROES[h].abilities].includes(id), `${id} è nel kit di ${h}`);
});

test('1b-03: tempo 1, Kaelen solo in Egida; il colpo pesante è annunciato, lui lo aspetta e contrattacca', () => {
  for (let seed = 0; seed < 60; seed++) {
    let s = createBattle('E1', {}, seed);
    const v = observe(s);
    assert.equal(v.tempo, 1);
    assert.deepEqual(v.heroes.map((h) => h.id), ['kaelen']);
    assert.equal(v.enemies[0].telegraph.abilityId, 's_toll', 'annunciato dal primo istante');
    assert.equal(v.enemies[0].maxShield, 0, 'nessuna barra della Risonanza nel tempo 1');
    assert.deepEqual(v.legalActions.map((a) => a.id), ['k_strike']);
    const ev = [];
    while (!isOver(s) && s.wave === 0) {
      const r = s.units.find((x) => x.id === s.current).side === 'hero' ? applyAction(s, getLegalActions(s, s.current)[0]) : runEnemyTurn(s);
      ev.push(...r.events); s = r.state;
    }
    assert.ok(ev.some((e) => e.type === 'enemy_action' && e.abilityId === 's_toll' && e.provoked), 'il colpo pesante cade su Kaelen in Egida');
    assert.ok(ev.some((e) => e.type === 'counter' && e.unitId === 'kaelen'), 'Kaelen contrattacca');
    assert.ok(!ev.some((e) => e.type === 'damage' && e.scripted), 'nessun danno scritto: via il Rintocco che lasciava Kaelen al 15 %');
    // Tempo 2: entra Lyra e agisce subito; una Sordina sta già caricando, e si vede sull'Ordito.
    assert.equal(s.current, 'lyra');
    const v2 = observe(s);
    assert.equal(v2.tempo, 2);
    assert.equal(v2.enemies.filter((e) => e.telegraph).length, 1);
    assert.ok(v2.ordito.some((x) => x.telegraph));
    assert.ok(v2.legalActions.some((a) => a.id === 'l_indugio'));
  }
});

test('1b-03: tempo 3, NOVE spazza le Sordine, entra al La e la sua prima mossa è lo Sfiato; tempi 1–3 senza cadute', () => {
  for (let seed = 0; seed < 60; seed++) {
    let s = createBattle('E1', {}, 300 + seed);
    const pol = seed % 2 ? POLICIES.random() : POLICIES.greedy();
    const ctx = { rng: makeRng(seed), memory: {}, preview: null };
    const ev = [];
    let ingresso = null;
    while (!isOver(s) && s.wave < 3) {
      const eroe = s.units.find((x) => x.id === s.current).side === 'hero';
      const r = eroe ? applyAction(s, pol.decide(observe(s), ctx)) : runEnemyTurn(s);
      ev.push(...r.events); s = r.state;
      if (!ingresso && r.events.some((e) => e.type === 'entrance')) ingresso = { state: s, events: r.events };
      for (const u of s.units) if (u.side === 'hero' && u.present && s.wave < 3) assert.ok(u.alive && u.hp >= 1, `seed ${seed}: nei tempi 1–3 nessuno cade`);
    }
    assert.ok(ingresso, 'NOVE è entrato');
    assert.deepEqual(ingresso.events.filter((e) => e.type === 'entrance'), [{ type: 'entrance', heroId: 'nove' }]);
    const scritti = ingresso.events.filter((e) => e.type === 'damage' && e.scripted);
    // Un colpo solo spazza le Sordine (I.05): delle quattro arrivate due cadono sul colpo, le altre restano malconce.
    assert.deepEqual(TEMPI[2].entrance, { hero: 'nove', abbatte: 2, damageRatio: 0.6, heat: 100 });
    assert.equal(scritti.length, 4);
    assert.deepEqual(scritti.map((d) => d.amount), [80, 80, 48, 48].map((x) => x * ENEMIES.sordina.maxHp / 80));
    const cadute = ingresso.events.slice(ingresso.events.findIndex((e) => e.type === 'entrance')).filter((e) => e.type === 'ko');
    assert.deepEqual(cadute, scritti.slice(0, 2).map((d) => ({ type: 'ko', unitId: d.targetId, side: 'enemy' })), 'le prime due cadono sul colpo');
    assert.equal(ingresso.events.indexOf(cadute[0]), ingresso.events.indexOf(scritti[0]) + 1);
    const rimaste = observe(ingresso.state).enemies;
    assert.equal(rimaste.length, 2, 'ne restano due, in piedi');
    for (const e of rimaste) assert.equal(e.hp, ENEMIES.sordina.maxHp - Math.floor(ENEMIES.sordina.maxHp * 0.6));
    assert.ok(!observe(ingresso.state).ordito.some((x) => cadute.some((k) => k.unitId === x.unitId)), 'chi è stato spazzato via non sta sull’Ordito');
    // Un'idea sola (il Fuorigiri si paga con uno Sfiato): nessun comando nuovo per Lyra, e niente Cura prima di I.06.
    assert.ok(!TEMPI[2].allowed.lyra.includes('l_heal') && TEMPI[3].allowed.lyra.includes('l_heal'));
    assert.deepEqual(TEMPI[2].allowed.lyra, TEMPI[1].allowed.lyra);
    assert.deepEqual(TEMPI[2].allowed.kaelen, TEMPI[1].allowed.kaelen);
    assert.equal(ingresso.state.current, 'nove');
    assert.equal(ingresso.state.units.find((u) => u.id === 'nove').heat, 100);
    assert.deepEqual(getLegalActions(ingresso.state, 'nove').map((a) => a.id), ['n_vent'], 'surriscaldato e scoperto: solo lo Sfiato');
    assert.equal(ev.filter((e) => e.type === 'ko' && e.side === 'hero').length, 0);
    assert.equal(ev.filter((e) => e.type === 'heat_sustained').length, 0, 'nel tempo 3 nessuno regge il calore a NOVE: lo si scopre nel tempo 4, con lo Sprone');
    assert.equal(s.heroHpFloor, 0, 'nel tempo 4 il pavimento non c’è');
    assert.deepEqual(observe(s).enemies.map((e) => e.name), ['Campanaro Sordo']);
  }
});

test('1b-03: nel tempo 4 gli eroi possono cadere (nessun pavimento), e la politica esperta vince', () => {
  let s = createBattle('E1', {}, 5);
  const ctx = { rng: makeRng(1), memory: {}, preview: null };
  const pol = POLICIES.expert();
  while (!isOver(s) && s.wave < 3) s = s.units.find((x) => x.id === s.current).side === 'hero' ? applyAction(s, pol.decide(observe(s), ctx)).state : runEnemyTurn(s).state;
  // A un punto di vita, senza pavimento, il primo colpo del Campanaro abbatte chi lo riceve.
  let caduto = false;
  for (let i = 0; i < 40 && !isOver(s) && !caduto; i++) {
    const eroe = s.units.find((x) => x.id === s.current).side === 'hero';
    if (!eroe) for (const u of s.units) if (u.side === 'hero') u.hp = 1;
    const r = eroe ? applyAction(s, pol.decide(observe(s), ctx)) : runEnemyTurn(s);
    if (r.events.some((e) => e.type === 'ko' && e.side === 'hero')) caduto = true;
    s = r.state;
  }
  assert.ok(caduto);
  let vinte = 0;
  for (let i = 0; i < 40; i++) if (gioca(700 + i, POLICIES.expert(), () => {}).over === 'victory') vinte++;
  assert.ok(vinte >= 38, `l'esperta vince E1 (${vinte}/40)`);
});

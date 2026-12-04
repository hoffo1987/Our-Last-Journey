// Stato di battaglia: un oggetto semplice (solo numeri, stringhe, array, oggetti) quindi
// serializzabile in JSON e clonabile a basso costo. Il motore clona e poi muta la copia.

import { HEROES, HERO_IDS } from '../data/combat/heroes.js';
import { ENEMIES } from '../data/combat/enemies.js';
import { ENCOUNTERS } from '../data/combat/encounters.js';
import { FRAGMENTS, FRAGMENT_IDS, EMBED_LEVEL } from '../data/combat/fragments.js';
import { DEFAULT_ITEMS, TONICI_DI_BRENN } from '../data/combat/abilities.js';
import { RULES } from '../data/combat/rules.js';
import { seedRng } from './rng.js';

export function cloneState(v) {
  if (v === null || typeof v !== 'object') return v;
  if (Array.isArray(v)) {
    const a = new Array(v.length);
    for (let i = 0; i < v.length; i++) a[i] = cloneState(v[i]);
    return a;
  }
  const o = {};
  for (const k in v) o[k] = cloneState(v[k]);
  return o;
}

/** Stato del party fuori battaglia, con i valori mancanti riempiti. */
export function normalizeParty(p = {}) {
  const fragments = {};
  for (const f of FRAGMENT_IDS) fragments[f] = p.fragments?.[f] ?? 'missing';
  const heroes = {};
  for (const h of HERO_IDS) heroes[h] = { hp: p.heroes?.[h]?.hp ?? null, gauge: p.heroes?.[h]?.gauge ?? 0 };
  return {
    heroes,
    fragments, // 'missing' | 'kept' | 'kaelen' | 'lyra' | 'nove'
    flags: { pact: !!p.flags?.pact, vigil: p.flags?.vigil ?? null },
    items: { ...DEFAULT_ITEMS, ...(p.items ?? {}) },
  };
}

/** Statistiche di un eroe, dati i Frammenti incastonati in lui. */
export function heroStats(heroId, fragments) {
  const base = HEROES[heroId];
  let hpM = 1, atkM = 1, defM = 1, crit = RULES.critChance, cadGain = 1;
  for (const f of FRAGMENT_IDS) {
    if (fragments[f] !== heroId) continue;
    const n = FRAGMENTS[f].nuance;
    hpM += EMBED_LEVEL.maxHp + (n.maxHp ?? 0);
    atkM += EMBED_LEVEL.atk + (n.atk ?? 0);
    defM += EMBED_LEVEL.def + (n.def ?? 0);
    crit += n.crit ?? 0;
    cadGain += n.cadenzaGain ?? 0;
  }
  return {
    maxHp: Math.round(base.maxHp * hpM), atk: Math.round(base.atk * atkM * 10) / 10,
    def: Math.round(base.def * defM * 10) / 10, speed: base.speed, crit, cadGain, // la velocità non cambia mai (C1 d)
  };
}

export function notionActive(state, notion) {
  for (const f of FRAGMENT_IDS) if (FRAGMENTS[f].notion === notion && state.party.fragments[f] === 'kept') return FRAGMENTS[f];
  return null;
}

export function anchorCount(state) {
  let n = 0;
  for (const f of FRAGMENT_IDS) if (state.party.fragments[f] === 'kept') n++;
  return Math.min(n, RULES.ancoreMax);
}

export function makeHero(heroId, party) {
  const st = heroStats(heroId, party.fragments);
  const saved = party.heroes[heroId];
  const hp = saved.hp == null ? st.maxHp : Math.max(1, Math.min(st.maxHp, Math.round(saved.hp)));
  return {
    id: heroId, side: 'hero', name: HEROES[heroId].name,
    hp, maxHp: st.maxHp, atk: st.atk, def: st.def, speed: st.speed, crit: st.crit, cadGain: st.cadGain,
    at: 0, seq: 0, alive: true, present: false,
    posture: HEROES[heroId].posture ?? null,
    heat: 0, overheated: false, sustained: false,
    gauge: Math.max(0, Math.min(RULES.cadenza.max, saved.gauge ?? 0)),
    covered: false, clarity: 0, erased: false,
    vampataUsata: false, // una Vampata per eroe per scontro (il boss è uno scontro solo)
  };
}

export function makeEnemy(state, defId) {
  const def = ENEMIES[defId];
  const ph = def.phases ? def.phases[0] : def;
  return {
    id: `e${++state.enemyCount}`, side: 'enemy', defId, name: def.name, family: def.family, boss: !!def.boss,
    hp: ph.maxHp, maxHp: ph.maxHp, atk: ph.atk, def: ph.def, speed: def.speed, crit: def.crit ?? RULES.critChance,
    at: 0, seq: 0, alive: true, present: true,
    shield: ph.shield, maxShield: ph.shield,
    weak: [...(ph.weak ?? [])], resist: [...(ph.resist ?? [])], absorb: [...(ph.absorb ?? [])],
    infranto: false, charging: null, step: 0, revealed: {}, phase: 0,
    dopo: [], lucchetto: false, // Indugio: chi, alla pari d'istante, deve agire prima; lucchetto finché non agisce
    rage: 1, notes: 0, guard: def.guard ?? 1, resisteIndugio: def.resisteIndugio ?? 0,
  };
}

/** Definizione della fase corrente di un nemico (o il nemico stesso se non ha fasi). */
export function phaseDef(unit) {
  const def = ENEMIES[unit.defId];
  return def.phases ? def.phases[unit.phase] : def;
}

export const unitById = (state, id) => state.units.find((u) => u.id === id);
export const currentUnit = (state) => unitById(state, state.current);
export const heroesOf = (state) => state.units.filter((u) => u.side === 'hero' && u.present);
export const aliveHeroes = (state) => state.units.filter((u) => u.side === 'hero' && u.present && u.alive);
export const aliveEnemies = (state) => state.units.filter((u) => u.side === 'enemy' && u.alive);
export const currentWave = (state) => ENCOUNTERS[state.encounterId].waves[state.wave];
/**
 * Le abilità che il tempo in corso concede a un eroe (E1 le elenca in `allowed`; dopo la caduta del
 * Frammento si aggiungono quelle di `sblocca`), oppure null se il tempo non pone limiti.
 */
export function leciteNelTempo(state, heroId) {
  const wave = currentWave(state);
  if (!wave.allowed?.[heroId]) return null;
  return [...wave.allowed[heroId], ...((state.caduta && wave.caduta?.sblocca?.[heroId]) || [])];
}

export function initialState(encounterId, partyState, seed) {
  const enc = ENCOUNTERS[encounterId];
  if (!enc) throw new Error(`Incontro sconosciuto: ${encounterId}`);
  const party = normalizeParty(partyState);
  // Frammenti non ancora ottenibili a questo punto del beat sheet: ignorati.
  for (const f of FRAGMENT_IDS) if (!enc.fragmentsObtainable.includes(f)) party.fragments[f] = 'missing';
  const state = {
    v: 1, encounterId, seed: seed | 0, rng: seedRng(seed | 0),
    now: 0, seq: 0, turnCount: 0, current: null, enemyCount: 0,
    units: [], wave: -1,
    party: { fragments: party.fragments, flags: party.flags, items: party.items },
    registro: {}, eclipse: { stage: 0, counter: 0, sinceErase: 0 }, ottavaBuia: false, controcantoUses: 0,
    lastHeroActor: null,
    turnFlags: { stance: false },
    // F1 dentro E1 (voce 1b-04). caduta: il Frammento caduto in questo scontro e chi l'ha fatto cadere;
    // decisione: lo scontro aspetta «Incastona» o «Custodisci» da heroId (rank: il rango dell'azione sospesa).
    caduta: null, decisione: null,
    // Punti di ripresa (voce 1b-18): { scontro, corrente }, scritti da index.js. Ogni punto porta lo stato
    // serializzato in una stringa JSON, così clonare lo stato a ogni azione non lo ricopia.
    ripresa: null,
    heroHpFloor: 0, over: null, overReason: null, openingEvents: [],
  };
  for (const h of HERO_IDS) state.units.push(makeHero(h, party));
  return state;
}

/** Stato del party da portare fuori dalla battaglia (HP e Cadenza si conservano). */
export function exportParty(state) {
  const heroes = {};
  for (const u of state.units) if (u.side === 'hero') heroes[u.id] = { hp: u.alive ? u.hp : 0, gauge: u.gauge };
  return { heroes, fragments: { ...state.party.fragments }, flags: { ...state.party.flags }, items: { ...state.party.items } };
}

/** Dopo una vittoria: recupero parziale; chi è a terra si rialza. */
export function recoverAfterFight(partyState) {
  const p = normalizeParty(partyState);
  for (const h of HERO_IDS) {
    const max = heroStats(h, p.fragments).maxHp;
    const hp = p.heroes[h].hp == null ? max : p.heroes[h].hp;
    p.heroes[h].hp = hp <= 0 ? Math.round(max * RULES.betweenFights.reviveRatio)
      : Math.min(max, hp + Math.round(max * RULES.betweenFights.recoverRatio));
  }
  return p;
}

/**
 * La Brace d'Eco: vita piena, Cadenze a zero tranne chi veglia. NON ricarica le scorte (voce 1b-17):
 * i Tonici sono due per tutta la partita e restano quelli che erano.
 */
export function restAtBrace(partyState, { pact = false, vigil = null } = {}) {
  const p = normalizeParty(partyState);
  for (const h of HERO_IDS) p.heroes[h] = { hp: null, gauge: h === vigil ? RULES.vigilGauge : 0 };
  p.flags = { pact, vigil };
  return p;
}

/** Brenn dà i Tonici dopo E1 (I.08): le scorte diventano quelle di TONICI_DI_BRENN, una volta sola. */
export function riceviTonici(partyState) {
  const p = normalizeParty(partyState);
  p.items = { ...p.items, tonic: TONICI_DI_BRENN };
  return p;
}

/** Incastona un Frammento dal menu (fuori battaglia): nessuna Vampata. */
export function embedFromMenu(partyState, fragment, heroId) {
  const p = normalizeParty(partyState);
  if (p.fragments[fragment] !== 'kept') throw new Error(`Frammento non custodito: ${fragment}`);
  p.fragments[fragment] = heroId;
  return p;
}

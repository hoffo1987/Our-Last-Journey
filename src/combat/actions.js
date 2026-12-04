// Azioni degli eroi: mosse legali e loro risoluzione.
// Azione = { type: 'ability' | 'item' | 'controcanto' | 'stance' | 'embed' | 'pass', id?, target?, fragment? }
// 'stance' ed 'embed' sono azioni gratuite (non chiudono il turno), al massimo una per tipo a turno.

import { HEROES, HERO_IDS } from '../data/combat/heroes.js';
import { ABILITIES, ITEMS } from '../data/combat/abilities.js';
import { FRAGMENT_IDS } from '../data/combat/fragments.js';
import { RULES } from '../data/combat/rules.js';
import { EV, emit } from './events.js';
import { unitById, currentUnit, aliveHeroes, aliveEnemies, currentWave, heroStats, notionActive, phaseDef } from './state.js';
import { bringToFront } from './timeline.js';
import { dealDamage, heal, addGauge } from './damage.js';
import { endTurn, dissolveEclipse, checkOutcome } from './flow.js';

export const actionKey = (a) => `${a.type}:${a.id ?? a.fragment ?? ''}:${a.target ?? ''}`;

/** La chiave con cui Malakor scheda una mossa (il bersaglio non conta). */
const registroKey = (a) => (a.type === 'controcanto' ? 'controcanto' : a.id);

/** Il Registro è attivo finché è in vita un nemico la cui fase lo prevede (Malakor, Fase 1). */
export function registroActive(state) {
  return state.units.some((u) => u.side === 'enemy' && u.alive && phaseDef(u).registro);
}

function targetsFor(state, actor, kind) {
  switch (kind) {
    case 'enemy': return aliveEnemies(state).map((u) => u.id);
    case 'ally': return aliveHeroes(state).map((u) => u.id);
    case 'allyOther': return aliveHeroes(state).filter((u) => u.id !== actor.id).map((u) => u.id);
    case 'koAlly': return state.units.filter((u) => u.side === 'hero' && u.present && !u.alive).map((u) => u.id);
    default: return [null]; // 'self', 'allEnemies'
  }
}

export function controcantoReady(state) {
  if (!state.party.flags.pact) return false;
  if (state.controcantoUses >= RULES.controcanto.perBattle) return false;
  return HERO_IDS.every((h) => { const u = unitById(state, h); return u.present && u.alive && u.gauge >= RULES.controcanto.gaugeCost; });
}

export function getLegalActions(state, actorId) {
  if (state.over || state.current !== actorId) return [];
  const u = unitById(state, actorId);
  if (!u || u.side !== 'hero') return [];
  const out = [];
  const wave = currentWave(state);
  // Totalità: l'eroe cancellato può solo lasciar passare il turno (e non brucia Frammenti).
  if (u.erased) return [{ type: 'pass' }];
  if (!state.turnFlags.vampata) for (const f of FRAGMENT_IDS) if (state.party.fragments[f] === 'kept') out.push({ type: 'embed', fragment: f });
  // Surriscaldato e non sostenuto: l'unica azione di turno è lo Sfiato.
  if (u.overheated) { out.push({ type: 'ability', id: 'n_vent', target: null }); return out; }
  if (u.posture && !state.turnFlags.stance && !wave.noStance) out.push({ type: 'stance' });
  const allowed = wave.allowed?.[u.id];
  const ids = [...HEROES[u.id].abilities];
  if (u.gauge >= RULES.cadenza.max) ids.push(HEROES[u.id].cadenza);
  for (const id of ids) {
    const ab = ABILITIES[id];
    if (allowed && !allowed.includes(id)) continue;
    if (ab.posture && ab.posture !== u.posture) continue;
    if (id === 'n_vent' && u.heat <= 0) continue;
    for (const t of targetsFor(state, u, ab.target)) out.push({ type: 'ability', id, target: t });
  }
  if (!wave.noItems) {
    for (const id of Object.keys(ITEMS)) {
      if ((state.party.items[id] ?? 0) <= 0) continue;
      for (const t of targetsFor(state, u, ITEMS[id].target)) out.push({ type: 'item', id, target: t });
    }
  }
  if (controcantoReady(state)) for (const t of targetsFor(state, u, 'enemy')) out.push({ type: 'controcanto', target: t });
  return out;
}

function setHeat(unit, heat, ctx) {
  unit.heat = Math.max(0, Math.min(RULES.heat.max, heat));
  emit(ctx, EV.HEAT_CHANGE, { unitId: unit.id, heat: unit.heat });
  if (unit.heat > RULES.heat.overheatAbove && !unit.overheated) {
    unit.overheated = true;
    unit.sustained = false;
    emit(ctx, EV.OVERHEAT, { unitId: unit.id, heat: unit.heat });
  }
}

/** Effetti comuni a ogni azione di supporto su un compagno: chiamare, sostenere. */
function supportEffects(state, actor, target, ctx) {
  if (!target || target.side !== 'hero' || target.id === actor.id || !target.alive) return;
  if (target.erased) { target.erased = false; emit(ctx, EV.HERO_CALLED, { heroId: target.id, by: actor.id }); }
  if (target.overheated && !target.sustained) { target.sustained = true; emit(ctx, EV.HEAT_SUSTAINED, { unitId: target.id, by: actor.id }); }
  addGauge(actor, RULES.cadenza.onSupport, ctx);
}

function embed(state, u, fragment, ctx) {
  state.party.fragments[fragment] = u.id;
  const st = heroStats(u.id, state.party.fragments);
  u.maxHp = st.maxHp; u.atk = st.atk; u.def = st.def; u.speed = st.speed; u.crit = st.crit; u.cadGain = st.cadGain;
  emit(ctx, EV.FRAGMENT_EMBEDDED, { fragment, heroId: u.id, inBattle: true });
  // Vampata: ripristino completo, e l'eroe vede chiaro per due turni.
  u.hp = u.maxHp;
  u.heat = 0; u.overheated = false; u.sustained = false;
  u.clarity = RULES.eclipse.clarityTurns;
  state.turnFlags.vampata = true;
  emit(ctx, EV.VAMPATA, { heroId: u.id, clarityTurns: u.clarity });
  // Il prezzo: ciò che brucia davanti all'Archivista finisce nel suo Registro (Fase 1: Note);
  // davanti a Colui che non ha ieri nutre l'Eclissi (Fase 2: avanza di due passi).
  for (const e of state.units) {
    if (e.side !== 'enemy' || !e.alive) continue;
    const ph = phaseDef(e);
    if (ph.registro) {
      e.notes = Math.min(RULES.registro.maxNotes, e.notes + RULES.registro.vampataNotes);
      e.rage = 1 + e.notes * RULES.registro.notePower;
      emit(ctx, EV.REGISTRO_BURN, { fragment, notes: e.notes });
    } else if (ph.eclipse) {
      state.eclipse.counter += RULES.eclipse.vampataAdvance;
      e.rage = Math.round((e.rage + RULES.eclipse.vampataRage) * 100) / 100;
      emit(ctx, EV.ECLIPSE_FED, { fragment, counter: state.eclipse.counter, rage: e.rage });
    }
  }
}

function applyEffect(state, u, ab, target, mult, ctx) {
  switch (ab.effect) {
    case 'delay': {
      const amount = Math.round(ab.delay * target.delayResist * mult);
      target.at += amount;
      state.rimando += amount;
      emit(ctx, EV.TIMELINE_DELAY, { targetId: target.id, amount });
      break;
    }
    case 'haste':
      if (mult < 1) target.at = state.now + Math.round((target.at - state.now) * mult);
      else bringToFront(state, target);
      emit(ctx, EV.TIMELINE_HASTE, { targetId: target.id });
      break;
    case 'barrier': {
      const longer = notionActive(state, 'longBarrier');
      target.barrier = { amount: Math.round(ab.amount * mult), turns: ab.turns + (longer ? longer.notionValue : 0) };
      emit(ctx, EV.BARRIER, { targetId: target.id, amount: target.barrier.amount, turns: target.barrier.turns });
      break;
    }
    case 'heal': heal(state, target, ab.amount * mult, ctx); break;
    case 'revive':
      target.alive = true;
      target.hp = Math.max(1, Math.round(target.maxHp * ab.ratio * mult));
      target.heat = 0; target.at = state.now + RULES.rank.standard * Math.round(RULES.timeBase / target.speed); target.seq = ++state.seq;
      emit(ctx, EV.REVIVE, { targetId: target.id, hp: target.hp });
      break;
    case 'call': addGauge(target, ab.gauge * mult, ctx); break;
    case 'cover': target.covered = true; emit(ctx, EV.COVER, { unitId: u.id, targetId: target.id }); break;
    case 'brace': u.braced = true; emit(ctx, EV.BRACE, { unitId: u.id }); break;
    case 'vent': {
      const forced = u.overheated;
      u.heat = 0; u.overheated = false; u.sustained = false;
      const repair = notionActive(state, 'ventRepair');
      emit(ctx, EV.SFIATO, { unitId: u.id, forced, notes: [...RULES.heat.ventNotes], repaired: !!repair });
      emit(ctx, EV.HEAT_CHANGE, { unitId: u.id, heat: 0 });
      if (repair) heal(state, u, u.maxHp * repair.notionValue, ctx);
      break;
    }
    case 'adesso': {
      // Tutto ciò che era rimandato accade ora: i compagni agiscono subito, nello stesso ordine.
      const allies = aliveHeroes(state).filter((h) => h.id !== u.id).sort((a, b) => (b.at - a.at) || (b.seq - a.seq));
      for (const h of allies) { bringToFront(state, h); emit(ctx, EV.TIMELINE_HASTE, { targetId: h.id }); }
      state.rimando = 0;
      break;
    }
    default: break;
  }
}

function resolveAbility(state, u, ab, action, mult, punished, ctx) {
  const target = action.target ? unitById(state, action.target) : null;
  if (ab.cadenza) { u.gauge = 0; emit(ctx, EV.CADENZA, { unitId: u.id, abilityId: ab.id, name: ab.name }); }
  emit(ctx, action.type === 'item' ? EV.ITEM_USED : EV.ACTION, action.type === 'item'
    ? { unitId: u.id, itemId: ab.id, targetId: action.target }
    : { unitId: u.id, abilityId: ab.id, name: ab.name, targets: action.target ? [action.target] : [] });
  if (ab.element) {
    let power = ab.power;
    if (ab.effect === 'adesso') power += ab.rimandoPower * Math.min(ab.rimandoCap, state.rimando);
    const heatMult = ab.overclock ? 1 + (ab.heatAs ?? u.heat) * RULES.heat.multPerPoint : 1;
    const spec = {
      element: ab.element, power, mult: mult * heatMult,
      forcedBreak: punished ? 0 : ab.forcedBreak, breakPower: ab.breakPower, noBreak: punished, applyCracked: ab.applyCracked,
    };
    const targets = ab.target === 'allEnemies' ? aliveEnemies(state) : [target];
    for (const t of targets) dealDamage(state, u, t, spec, ctx);
    if (ab.setHeat != null) setHeat(u, ab.setHeat, ctx);
    else if (ab.heat) setHeat(u, u.heat + ab.heat, ctx);
  }
  if (ab.effect) applyEffect(state, u, ab, target, mult, ctx);
  if (ab.selfBrace) { u.braced = true; emit(ctx, EV.BRACE, { unitId: u.id }); }
  if (ab.support) supportEffects(state, u, target, ctx);
}

function resolveControcanto(state, u, action, mult, punished, ctx) {
  const C = RULES.controcanto;
  const target = unitById(state, action.target);
  emit(ctx, EV.CONTROCANTO, { unitId: u.id, targetId: target.id });
  state.controcantoUses += 1;
  for (const h of HERO_IDS) unitById(state, h).gauge -= C.gaugeCost;
  const kaelen = unitById(state, 'kaelen');
  if (kaelen.posture !== 'frattura') { kaelen.posture = 'frattura'; emit(ctx, EV.POSTURE_CHANGE, { unitId: 'kaelen', posture: 'frattura' }); }
  C.hits.forEach((hit, i) => {
    const src = unitById(state, hit.hero);
    const heatMult = hit.heatAs != null ? 1 + hit.heatAs * RULES.heat.multPerPoint : 1;
    dealDamage(state, src, target, {
      element: hit.element, power: hit.power, mult: mult * heatMult,
      forcedBreak: i === 0 && !punished ? C.forcedBreak : 0, noBreak: i > 0 || punished,
    }, ctx);
  });
  // I tre si ricordano l'un l'altro: lo stadio di Eclissi in corso si dissolve; il calore è retto.
  if (state.eclipse.stage > 0 || aliveHeroes(state).some((h) => h.erased)) dissolveEclipse(state, ctx);
  const nove = unitById(state, 'nove');
  if (nove.overheated && !nove.sustained) { nove.sustained = true; emit(ctx, EV.HEAT_SUSTAINED, { unitId: 'nove', by: u.id }); }
}

/** Risolve un'azione di un eroe sullo stato (già clonato). Non valida la legalità. */
export function resolveHeroAction(state, action, ctx) {
  const u = currentUnit(state);
  if (action.type === 'stance') {
    u.posture = u.posture === 'egida' ? 'frattura' : 'egida';
    state.turnFlags.stance = true;
    emit(ctx, EV.POSTURE_CHANGE, { unitId: u.id, posture: u.posture });
    return;
  }
  if (action.type === 'embed') return embed(state, u, action.fragment, ctx);
  if (action.type === 'pass') {
    emit(ctx, EV.TURN_SKIPPED, { unitId: u.id, reason: 'erased' });
    return endTurn(state, u, 'standard', ctx);
  }
  // --- Registro di Malakor: chi ripete la propria ultima mossa è dimezzato e confutato ---
  const key = registroKey(action);
  const active = registroActive(state);
  const punished = active && state.registro[u.id] === key;
  state.registro[u.id] = key;
  state.lastHeroActor = u.id;
  const mult = punished ? RULES.registro.effectMult : 1;
  const archivist = punished ? state.units.find((e) => e.side === 'enemy' && e.alive && phaseDef(e).registro) : null;
  if (archivist && archivist.notes < RULES.registro.maxNotes) {
    // Ogni ripetizione è una Nota a margine: l'Archivista colpisce più forte, in modo permanente.
    archivist.notes += 1;
    archivist.rage = 1 + archivist.notes * RULES.registro.notePower;
  }
  if (active) emit(ctx, punished ? EV.REGISTRO_PUNISH : EV.REGISTRO_NOTE, punished ? { heroId: u.id, key, notes: archivist.notes } : { heroId: u.id, key });

  let rank;
  if (action.type === 'controcanto') {
    resolveControcanto(state, u, action, mult, punished, ctx);
    rank = RULES.controcanto.rank;
  } else {
    const ab = action.type === 'item' ? ITEMS[action.id] : ABILITIES[action.id];
    if (action.type === 'item') state.party.items[action.id] -= 1;
    resolveAbility(state, u, ab, action, mult, punished, ctx);
    rank = ab.rank;
  }
  if (archivist && archivist.alive && phaseDef(archivist).registro && u.alive && !state.over) {
    const r = ABILITIES[RULES.registro.reaction];
    emit(ctx, EV.ENEMY_ACTION, { unitId: archivist.id, abilityId: r.id, name: r.name, targets: [u.id], provoked: false });
    dealDamage(state, archivist, u, { element: r.element, power: r.power, reaction: true }, ctx);
  }
  if (!ctx.preview) checkOutcome(state, ctx);
  endTurn(state, u, rank, ctx);
}

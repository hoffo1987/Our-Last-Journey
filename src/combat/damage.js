// Danni, cure, Risonanza. È l'unico modulo che consuma il PRNG di battaglia.
// In modalità anteprima (ctx.preview) applica solo gli effetti deterministici sull'ordine
// (Risonanza, Infranto) e non tocca né la vita né il PRNG.

import { RULES } from '../data/combat/rules.js';
import { EV, emit } from './events.js';
import { nextFloat } from './rng.js';
import { notionActive, unitById } from './state.js';
import { tick } from './ordito.js';
import { checkOutcome, changePhase } from './flow.js';
import { ENEMIES } from '../data/combat/enemies.js';

export function addGauge(unit, amount, ctx) {
  if (unit.side !== 'hero' || !unit.alive || amount <= 0) return;
  const g = Math.min(RULES.cadenza.max, unit.gauge + amount * unit.cadGain);
  if (g !== unit.gauge) { unit.gauge = g; emit(ctx, EV.CADENZA_GAIN, { unitId: unit.id, gauge: g }); }
}

export function relationOf(target, element) {
  if (target.side !== 'enemy') return 'neutral';
  if (target.absorb.includes(element)) return 'absorb';
  if (target.weak.includes(element)) return 'weak';
  if (target.resist.includes(element)) return 'resist';
  return 'neutral';
}

/** Riduce la Risonanza; a zero il nemico è Infranto: colpo annunciato annullato, turno perso. */
function reduceResonance(state, target, amount, ctx) {
  if (amount <= 0 || target.infranto || target.shield <= 0) return;
  target.shield = Math.max(0, target.shield - amount);
  emit(ctx, EV.RESONANCE_REDUCED, { targetId: target.id, amount, shield: target.shield });
  if (target.shield === 0) {
    const cancelled = target.charging;
    target.infranto = true;
    target.charging = null;
    target.at += RULES.rank.standard * tick(target.speed); // spinto indietro di un turno intero
    emit(ctx, EV.INFRANTO, { targetId: target.id, cancelled });
    // Un nemico fermo non si ferma due volte: Infranto, porta il lucchetto finché non agisce.
    if (!target.lucchetto) { target.lucchetto = true; emit(ctx, EV.INDUGIO_LUCCHETTO, { targetId: target.id, on: true, cause: 'infranto' }); }
  }
}

export function heal(state, target, amount, ctx) {
  if (ctx.preview || !target.alive) return;
  const before = target.hp;
  target.hp = Math.min(target.maxHp, target.hp + Math.round(amount));
  emit(ctx, EV.HEAL, { targetId: target.id, amount: target.hp - before });
}

function knockOut(state, target, ctx) {
  target.alive = false;
  target.hp = 0;
  target.charging = null; target.erased = false;
  target.overheated = false; target.sustained = false; target.covered = false;
  if (target.side === 'enemy') { target.attesa = 0; target.lucchetto = false; }
  emit(ctx, EV.KO, { unitId: target.id, side: target.side });
  checkOutcome(state, ctx);
}

/**
 * Quanto un colpo intacca la Risonanza (NARRATIVA §5.8; i numeri stanno nei dati):
 *  - `risonanza` dell'azione, se c'è (Spaccata, Passo Avanti, Controcanto): vale in ogni postura;
 *  - altrimenti l'1 dell'Affondo, per i soli colpi di chi è in Affondo (Kaelen): in Egida niente;
 *  - in più `intaccaSuDebolezza`, se il bersaglio è debole all'elemento (solo le abilità di NOVE).
 * La debolezza da sola non intacca: fa più danno a tutti, ma la Risonanza la apre solo NOVE.
 */
export function intacco(source, spec, rel) {
  if (spec.nonIntacca || rel === 'absorb') return 0;
  const affondo = source.side === 'hero' && source.posture === 'affondo';
  const base = spec.risonanza ?? (affondo ? RULES.affondo.extraRisonanza : 0);
  return base + (rel === 'weak' ? (spec.intaccaSuDebolezza ?? 0) : 0);
}

/**
 * Un colpo. spec: { element, power, mult?, risonanza?, intaccaSuDebolezza?, nonIntacca?, reaction? }
 * Ordine fisso: Risonanza (deterministica) → danno (caso) → Cadenza → KO → contrattacco.
 */
export function dealDamage(state, source, target, spec, ctx) {
  if (!target.alive || !source) return 0;
  const rel = relationOf(target, spec.element);
  const eraInfranto = !!target.infranto;
  const hadGuard = target.side === 'enemy' && target.shield > 0;
  const affondo = source.side === 'hero' && source.posture === 'affondo';
  if (target.side === 'enemy') {
    target.revealed[spec.element] = rel;
    const amount = intacco(source, spec, rel);
    if (amount > 0) {
      const hadShield = target.shield > 0 && !target.infranto;
      reduceResonance(state, target, amount, ctx);
      if (hadShield && target.infranto) addGauge(source, RULES.cadenza.onInfranto, ctx);
    }
  }
  if (ctx.preview) return 0;

  let dmg = source.atk * spec.power * (spec.mult ?? 1) * (100 / (100 + target.def));
  if (affondo) dmg *= RULES.affondo.dealtMult;
  if (rel === 'weak') dmg *= RULES.weakMult;
  if (rel === 'resist') dmg *= RULES.resistMult;
  if (eraInfranto) dmg *= RULES.infrantoDamageMult;
  else if (target.side === 'enemy' && hadGuard) dmg *= target.guard; // il guscio attutisce finché la Risonanza regge
  if (source.side === 'enemy') dmg *= source.rage;
  if (target.side === 'hero') {
    if (target.posture === 'egida') dmg *= RULES.egida.takenMult;
    if (target.posture === 'affondo') dmg *= RULES.affondo.takenMult;
    if (target.covered) dmg *= RULES.coverMult;
    if (target.overheated) dmg *= RULES.heat.overheatedTakenMult;
  }
  // --- il caso: varianza ±5 % e critici. Sempre due estrazioni per colpo. ---
  dmg *= 1 - RULES.variance + 2 * RULES.variance * nextFloat(state.rng);
  const crit = nextFloat(state.rng) < source.crit;
  if (crit) dmg *= RULES.critMult;
  dmg = Math.max(1, Math.round(dmg));

  if (rel === 'absorb') {
    const amount = Math.round(dmg * RULES.absorbHealRatio);
    const before = target.hp;
    target.hp = Math.min(target.maxHp, target.hp + amount);
    emit(ctx, EV.ABSORB, { targetId: target.id, amount: target.hp - before, element: spec.element });
    return 0;
  }

  let floor = 0;
  if (target.side === 'hero') floor = state.heroHpFloor;
  else if (target.hpFloor) floor = 1;
  const applied = Math.max(0, Math.min(dmg, target.hp - floor));
  target.hp -= applied;
  emit(ctx, EV.DAMAGE, { sourceId: source.id, targetId: target.id, amount: applied, element: spec.element, crit, relation: rel, reaction: !!spec.reaction });

  if (!spec.reaction) {
    addGauge(source, RULES.cadenza.onAttack + (rel === 'weak' ? RULES.cadenza.onWeakHit : 0), ctx);
    if (target.side === 'hero') addGauge(target, RULES.cadenza.onHitTaken, ctx);
  }

  if (target.hp <= 0) {
    const def = target.side === 'enemy' ? ENEMIES[target.defId] : null;
    if (def?.phases && target.phase + 1 < def.phases.length) changePhase(state, target, ctx);
    else knockOut(state, target, ctx);
  } else if (!spec.reaction) {
    counterAttack(state, target, source, ctx);
  }
  return applied;
}

/** Contrattacco deterministico di Kaelen in Egida: reazione, non consuma turni, non incrina. */
export function counterAttack(state, hero, attacker, ctx) {
  if (hero.id !== 'kaelen' || hero.posture !== 'egida' || !hero.alive || hero.erased) return;
  if (attacker.side !== 'enemy' || !attacker.alive || state.over) return;
  const strong = notionActive(state, 'contrattaccoForte');
  emit(ctx, EV.COUNTER, { unitId: hero.id, targetId: attacker.id });
  dealDamage(state, hero, attacker, {
    element: 'physical', power: RULES.egida.counterPower * (strong ? strong.notionValue : 1), nonIntacca: true, reaction: true,
  }, ctx);
}

/** Colpo scritto del tutorial: lascia il bersaglio a una quota fissa di vita, senza poterlo uccidere. */
export function scriptedLeaveAt(state, source, target, fraction, ctx) {
  const goal = Math.max(1, Math.round(target.maxHp * fraction));
  const amount = Math.max(0, target.hp - goal);
  target.hp -= amount;
  emit(ctx, EV.DAMAGE, { sourceId: source.id, targetId: target.id, amount, element: 'physical', crit: false, relation: 'neutral', scripted: true });
  addGauge(target, RULES.cadenza.onHitTaken, ctx);
}

export { unitById };

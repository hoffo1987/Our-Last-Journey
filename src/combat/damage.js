// Danni, cure, Risonanza. È l'unico modulo che consuma il PRNG di battaglia.
// In modalità anteprima (ctx.preview) applica solo gli effetti deterministici sull'ordine
// (Risonanza, Infranto) e non tocca né la vita né il PRNG.

import { RULES } from '../data/combat/rules.js';
import { EV, emit } from './events.js';
import { nextFloat } from './rng.js';
import { notionActive, unitById } from './state.js';
import { tick } from './timeline.js';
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
  if (amount <= 0 || target.broken || target.shield <= 0) return;
  target.shield = Math.max(0, target.shield - amount);
  emit(ctx, EV.RESONANCE_REDUCED, { targetId: target.id, amount, shield: target.shield });
  if (target.shield === 0) {
    const cancelled = target.charging;
    target.broken = true;
    target.charging = null;
    target.at += RULES.rank.standard * tick(target.speed); // spinto indietro di un turno intero
    emit(ctx, EV.BROKEN, { targetId: target.id, cancelled });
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
  target.charging = null; target.barrier = null; target.erased = false;
  target.overheated = false; target.sustained = false; target.covered = false; target.braced = false;
  emit(ctx, EV.KO, { unitId: target.id, side: target.side });
  checkOutcome(state, ctx);
}

/**
 * Un colpo. spec: { element, power, mult?, forcedBreak?, breakPower?, noBreak?, applyCracked?, reaction? }
 * Ordine fisso: Risonanza (deterministica) → danno (caso) → Cadenza → KO → contrattacco.
 */
export function dealDamage(state, source, target, spec, ctx) {
  if (!target.alive || !source) return 0;
  const rel = relationOf(target, spec.element);
  const wasBroken = !!target.broken;
  const hadGuard = target.side === 'enemy' && target.shield > 0;
  const frattura = source.side === 'hero' && source.posture === 'frattura';
  if (target.side === 'enemy') {
    target.revealed[spec.element] = rel;
    if (!spec.noBreak && rel !== 'absorb') {
      const amount = (rel === 'weak' ? (spec.breakPower ?? 1) : 0) + (spec.forcedBreak ?? 0) + (frattura ? RULES.frattura.extraBreak : 0);
      const hadShield = target.shield > 0 && !target.broken;
      reduceResonance(state, target, amount, ctx);
      if (hadShield && target.broken) addGauge(source, RULES.cadenza.onBreak, ctx);
    }
    if ((frattura || spec.applyCracked) && rel !== 'absorb' && !spec.reaction) {
      target.cracked = RULES.crackedTurns;
      emit(ctx, EV.CRACKED, { targetId: target.id, turns: target.cracked });
    }
  }
  if (ctx.preview) return 0;

  let dmg = source.atk * spec.power * (spec.mult ?? 1) * (100 / (100 + target.def));
  if (frattura) dmg *= RULES.frattura.dealtMult;
  if (rel === 'weak') dmg *= RULES.weakMult;
  if (rel === 'resist') dmg *= RULES.resistMult;
  if (wasBroken) dmg *= RULES.brokenDamageMult;
  else if (target.side === 'enemy' && hadGuard) dmg *= target.guard; // il guscio attutisce finché la Risonanza regge
  if (target.cracked > 0 && spec.element !== 'physical') dmg *= RULES.crackedMult;
  if (source.side === 'enemy') dmg *= source.rage;
  if (target.side === 'hero') {
    if (target.posture === 'egida') dmg *= RULES.egida.takenMult;
    if (target.posture === 'frattura') dmg *= RULES.frattura.takenMult;
    if (target.braced) dmg *= RULES.braceMult;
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

  let absorbed = 0;
  if (target.barrier) {
    absorbed = Math.min(target.barrier.amount, dmg);
    target.barrier.amount -= absorbed;
    if (target.barrier.amount <= 0) target.barrier = null;
  }
  let floor = 0;
  if (target.side === 'hero') floor = state.heroHpFloor;
  else if (target.hpFloor) floor = 1;
  const applied = Math.max(0, Math.min(dmg - absorbed, target.hp - floor));
  target.hp -= applied;
  emit(ctx, EV.DAMAGE, { sourceId: source.id, targetId: target.id, amount: applied, element: spec.element, crit, relation: rel, absorbedByBarrier: absorbed, reaction: !!spec.reaction });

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
  const strong = notionActive(state, 'strongCounter');
  emit(ctx, EV.COUNTER, { unitId: hero.id, targetId: attacker.id });
  dealDamage(state, hero, attacker, {
    element: 'physical', power: RULES.egida.counterPower * (strong ? strong.notionValue : 1), noBreak: true, reaction: true,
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

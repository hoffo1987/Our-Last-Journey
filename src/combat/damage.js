// Danni, cure, Risonanza. È l'unico modulo che consuma il PRNG di battaglia.
// In modalità anteprima (ctx.preview) applica solo gli effetti deterministici sull'ordine
// (Risonanza, Infranto) e non tocca né la vita né il PRNG.

import { RULES } from '../data/combat/rules.js';
import { EV, emit } from './events.js';
import { nextFloat } from './rng.js';
import { notionActive, unitById, currentWave } from './state.js';
import { ABILITIES } from '../data/combat/abilities.js';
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
function reduceResonance(state, target, amount, ctx, source) {
  if (amount <= 0 || target.infranto || target.shield <= 0) return;
  target.shield = Math.max(0, target.shield - amount);
  emit(ctx, EV.RESONANCE_REDUCED, { targetId: target.id, amount, shield: target.shield });
  if (target.shield === 0) {
    const cancelled = target.charging;
    target.infranto = true;
    target.charging = null;
    target.at += RULES.rank.standard * tick(target.speed); // spinto indietro di un turno intero
    target.dopo = []; // l'istante è cambiato: le attese alla pari dell'Indugio non valgono più
    emit(ctx, EV.INFRANTO, { targetId: target.id, cancelled });
    // Un nemico fermo non si ferma due volte: Infranto, porta il lucchetto finché non agisce.
    if (!target.lucchetto) { target.lucchetto = true; emit(ctx, EV.INDUGIO_LUCCHETTO, { targetId: target.id, on: true, cause: 'infranto' }); }
    cadutaDelFrammento(state, target, source, ctx);
  }
}

/**
 * F1 dentro E1 (voce 1b-04; NARRATIVA §8.2, I.07). Al PRIMO Infranto del nemico indicato dal tempo in
 * corso (`caduta` in encounters.js) cade il Frammento: lo scontro aspetta la decisione dell'eroe che ha
 * causato l'Infranto, e nello stesso momento il prossimo colpo del nemico diventa quello di `poi`
 * (il Rintocco finale, su tutti), annunciato: sta sulla sua prossima casella dell'Ordito da subito.
 * L'Infranto gli ha appena fatto saltare un turno: il colpo arriva al primo turno in cui agisce.
 */
function cadutaDelFrammento(state, target, source, ctx) {
  const cad = currentWave(state)?.caduta;
  if (!cad || state.caduta || target.defId !== cad.da || !source || source.side !== 'hero') return;
  state.caduta = { fragment: cad.fragment, heroId: source.id, fatta: true };
  state.decisione = { fragment: cad.fragment, heroId: source.id, rank: null };
  emit(ctx, EV.FRAGMENT_FOUND, { fragment: cad.fragment, heroId: source.id, unitId: target.id });
  if (cad.poi) {
    target.charging = cad.poi;
    emit(ctx, EV.TELEGRAPH, { unitId: target.id, abilityId: cad.poi, name: ABILITIES[cad.poi].name });
  }
}

/**
 * Sotto quale vita un colpo non può portare il bersaglio: solo gli eroi ne hanno una, nei tempi del
 * tutorial che lo dichiarano. I nemici non hanno pavimenti: il Campanaro non cade prima del suo primo
 * Infranto perché finché la sua Risonanza regge i colpi rimbalzano (`guard: 0` nei dati), e lo scontro
 * non finisce con una scelta in sospeso perché la vittoria aspetta la decisione (flow.js, checkOutcome).
 */
function pavimento(state, target) {
  return target.side === 'hero' ? state.heroHpFloor : 0;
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
  if (target.side === 'enemy') { target.dopo = []; target.lucchetto = false; }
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
      reduceResonance(state, target, amount, ctx, source);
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
  // Un colpo andato a segno toglie almeno 1; un colpo che rimbalza (guscio a zero: `guard: 0`) non toglie niente.
  dmg = dmg > 0 ? Math.max(1, Math.round(dmg)) : 0;

  if (rel === 'absorb') {
    const amount = Math.round(dmg * RULES.absorbHealRatio);
    const before = target.hp;
    target.hp = Math.min(target.maxHp, target.hp + amount);
    emit(ctx, EV.ABSORB, { targetId: target.id, amount: target.hp - before, element: spec.element });
    return 0;
  }

  const floor = pavimento(state, target);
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

export { unitById };

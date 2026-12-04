// IA nemica: interamente deterministica (nessuna estrazione). Ogni nemico segue un ciclo
// pubblico; i colpi pesanti sono annunciati un turno prima e visibili nella Timeline.
// Malakor aggiunge il Registro (Fase 1, in actions.js) e l'Eclissi (Fase 2, in flow.js).

import { ABILITIES } from '../data/combat/abilities.js';
import { EV, emit } from './events.js';
import { currentUnit, aliveHeroes, phaseDef, unitById } from './state.js';
import { dealDamage, scriptedLeaveAt, counterAttack } from './damage.js';
import { endTurn } from './flow.js';

/** Cosa farà il nemico in questo turno (funzione pura dello stato). */
export function chooseEnemyAction(state, unit) {
  if (unit.charging) return { abilityId: unit.charging, release: true };
  const pattern = phaseDef(unit).pattern;
  const step = pattern[unit.step % pattern.length];
  return step.charge ? { abilityId: step.charge, charge: true } : { abilityId: step.use };
}

/** Bersaglio singolo: Kaelen in Egida provoca; altrimenti chi ha meno vita in proporzione. */
export function pickTarget(state) {
  const heroes = aliveHeroes(state);
  const k = unitById(state, 'kaelen');
  if (k.present && k.alive && k.posture === 'egida' && !k.erased) return { target: k, provoked: true };
  let best = heroes[0];
  for (const h of heroes) if (h.hp * best.maxHp < best.hp * h.maxHp) best = h;
  return { target: best, provoked: false };
}

export function resolveEnemyTurn(state, ctx) {
  const u = currentUnit(state);
  const choice = chooseEnemyAction(state, u);
  const ab = ABILITIES[choice.abilityId];
  if (choice.charge) {
    u.step += 1;
    u.charging = ab.id;
    emit(ctx, EV.TELEGRAPH, { unitId: u.id, abilityId: ab.id, name: ab.name });
  } else {
    if (choice.release) u.charging = null; else u.step += 1;
    let targets, provoked = false;
    if (ab.target === 'all') targets = aliveHeroes(state);
    else { const p = pickTarget(state); targets = [p.target]; provoked = p.provoked; }
    emit(ctx, EV.ENEMY_ACTION, { unitId: u.id, abilityId: ab.id, name: ab.name, targets: targets.map((t) => t.id), provoked });
    for (const t of targets) {
      if (state.over || !u.alive) break;
      if (ab.scripted === 'leaveAtFraction') {
        scriptedLeaveAt(state, u, t, ab.fraction, ctx);
        if (ab.exhaust) { u.hpFloor = false; u.hp = 1; }
        counterAttack(state, t, u, ctx);
      } else {
        dealDamage(state, u, t, { element: ab.element, power: ab.power }, ctx);
      }
    }
    if (ab.rageGain && u.alive) {
      // Ogni colpo pesante andato a segno rende i successivi più forti (va annullato con l'Infranto).
      u.rage = Math.min(ab.rageCap, Math.round((u.rage + ab.rageGain) * 100) / 100);
      emit(ctx, EV.ESCALATION, { unitId: u.id, rage: u.rage });
    }
  }
  endTurn(state, u, 'standard', ctx);
}

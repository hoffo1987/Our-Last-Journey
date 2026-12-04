// Eventi tipizzati e serializzabili. Audio e VFX del Gate 2 si agganciano a questi nomi.

export const EV = Object.freeze({
  WAVE_START: 'wave_start', // { wave, heroes[], enemies[] }
  ENTRANCE: 'entrance', // { heroId } — NOVE cade dal campanile
  TURN_START: 'turn_start', // { unitId, side, forcedVent, erased }
  TURN_SKIPPED: 'turn_skipped', // { unitId, reason: 'erased' }
  ACTION: 'action', // { unitId, abilityId, name, targets[] }
  ENEMY_ACTION: 'enemy_action', // { unitId, abilityId, name, targets[], provoked }
  TELEGRAPH: 'telegraph', // { unitId, abilityId, name } — colpo pesante annunciato
  DAMAGE: 'damage', // { sourceId, targetId, amount, element, crit, relation, absorbedByBarrier, reaction, scripted }
  ABSORB: 'absorb', // { targetId, amount, element } — elemento assorbito: cura
  HEAL: 'heal', // { targetId, amount }
  REVIVE: 'revive', // { targetId, hp }
  KO: 'ko', // { unitId, side }
  COUNTER: 'counter', // { unitId, targetId } — contrattacco in Egida (non consuma turni)
  RESONANCE_REDUCED: 'resonance_reduced', // { targetId, amount, shield }
  BROKEN: 'broken', // { targetId, cancelled } — Infranto
  RESONANCE_RESTORED: 'resonance_restored', // { targetId, shield }
  CRACKED: 'cracked', // { targetId, turns } — Incrinato
  POSTURE_CHANGE: 'posture_change', // { unitId, posture }
  BARRIER: 'barrier', // { targetId, amount, turns }
  COVER: 'cover', // { unitId, targetId }
  BRACE: 'brace', // { unitId }
  HEAT_CHANGE: 'heat_change', // { unitId, heat }
  OVERHEAT: 'overheat', // { unitId, heat }
  HEAT_SUSTAINED: 'heat_sustained', // { unitId, by }
  HEAT_HELD: 'heat_held', // { unitId, heat } — il calore retto dai compagni: niente Sfiato
  SFIATO: 'sfiato', // { unitId, forced, notes[3], repaired }
  TIMELINE_DELAY: 'timeline_delay', // { targetId, amount }
  TIMELINE_HASTE: 'timeline_haste', // { targetId }
  CADENZA_GAIN: 'cadenza_gain', // { unitId, gauge }
  CADENZA: 'cadenza', // { unitId, abilityId, name }
  CONTROCANTO: 'controcanto', // { unitId, targetId }
  ITEM_USED: 'item_used', // { unitId, itemId, targetId }
  REGISTRO_NOTE: 'registro_note', // { heroId, key } — Malakor scheda la mossa
  REGISTRO_PUNISH: 'registro_punish', // { heroId, key, notes } — mossa ripetuta: dimezzata, confutata, +1 Nota
  ESCALATION: 'escalation', // { unitId, rage } — il nemico si accanisce (moltiplicatore di danno)
  REGISTRO_BURN: 'registro_burn', // { fragment, notes } — il Frammento bruciato in battaglia entra nel Registro
  ECLIPSE_FED: 'eclipse_fed', // { fragment, counter, rage } — la Vampata nutre l'Eclissi
  PHASE_CHANGE: 'phase_change', // { unitId, phase, name }
  ECLIPSE_STAGE: 'eclipse_stage', // { stage }
  ECLIPSE_DISSOLVED: 'eclipse_dissolved', // { from }
  HERO_ERASED: 'hero_erased', // { heroId }
  HERO_CALLED: 'hero_called', // { heroId, by }
  FRAGMENT_EMBEDDED: 'fragment_embedded', // { fragment, heroId, inBattle }
  VAMPATA: 'vampata', // { heroId, clarityTurns }
  BATTLE_END: 'battle_end', // { result: 'victory' | 'defeat', reason }
});

export function emit(ctx, type, data) {
  if (ctx.events) ctx.events.push({ type, ...data });
}

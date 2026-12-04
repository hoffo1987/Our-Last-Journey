// Eventi tipizzati e serializzabili. Audio e VFX del Gate 2 si agganciano a questi nomi.

export const EV = Object.freeze({
  WAVE_START: 'wave_start', // { wave, heroes[], enemies[] }
  ENTRANCE: 'entrance', // { heroId } — NOVE cade dal campanile
  TURN_START: 'turn_start', // { unitId, side, forcedVent, erased }
  TURN_SKIPPED: 'turn_skipped', // { unitId, reason: 'erased' }
  ACTION: 'action', // { unitId, abilityId, name, targets[] }
  ENEMY_ACTION: 'enemy_action', // { unitId, abilityId, name, targets[], provoked }
  TELEGRAPH: 'telegraph', // { unitId, abilityId, name } — colpo pesante annunciato
  DAMAGE: 'damage', // { sourceId, targetId, amount, element, crit, relation, reaction, scripted }
  ABSORB: 'absorb', // { targetId, amount, element } — elemento assorbito: cura
  HEAL: 'heal', // { targetId, amount }
  KO: 'ko', // { unitId, side }
  COUNTER: 'counter', // { unitId, targetId } — contrattacco in Egida (non consuma turni)
  RESONANCE_REDUCED: 'resonance_reduced', // { targetId, amount, shield }
  INFRANTO: 'infranto', // { targetId, cancelled } — Infranto
  RESONANCE_RESTORED: 'resonance_restored', // { targetId, shield }
  POSTURE_CHANGE: 'posture_change', // { unitId, posture }
  COVER: 'cover', // { unitId, targetId }
  HEAT_CHANGE: 'heat_change', // { unitId, heat }
  OVERHEAT: 'overheat', // { unitId, heat }
  HEAT_SUSTAINED: 'heat_sustained', // { unitId, by }
  HEAT_HELD: 'heat_held', // { unitId, heat } — il calore retto dai compagni: niente Sfiato
  SFIATO: 'sfiato', // { unitId, forced, notes[3], repaired }
  INDUGIO: 'indugio', // { targetId, slots } — il nemico scivola indietro di `slots` caselle
  INDUGIO_LUCCHETTO: 'indugio_lucchetto', // { targetId, on, cause: 'indugio' | 'infranto' | null } — non si ferma due volte
  SPRONE: 'sprone', // { targetId }
  CADENZA_GAIN: 'cadenza_gain', // { unitId, gauge }
  CADENZA: 'cadenza', // { unitId, abilityId, name }
  CONTROCANTO: 'controcanto', // { unitId, targetId }
  ITEM_USED: 'item_used', // { unitId, itemId, targetId }
  REGISTRO_NOTE: 'registro_note', // { heroId, key } — Malakor scheda la mossa
  REGISTRO_PUNISH: 'registro_punish', // { heroId, key, notes } — mossa ripetuta: dimezzata, confutata, +1 Nota
  ESCALATION: 'escalation', // { unitId, rage } — il nemico si accanisce (moltiplicatore di danno)
  PHASE_CHANGE: 'phase_change', // { unitId, phase, name }
  ECLIPSE_STAGE: 'eclipse_stage', // { stage }
  ECLIPSE_DISSOLVED: 'eclipse_dissolved', // { from }
  HERO_ERASED: 'hero_erased', // { heroId }
  HERO_CALLED: 'hero_called', // { heroId, by }
  FRAGMENT_FOUND: 'fragment_found', // { fragment, heroId, unitId } — cade un Frammento dentro lo scontro (F1, dal Campanaro): lo scontro aspetta la decisione di heroId
  FRAGMENT_DECISION: 'fragment_decision', // { fragment, heroId, scelta: 'incastona' | 'custodisci' }
  FRAGMENT_EMBEDDED: 'fragment_embedded', // { fragment, heroId, inBattle }
  VAMPATA: 'vampata', // { heroId, fragment, cura, clarityTurns } — cura: i punti di vita resi
  // Riprova dopo una sconfitta (voce 1b-18, D-26). Le durate sono nelle unità del motore (turni e istanti
  // dell'Ordito): i secondi veri li misura il gioco, che toglie il tentativo perso dai «minuti di NOVE».
  RETRY_POINT: 'retry_point', // { kind: 'scontro' | 'tempo', encounterId, wave, tempo, turnCount, now } — scritto un punto di ripresa
  ATTEMPT_LOST: 'attempt_lost', // { kind, encounterId, wave, tempo, turni, istanti } — sconfitta: quanto è durato il tentativo dal punto di ripresa
  BATTLE_END: 'battle_end', // { result: 'victory' | 'defeat', reason: 'enemies' | 'party' | 'stallo' | 'turn_limit' } — stallo: nessun eroe in piedi può più aprire la Risonanza di un nemico da cui i colpi rimbalzano
});

export function emit(ctx, type, data) {
  if (ctx.events) ctx.events.push({ type, ...data });
}

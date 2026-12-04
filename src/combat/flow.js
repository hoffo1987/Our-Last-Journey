// Flusso della battaglia: ondate, cambio fase, esito, inizio e fine turno, Eclissi.

import { ENCOUNTERS } from '../data/combat/encounters.js';
import { ENEMIES } from '../data/combat/enemies.js';
import { ABILITIES } from '../data/combat/abilities.js';
import { HEROES } from '../data/combat/heroes.js';
import { RULES } from '../data/combat/rules.js';
import { EV, emit } from './events.js';
import { makeEnemy, unitById, aliveHeroes, aliveEnemies, phaseDef, currentWave, leciteNelTempo } from './state.js';
import { tick, prendiTurno, schedule, bringToFront } from './ordito.js';
import { intacco, relationOf } from './damage.js';

/** Fa entrare l'ondata idx: eroi che si aggiungono, nemici nuovi, eventuale ingresso in scena. */
export function spawnWave(state, idx, ctx) {
  const wave = ENCOUNTERS[state.encounterId].waves[idx];
  state.wave = idx;
  state.heroHpFloor = wave.heroHpFloor ?? 0;
  const first = idx === 0;
  const joined = [];
  // Gli eroi che entrano a battaglia iniziata agiscono subito (in testa all’Ordito).
  for (const hid of [...wave.heroes].reverse()) {
    const h = unitById(state, hid);
    h.present = true;
    if (first) { h.at = RULES.initRank * tick(h.speed); h.seq = ++state.seq; } else bringToFront(state, h);
    joined.unshift(hid);
  }
  const spawned = [];
  wave.enemies.forEach((defId, i) => {
    const e = makeEnemy(state, defId);
    e.at = state.now + RULES.initRank * tick(e.speed);
    e.seq = ++state.seq;
    if (wave.startCharging?.[i]) e.charging = wave.startCharging[i];
    state.units.push(e);
    spawned.push(e);
  });
  emit(ctx, EV.WAVE_START, { wave: idx, heroes: joined, enemies: spawned.map((e) => e.id) });
  // Punto di ripresa (voce 1b-18): all'inizio dello scontro e di ogni tempo di E1. Lo scrive index.js
  // a turno chiuso, quando lo stato è di nuovo quello che il giocatore ha davanti.
  if (first || wave.tempo != null) ctx.ripresa = { kind: first ? 'scontro' : 'tempo' };
  for (const e of spawned) if (e.charging) emit(ctx, EV.TELEGRAPH, { unitId: e.id, abilityId: e.charging, name: ABILITIES[e.charging].name });
  if (wave.entrance) {
    // Ingresso scritto (deterministico): un colpo solo spazza via i primi `abbatte` nemici dell'ondata
    // e toglie agli altri una quota fissa di vita; poi il surriscaldamento. Chi resta, resta in piedi.
    const h = unitById(state, wave.entrance.hero);
    emit(ctx, EV.ENTRANCE, { heroId: h.id });
    spawned.forEach((e, i) => {
      const spazzato = i < (wave.entrance.abbatte ?? 0);
      const amount = spazzato ? e.hp : Math.min(e.hp - 1, Math.floor(e.maxHp * wave.entrance.damageRatio));
      e.hp -= amount;
      emit(ctx, EV.DAMAGE, { sourceId: h.id, targetId: e.id, amount, element: 'lightning', crit: false, relation: 'neutral', scripted: true });
      if (spazzato) { e.alive = false; e.charging = null; emit(ctx, EV.KO, { unitId: e.id, side: 'enemy' }); }
    });
    h.heat = wave.entrance.heat;
    h.overheated = h.heat > RULES.heat.overheatAbove;
    h.sustained = false;
    emit(ctx, EV.HEAT_CHANGE, { unitId: h.id, heat: h.heat });
    if (h.overheated) emit(ctx, EV.OVERHEAT, { unitId: h.id, heat: h.heat });
  }
}

function finish(state, result, reason, ctx) {
  state.over = result;
  state.overReason = reason;
  const p = state.ripresa?.corrente;
  if (result === 'defeat' && p) {
    emit(ctx, EV.ATTEMPT_LOST, { kind: p.kind, encounterId: p.encounterId, wave: p.wave, tempo: p.tempo, turni: state.turnCount - p.turnCount, istanti: state.now - p.now });
  }
  emit(ctx, EV.BATTLE_END, { result, reason });
}

/** Dopo un KO: sconfitta, ondata successiva o vittoria. */
export function checkOutcome(state, ctx) {
  if (state.over) return;
  const heroes = aliveHeroes(state);
  if (heroes.length === 0) return finish(state, 'defeat', 'party', ctx);
  // Un eroe rimasto solo non può essere «cancellato»: non ci sarebbe nessuno a chiamarlo.
  if (heroes.length === 1 && heroes[0].erased) {
    heroes[0].erased = false;
    emit(ctx, EV.HERO_CALLED, { heroId: heroes[0].id, by: null });
  }
  if (aliveEnemies(state).length === 0) {
    // Un Frammento è caduto e la scelta è aperta: lo scontro non finisce (né passa oltre) con una decisione
    // in sospeso. Chi decide richiama questa funzione (actions.js, resolveFragmentDecision).
    if (state.decisione) return;
    const waves = ENCOUNTERS[state.encounterId].waves;
    if (state.wave + 1 < waves.length) spawnWave(state, state.wave + 1, ctx);
    else finish(state, 'victory', 'enemies', ctx);
  }
}

/**
 * Può questo eroe, nel tempo in corso, intaccare la Risonanza di quel nemico? Dalle regole del kit
 * (NARRATIVA §5.8, damage.js `intacco`): con una delle abilità che il tempo gli concede, nella postura
 * in cui è o in quella in cui può passare.
 */
function puoIntaccare(state, hero, enemy) {
  const lecite = leciteNelTempo(state, hero.id);
  const posture = !hero.posture ? [null] : currentWave(state).noStance ? [hero.posture] : ['egida', 'affondo'];
  for (const id of [...HEROES[hero.id].abilities, HEROES[hero.id].cadenza]) {
    const ab = ABILITIES[id];
    if (!ab.element || (lecite && !lecite.includes(id))) continue;
    for (const p of posture) {
      if (ab.posture && ab.posture !== p) continue;
      if (intacco({ side: 'hero', posture: p }, ab, relationOf(enemy, ab.element)) > 0) return true;
    }
  }
  return false;
}

/**
 * Stallo: ogni nemico in vita ha la Risonanza intatta e un guscio da cui i colpi rimbalzano (`guard: 0`),
 * e nessun eroe in piedi può intaccarla (Lyra sola davanti al Campanaro). Lo scontro non si può più
 * vincere: è perso subito, invece di trascinarsi fino al limite dei turni.
 */
export function stallo(state) {
  const nemici = aliveEnemies(state);
  if (!nemici.length) return false;
  const eroi = aliveHeroes(state);
  // (Risonanza a zero = Infranto: lo si può ferire, non è stallo.)
  return nemici.every((e) => e.guard === 0 && e.shield > 0 && !eroi.some((h) => puoIntaccare(state, h, e)));
}

/** Malakor brucia la propria memoria. La sua posizione nell’Ordito NON cambia. */
export function changePhase(state, unit, ctx) {
  const def = ENEMIES[unit.defId];
  unit.phase += 1;
  const ph = def.phases[unit.phase];
  unit.hp = ph.maxHp; unit.maxHp = ph.maxHp; unit.atk = ph.atk; unit.def = ph.def;
  unit.shield = ph.shield; unit.maxShield = ph.shield;
  unit.weak = [...(ph.weak ?? [])]; unit.resist = [...(ph.resist ?? [])]; unit.absorb = [...(ph.absorb ?? [])];
  unit.infranto = false; unit.charging = null; unit.step = 0; unit.revealed = {};
  unit.rage = 1; unit.notes = 0; // senza memoria non resta nemmeno il rancore
  emit(ctx, EV.PHASE_CHANGE, { unitId: unit.id, phase: unit.phase, name: ph.name });
  if (ph.eclipse) {
    state.eclipse = { stage: 0, counter: 0, sinceErase: 0 };
    eclipseTick(state, ctx);
  }
}

/** Avanza l'Eclissi di un passo (a ogni turno di Malakor in Fase 2). */
export function eclipseTick(state, ctx) {
  const e = state.eclipse;
  const R = RULES.eclipse;
  e.counter += 1;
  let stage = 0;
  for (const t of R.stageAt) if (e.counter >= t) stage++;
  let entered = false;
  if (stage > e.stage) {
    e.stage = stage;
    if (stage >= 2) state.ottavaBuia = true; // dall'inizio dell'Ombra alla caduta di Malakor (voce 1b-06)
    entered = stage === 3;
    emit(ctx, EV.ECLIPSE_STAGE, { stage });
  }
  if (e.stage === 3) {
    const heroes = aliveHeroes(state);
    if (heroes.some((h) => h.erased)) { e.sinceErase = 0; return; }
    e.sinceErase += 1;
    if ((entered || e.sinceErase >= R.eraseEvery) && heroes.length >= 2) {
      // Bersaglio deterministico: l'ultimo eroe che ha agito, altrimenti il primo in piedi.
      const target = heroes.find((h) => h.id === state.lastHeroActor) ?? heroes[0];
      target.erased = true;
      e.sinceErase = 0;
      emit(ctx, EV.HERO_ERASED, { heroId: target.id });
    }
  }
}

export function dissolveEclipse(state, ctx) {
  const from = state.eclipse.stage;
  state.eclipse = { stage: 0, counter: -RULES.eclipse.dissolveRespite, sinceErase: 0 };
  for (const h of aliveHeroes(state)) if (h.erased) { h.erased = false; emit(ctx, EV.HERO_CALLED, { heroId: h.id, by: 'controcanto' }); }
  emit(ctx, EV.ECLIPSE_DISSOLVED, { from });
}

/** Inizio del turno di un'unità: scadono gli effetti «fino al mio prossimo turno». */
export function startTurn(state, unit, ctx) {
  state.turnFlags = { stance: false };
  if (unit.id === 'kaelen') for (const h of state.units) if (h.side === 'hero') h.covered = false;
  if (unit.side === 'enemy') {
    // Il nemico agisce: il lucchetto dell'Indugio cade (da qui lo si può ritardare di nuovo).
    if (unit.lucchetto) { unit.lucchetto = false; emit(ctx, EV.INDUGIO_LUCCHETTO, { targetId: unit.id, on: false, cause: null }); }
    if (unit.infranto) {
      unit.infranto = false;
      unit.shield = unit.maxShield;
      emit(ctx, EV.RESONANCE_RESTORED, { targetId: unit.id, shield: unit.shield });
    }
    if (phaseDef(unit).eclipse) eclipseTick(state, ctx);
  } else if (unit.overheated && unit.sustained) {
    // Un compagno ha retto il calore: niente Sfiato forzato.
    unit.overheated = false;
    unit.sustained = false;
    unit.heat = Math.min(unit.heat, RULES.heat.sustainedClamp);
    emit(ctx, EV.HEAT_HELD, { unitId: unit.id, heat: unit.heat });
  }
  emit(ctx, EV.TURN_START, { unitId: unit.id, side: unit.side, forcedVent: unit.side === 'hero' && unit.overheated, erased: !!unit.erased });
}

/** Fine del turno: durate che scalano, prossimo turno sull’Ordito, passaggio all'unità seguente. */
export function endTurn(state, unit, rank, ctx) {
  if (unit.alive) {
    if (unit.clarity > 0) unit.clarity -= 1;
    schedule(state, unit, rank);
  }
  state.turnCount += 1;
  if (!state.over && stallo(state)) finish(state, 'defeat', 'stallo', ctx);
  if (!state.over && state.turnCount >= RULES.maxTurns) finish(state, 'defeat', 'turn_limit', ctx);
  advance(state, ctx);
}

export function advance(state, ctx) {
  if (state.over) { state.current = null; return; }
  const next = prendiTurno(state); // chi era in attesa (Indugio) ha lasciato passare questa casella
  state.current = next.id;
  state.now = Math.max(state.now, next.at); // chi ha aspettato agisce all'istante di chi l'ha scavalcato
  next.at = state.now;
  startTurn(state, next, ctx);
}

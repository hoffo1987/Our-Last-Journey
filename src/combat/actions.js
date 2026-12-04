// Azioni degli eroi: mosse legali e loro risoluzione.
// Azione = { type: 'ability' | 'item' | 'controcanto' | 'stance' | 'embed' | 'decisione' | 'pass', id?, target?, fragment? }
// 'stance' ed 'embed' sono azioni gratuite (non chiudono il turno): la postura una volta a turno,
// l'incastono (la Vampata) una volta per eroe per scontro.
// 'decisione' (id: 'incastona' | 'custodisci') risponde a un Frammento caduto dentro lo scontro: finché
// è aperta è la sola azione lecita, e chiude il turno che l'azione dell'Infranto aveva lasciato sospeso.

import { HEROES, HERO_IDS } from '../data/combat/heroes.js';
import { ABILITIES, ITEMS } from '../data/combat/abilities.js';
import { FRAGMENT_IDS } from '../data/combat/fragments.js';
import { RULES } from '../data/combat/rules.js';
import { EV, emit } from './events.js';
import { unitById, currentUnit, aliveHeroes, aliveEnemies, currentWave, leciteNelTempo, notionActive, phaseDef } from './state.js';
import { bringToFront, ritarda } from './ordito.js';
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
  // Un Frammento è caduto (F1, voce 1b-04): lo scontro aspetta. Solo «Incastona» e «Custodisci».
  if (state.decisione) {
    return [{ type: 'decisione', id: 'incastona', fragment: state.decisione.fragment }, { type: 'decisione', id: 'custodisci', fragment: state.decisione.fragment }];
  }
  const out = [];
  const wave = currentWave(state);
  // Vampata: una per eroe per scontro (voce 1b-05). Anche l'eroe senza volto può incastonare.
  if (!u.vampataUsata) for (const f of FRAGMENT_IDS) if (state.party.fragments[f] === 'kept') out.push({ type: 'embed', fragment: f });
  // Totalità: l'eroe cancellato, per il resto, può solo lasciar passare il turno.
  if (u.erased) { out.push({ type: 'pass' }); return out; }
  // Surriscaldato e non sostenuto: l'unica azione di turno è lo Sfiato.
  if (u.overheated) { out.push({ type: 'ability', id: 'n_vent', target: null }); return out; }
  if (u.posture && !state.turnFlags.stance && !wave.noStance) out.push({ type: 'stance' });
  // Il tempo in corso (E1) elenca le azioni lecite; dopo la caduta del Frammento se ne aggiungono altre.
  const allowed = leciteNelTempo(state, u.id);
  const ids = [...HEROES[u.id].abilities];
  if (u.gauge >= RULES.cadenza.max) ids.push(HEROES[u.id].cadenza);
  for (const id of ids) {
    const ab = ABILITIES[id];
    if (allowed && !allowed.includes(id)) continue;
    if (ab.posture && ab.posture !== u.posture) continue;
    if (id === 'n_vent' && u.heat <= 0) continue;
    for (const t of targetsFor(state, u, ab.target)) {
      // Un nemico fermo non si ferma due volte: col lucchetto, l'Indugio su di lui non è un'azione lecita.
      if (ab.effect === 'delay' && unitById(state, t).lucchetto) continue;
      out.push({ type: 'ability', id, target: t });
    }
  }
  if (!wave.noItems) {
    for (const id of Object.keys(ITEMS)) {
      if ((state.party.items[id] ?? 0) <= 0) continue;
      for (const t of targetsFor(state, u, ITEMS[id].target)) out.push({ type: 'item', id, target: t });
    }
  }
  // Un tempo che elenca le azioni lecite (E1) concede il Controcanto solo se lo dichiara (`controcanto: true`).
  if (controcantoReady(state) && (!wave.allowed || wave.controcanto)) for (const t of targetsFor(state, u, 'enemy')) out.push({ type: 'controcanto', target: t });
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

/**
 * Effetti comuni a OGNI azione che ha per bersaglio un compagno (Dietro di me, Sprone, Cura, Chiama,
 * Tonico): lo chiama se è senza volto, gli regge il calore se è surriscaldato (NARRATIVA §5.8,
 * «Reggere il calore»). La regola sta sul bersaglio, non sul tipo d'azione.
 */
function effettiSulCompagno(state, actor, target, ctx) {
  if (!target || target.side !== 'hero' || target.id === actor.id || !target.alive) return;
  if (target.erased) { target.erased = false; emit(ctx, EV.HERO_CALLED, { heroId: target.id, by: actor.id }); }
  if (target.overheated && !target.sustained) { target.sustained = true; emit(ctx, EV.HEAT_SUSTAINED, { unitId: target.id, by: actor.id }); }
  addGauge(actor, RULES.cadenza.onSupport, ctx);
}

/**
 * Caselle di cui un Indugio sposta il bersaglio: quelle dell'abilità, più quelle della Nozione di F4
 * se è custodito, meno quelle che il nemico gli resiste; mai meno di RULES.indugioMin.
 * `mult` è il dimezzamento del Registro (arrotondato per difetto: può scendere a zero).
 */
export function caselleIndugio(state, ab, target, mult = 1) {
  const piu = notionActive(state, 'indugioPiuUno');
  const piene = Math.max(RULES.indugioMin, ab.slots + (piu ? piu.notionValue : 0) - (target.resisteIndugio ?? 0));
  return Math.floor(piene * mult);
}

/**
 * Incastonare in battaglia: la Vampata (voce 1b-05, D-18). Non spende il turno. Rimette in forze il
 * solo eroe che incastona (RULES.vampata.cura); il calore di NOVE non cambia. Nel Cantario il Frammento
 * risulta incastonato da subito (Nozione e Àncora spente), ma vita massima, attacco e difesa NON si
 * ricalcolano: il potenziamento vale dallo scontro successivo (makeHero). Nessun prezzo di Registro
 * o di Eclissi: il prezzo è il Frammento. Nell'Eclissi chi incastona vede chiaro per un suo turno
 * (l'ottava casella resta buia: regola unica, observe.js) e, se era senza volto, lo ritrova da solo.
 */
function vampata(state, u, fragment, ctx) {
  state.party.fragments[fragment] = u.id;
  u.vampataUsata = true;
  emit(ctx, EV.FRAGMENT_EMBEDDED, { fragment, heroId: u.id, inBattle: true });
  const prima = u.hp;
  if (!ctx.preview) u.hp = Math.min(u.maxHp, u.hp + Math.round(u.maxHp * RULES.vampata.cura));
  u.clarity = RULES.eclipse.clarityTurns;
  if (u.erased) { u.erased = false; emit(ctx, EV.HERO_CALLED, { heroId: u.id, by: u.id }); }
  emit(ctx, EV.VAMPATA, { heroId: u.id, fragment, cura: u.hp - prima, clarityTurns: u.clarity });
}

/**
 * La decisione su un Frammento caduto dentro lo scontro (F1, voce 1b-04). Spetta all'eroe la cui azione
 * ha causato l'Infranto, che è ancora di turno. «Incastona» è la sua Vampata; «Custodisci» mette il
 * Frammento nel Cantario (si potrà bruciare più avanti, in battaglia). Poi il turno sospeso si chiude
 * con il rango dell'azione che l'aveva aperto: per l'Ordito è come se la pausa non ci fosse stata.
 */
function resolveFragmentDecision(state, u, action, ctx) {
  const d = state.decisione;
  state.decisione = null;
  emit(ctx, EV.FRAGMENT_DECISION, { fragment: d.fragment, heroId: d.heroId, scelta: action.id });
  if (action.id === 'incastona') vampata(state, u, d.fragment, ctx);
  else state.party.fragments[d.fragment] = 'kept';
  // Se l'azione che ha fatto cadere il Frammento ha anche abbattuto l'ultimo nemico, l'esito era sospeso.
  if (!ctx.preview) checkOutcome(state, ctx);
  endTurn(state, u, d.rank ?? 'standard', ctx);
}

function applyEffect(state, u, ab, target, mult, ctx) {
  switch (ab.effect) {
    case 'delay': {
      // In caselle, non in tempo: il bersaglio lascia passare i prossimi `slots` turni altrui (ordito.js).
      const slots = caselleIndugio(state, ab, target, mult);
      const mosse = ritarda(state, target, slots, ab.rank);
      emit(ctx, EV.INDUGIO, { targetId: target.id, slots: mosse });
      if (mosse > 0 && !target.lucchetto) { target.lucchetto = true; emit(ctx, EV.INDUGIO_LUCCHETTO, { targetId: target.id, on: true, cause: 'indugio' }); }
      break;
    }
    case 'haste':
      if (mult < 1) target.at = state.now + Math.round((target.at - state.now) * mult);
      else bringToFront(state, target);
      emit(ctx, EV.SPRONE, { targetId: target.id });
      break;
    case 'heal': heal(state, target, ab.amount * mult, ctx); break;
    case 'chiama': addGauge(target, ab.gauge * mult, ctx); break;
    case 'cover': target.covered = true; emit(ctx, EV.COVER, { unitId: u.id, targetId: target.id }); break;
    case 'vent': {
      const forced = u.overheated;
      u.heat = 0; u.overheated = false; u.sustained = false;
      const repair = notionActive(state, 'sfiatoRipara');
      emit(ctx, EV.SFIATO, { unitId: u.id, forced, notes: [...RULES.heat.ventNotes], repaired: !!repair });
      emit(ctx, EV.HEAT_CHANGE, { unitId: u.id, heat: 0 });
      if (repair) heal(state, u, u.maxHp * repair.notionValue, ctx);
      break;
    }
    case 'adesso': {
      // Adesso: i due compagni agiscono subito, nello stesso ordine che avevano.
      const allies = aliveHeroes(state).filter((h) => h.id !== u.id).sort((a, b) => (b.at - a.at) || (b.seq - a.seq));
      for (const h of allies) { bringToFront(state, h); emit(ctx, EV.SPRONE, { targetId: h.id }); }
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
    const power = ab.power;
    const heatMult = ab.fuorigiri ? 1 + (ab.heatAs ?? u.heat) * RULES.heat.multPerPoint : 1;
    const spec = {
      element: ab.element, power, mult: mult * heatMult,
      risonanza: ab.risonanza, intaccaSuDebolezza: ab.intaccaSuDebolezza, nonIntacca: punished,
    };
    const targets = ab.target === 'allEnemies' ? aliveEnemies(state) : [target];
    for (const t of targets) dealDamage(state, u, t, spec, ctx);
    if (ab.setHeat != null) setHeat(u, ab.setHeat, ctx);
    else if (ab.heat) setHeat(u, u.heat + ab.heat, ctx);
  }
  if (ab.effect) applyEffect(state, u, ab, target, mult, ctx);
  effettiSulCompagno(state, u, target, ctx);
}

function resolveControcanto(state, u, action, mult, punished, ctx) {
  const C = RULES.controcanto;
  const target = unitById(state, action.target);
  emit(ctx, EV.CONTROCANTO, { unitId: u.id, targetId: target.id });
  state.controcantoUses += 1;
  for (const h of HERO_IDS) unitById(state, h).gauge -= C.gaugeCost;
  const kaelen = unitById(state, 'kaelen');
  if (kaelen.posture !== 'affondo') { kaelen.posture = 'affondo'; emit(ctx, EV.POSTURE_CHANGE, { unitId: 'kaelen', posture: 'affondo' }); }
  C.hits.forEach((hit, i) => {
    const src = unitById(state, hit.hero);
    const heatMult = hit.heatAs != null ? 1 + hit.heatAs * RULES.heat.multPerPoint : 1;
    dealDamage(state, src, target, {
      element: hit.element, power: hit.power, mult: mult * heatMult,
      risonanza: i === 0 && !punished ? C.risonanza : 0, nonIntacca: i > 0 || punished,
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
    u.posture = u.posture === 'egida' ? 'affondo' : 'egida';
    state.turnFlags.stance = true;
    emit(ctx, EV.POSTURE_CHANGE, { unitId: u.id, posture: u.posture });
    return;
  }
  if (action.type === 'embed') return vampata(state, u, action.fragment, ctx);
  if (action.type === 'decisione') return resolveFragmentDecision(state, u, action, ctx);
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
  // Un Frammento è caduto: lo scontro aspetta la decisione, il tempo non avanza. Il turno si chiude,
  // con questo rango, quando la decisione arriva (anche se cade tutto il party: la sconfitta è già scritta).
  // L'anteprima non si ferma: mostra già l'Ordito di dopo.
  if (state.decisione && !ctx.preview && !state.over) { state.decisione.rank = rank; return; }
  endTurn(state, u, rank, ctx);
}

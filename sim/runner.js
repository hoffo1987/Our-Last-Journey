// Esecuzione di battaglie e catene di scontri per il Monte Carlo.
// Il runner è l'unico a toccare lo stato: alle politiche passa la vista (observe) e un contesto
// con PRNG separato, taccuino e anteprima mascherata.

import { createBattle, applyAction, runEnemyTurn, observe, observePreview, isOver, exportParty, recoverAfterFight, riceviTonici } from '../src/combat/index.js';
import { makeRng } from '../src/combat/rng.js';

const BOT_SEED_SALT = 0x5bd1e995;

/** Gioca una battaglia. Restituisce esito e misure ricavate dagli eventi. */
export function runBattle({ encounterId, party, seed, policy, collectEvents = false }) {
  let state = createBattle(encounterId, party, seed);
  const ctx = { rng: makeRng((seed ^ BOT_SEED_SALT) + 17), memory: {}, preview: null };
  const m = {
    posture: 0, ordito: 0, overheat: 0, sustained: 0, infranto: 0, cadenza: 0, controcanto: 0,
    vampata: 0, punished: 0, sfiatoForced: 0, erased: 0, heroTurns: 0, enemyTurns: 0, phase2Turn: null, maxEclipse: 0, tonici: 0,
  };
  const log = collectEvents ? [...state.openingEvents] : null;
  let guard = 0;
  while (!isOver(state)) {
    if (++guard > 5000) throw new Error('Battaglia non terminata (guardia del runner).');
    const view = observe(state);
    let res;
    if (view.actorSide === 'hero') {
      const s = state;
      ctx.preview = (a) => observePreview(s, a);
      const action = policy.decide(view, ctx);
      res = applyAction(state, action);
      if (action.type !== 'stance' && action.type !== 'embed' && action.type !== 'decisione') m.heroTurns++;
    } else {
      res = runEnemyTurn(state);
      m.enemyTurns++;
    }
    state = res.state;
    for (const e of res.events) {
      switch (e.type) {
        case 'posture_change': if (e.unitId === 'kaelen') m.posture++; break;
        case 'indugio': case 'sprone': m.ordito++; break;
        case 'overheat': m.overheat++; break;
        case 'heat_sustained': m.sustained++; break;
        case 'infranto': m.infranto++; break;
        case 'cadenza': m.cadenza++; break;
        case 'controcanto': m.controcanto++; break;
        case 'vampata': m.vampata++; break;
        case 'item_used': if (e.itemId === 'tonic') m.tonici++; break;
        case 'registro_punish': m.punished++; break;
        case 'sfiato': if (e.forced) m.sfiatoForced++; break;
        case 'hero_erased': m.erased++; break;
        case 'phase_change': m.phase2Turn = state.turnCount; break;
        case 'eclipse_stage': m.maxEclipse = Math.max(m.maxEclipse, e.stage); break;
        default: break;
      }
    }
    if (log) log.push(...res.events);
  }
  const heroes = state.units.filter((u) => u.side === 'hero' && u.present);
  const hp = heroes.reduce((a, u) => a + (u.alive ? u.hp : 0), 0);
  const maxHp = heroes.reduce((a, u) => a + u.maxHp, 0);
  return {
    win: state.over === 'victory', reason: state.overReason, turns: state.turnCount,
    hpMargin: hp / maxHp, kaelenHpPct: heroes[0].hp / heroes[0].maxHp,
    metrics: m, party: exportParty(state), events: log, state,
  };
}

/** Catena E1 → E2 → E3 → E4 (E4 è il boss). HP e Cadenza si conservano, con recupero parziale. */
export function runChain({ seed, policy, encounters = ['E1', 'E2', 'E3', 'E4'], fragmentPlan = {} }) {
  let party = {};
  const out = [];
  for (let i = 0; i < encounters.length; i++) {
    const id = encounters[i];
    party = { ...party, fragments: { ...(party.fragments ?? {}), ...(fragmentPlan[id] ?? {}) } };
    const r = runBattle({ encounterId: id, party, seed: seed * 31 + i * 1009, policy });
    out.push({ id, win: r.win, turns: r.turns, hpMargin: r.hpMargin, metrics: r.metrics });
    if (!r.win) break;
    party = recoverAfterFight(r.party);
    if (id === 'E1') party = riceviTonici(party); // Brenn, dopo E1 (I.08): i due Tonici di tutta la partita
  }
  return out;
}

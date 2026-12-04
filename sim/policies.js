// Politiche dei bot. REGOLA DI ONESTÀ: una politica riceve SOLO la vista prodotta da
// observe(state) e un contesto { rng, memory, preview } dove:
//   - rng è un PRNG SEPARATO da quello di battaglia (seme diverso, stato proprio);
//   - memory è il taccuino del bot (ciò che ha visto in passato tramite la vista);
//   - preview(azione) è l'anteprima mascherata dell’Ordito (la stessa dell'hover).
// Questo file importa soltanto regole pubbliche (abilità degli eroi, oggetti, costanti):
// mai lo stato, mai i dati dei nemici, mai il PRNG di battaglia. I danni futuri sono stime
// in valore atteso calcolate dalle regole pubbliche.

import { ABILITIES, ITEMS } from '../src/data/combat/abilities.js';
import { RULES } from '../src/data/combat/rules.js';
import { HEROES } from '../src/data/combat/heroes.js';

const FREE = (a) => a.type === 'stance' || a.type === 'embed';
const hpPct = (u) => u.hp / u.maxHp;
// L'unità di turno (sempre visibile, a parte) seguita dalle otto caselle dell'Ordito: indice 0 = chi agisce ora.
const fila = (view) => [{ slot: -1, masked: false, unitId: view.diTurno?.unitId ?? null, side: view.diTurno?.side ?? null, telegraph: null }, ...view.ordito];
const rankVal = (r) => RULES.rank[r ?? 'standard'];
// Ordine in cui bruciare i Frammenti: prima quelli la cui Nozione serve meno contro il boss.
const BURN_ORDER = ['F7', 'F1', 'F5', 'F6', 'F4', 'F2', 'F3'];

/**
 * La decisione su un Frammento caduto dentro lo scontro (F1 in E1, voce 1b-04): quando la vista la
 * chiede, le sole azioni lecite sono «Incastona» e «Custodisci». Regola scritta, uguale per tutte le
 * politiche non casuali (TARGET §0, «ricetta»): si custodisce, salvo opts.f1 = 'incastona'.
 */
function decisioneSulFrammento(view, f1 = 'custodisci') {
  if (!view.decisione) return null;
  return view.legalActions.find((a) => a.type === 'decisione' && a.id === f1) ?? view.legalActions[0];
}

// ---------------------------------------------------------------- casuale
export function randomPolicy() {
  return { name: 'casuale', decide: (view, ctx) => ctx.rng.pick(view.legalActions) };
}

// ---------------------------------------------------------------- taccuino
/** Aggiorna il taccuino con ciò che la vista mostra ora (debolezze scoperte). */
function remember(view, memory) {
  memory.rel ??= {};
  for (const e of view.enemies) {
    const key = `${e.id}:${e.phase}`;
    const m = (memory.rel[key] ??= {});
    if (e.known) for (const rel of ['weak', 'resist', 'absorb', 'neutral']) for (const el of e.known[rel]) m[el] = rel;
  }
}
const relOf = (memory, e, element) => memory.rel?.[`${e.id}:${e.phase}`]?.[element] ?? 'unknown';

/** Danno atteso di un attacco, dalle sole regole pubbliche (la difesa nemica non è nota). */
/**
 * useRelations=false serve SOLO all'ablazione «esperta che non cerca l'Infranto» (non guarda le debolezze).
 */
function expectedDamage(view, memory, hero, ab, enemy, { useRelations = true } = {}) {
  let d = hero.atk * ab.power;
  if (ab.fuorigiri) d *= 1 + (ab.heatAs ?? hero.heat) * RULES.heat.multPerPoint;
  if (hero.posture === 'affondo') d *= RULES.affondo.dealtMult;
  const rel = relOf(memory, enemy, ab.element);
  if (rel === 'absorb') return -d * RULES.absorbHealRatio;
  if (useRelations) {
    if (rel === 'weak') d *= RULES.weakMult;
    if (rel === 'resist') d *= RULES.resistMult;
  }
  if (enemy.infranto) d *= RULES.infrantoDamageMult;
  else if (enemy.shield == null || enemy.shield > 0) d *= enemy.guard ?? 1;
  return d;
}

// ---------------------------------------------------------------- ignora Ordito e Infranto
/** Danno atteso del Controcanto dalle regole pubbliche (tre colpi; Kaelen passa in Affondo). */
function expectedControcanto(view, memory, enemy) {
  let d = 0;
  for (const hit of RULES.controcanto.hits) {
    const h = view.heroes.find((x) => x.id === hit.hero);
    const posture = hit.hero === 'kaelen' ? 'affondo' : h.posture;
    d += expectedDamage(view, memory, { ...h, posture }, { element: hit.element, power: hit.power, fuorigiri: hit.heatAs != null, heatAs: hit.heatAs }, enemy);
  }
  return d;
}

/**
 * «Solo attacco e cura» (TARGET C4): a ogni turno il colpo col danno atteso più alto, cura sotto soglia.
 * L'UNICO handicap è quello dichiarato: non cambia postura, non manipola l’Ordito (Indugio,
 * Sprone), non usa supporto né difese (Dietro di me, Chiama), non pianifica
 * l'Infranto. Per il resto gioca in buona fede con ciò che la vista mostra:
 *   - il Controcanto è un attacco (il più forte): lo usa quando è il colpo migliore;
 *   - le debolezze e le resistenze GIÀ SCOPERTE contano come moltiplicatore di danno;
 *   - legge il Registro (`flagged`): non ripete la mossa segnata se ha un altro attacco o un'altra cura.
 * opts.vampata: 'never' (scenario primario) | 'emergency' (riga di robustezza: stessa regola dell'esperta).
 */
export function greedyPolicy({ healBelow = 0.35, vampata = 'never', f1 = 'custodisci' } = {}) {
  return {
    name: 'ignora Ordito e Infranto',
    decide(view, ctx) {
      remember(view, ctx.memory);
      const scelta = decisioneSulFrammento(view, f1);
      if (scelta) return scelta;
      const me = view.heroes.find((h) => h.id === view.actorId);
      if (vampata === 'emergency' && hpPct(me) < 0.28) {
        const embeds = view.legalActions.filter((a) => a.type === 'embed');
        const f = BURN_ORDER.find((id) => embeds.some((a) => a.fragment === id));
        if (f) return embeds.find((a) => a.fragment === f);
      }
      const legal = view.legalActions.filter((a) => !FREE(a));
      if (legal.length === 1) return legal[0];
      const hurt = view.heroes.filter((h) => h.alive && hpPct(h) < healBelow).sort((a, b) => hpPct(a) - hpPct(b))[0];
      if (hurt) {
        // Una cura segnata dal Registro è dimezzata e confutata: si usa l'altra, o si attacca.
        const cure = legal.find((a) => a.id === 'l_heal' && a.target === hurt.id && !a.flagged) ?? legal.find((a) => a.id === 'tonic' && a.target === hurt.id && !a.flagged);
        if (cure) return cure;
      }
      let best = null, bestScore = -Infinity;
      for (const a of legal) {
        let score;
        if (a.type === 'controcanto') {
          score = expectedControcanto(view, ctx.memory, view.enemies.find((e) => e.id === a.target));
        } else if (a.type === 'ability' && ABILITIES[a.id].element) {
          const ab = ABILITIES[a.id];
          const targets = ab.target === 'allEnemies' ? view.enemies : view.enemies.filter((e) => e.id === a.target);
          score = 0;
          for (const e of targets) score += expectedDamage(view, ctx.memory, me, ab, e);
          // a parità di danno: il nemico con meno vita visibile
          const t = targets[0];
          if (ab.target === 'enemy' && t.hp != null) score += 0.001 * (1 - t.hp / t.maxHp);
        } else continue;
        // Registro: la mossa ripetuta vale la metà e costa una Confutazione; qualunque altro attacco la batte.
        if (a.flagged) score = score * RULES.registro.effectMult - 1e6;
        if (score > bestScore) { bestScore = score; best = a; }
      }
      return best ?? legal[0];
    },
  };
}

// ---------------------------------------------------------------- esperta
/**
 * Politica esperta: punteggio euristico per ogni mossa legale, tutto calcolato dalla vista.
 * opts:
 *   eps        probabilità di una mossa casuale (esperta imperfetta: 0,2)
 *   vampata    'never' | 'emergency' | 'burn'  (incastonare in battaglia)
 *   f1         'custodisci' | 'incastona'      (la decisione su F1, dentro E1)
 *   noPosture, noOrdito, noFuorigiri, noInfranto, noControcanto   ablazioni
 */
export function expertPolicy(opts = {}) {
  const o = { eps: 0, vampata: 'never', f1: 'custodisci', healLow: 0.25, healMid: 0.42, finishBelow: 0.25, ...opts };

  function threatInfo(view, me) {
    // Colpi annunciati visibili che cadono prima del mio prossimo turno.
    const myNext = fila(view).findIndex((s, i) => i > 0 && s.unitId === me.id);
    const out = [];
    for (const e of view.enemies) {
      if (!e.telegraph) continue;
      const j = fila(view).findIndex((s) => s.unitId === e.id);
      out.push({ enemy: e, area: e.telegraph.area, soon: j >= 0 && (myNext < 0 || j < myNext), slot: j });
    }
    return out;
  }

  function intaccoDi(memory, hero, ab, enemy, posture = hero.posture) {
    // Regola pubblica (NARRATIVA §5.8): `risonanza` dell'azione, altrimenti l'1 dell'Affondo;
    // sulla debolezza intacca in più solo chi ha `intaccaSuDebolezza` (le abilità di NOVE).
    const rel = relOf(memory, enemy, ab.element);
    if (rel === 'absorb') return 0;
    return (ab.risonanza ?? (posture === 'affondo' ? RULES.affondo.extraRisonanza : 0)) + (rel === 'weak' ? (ab.intaccaSuDebolezza ?? 0) : 0);
  }

  /** Quanto può incrinare al massimo un eroe in un turno (regole pubbliche + debolezze note). */
  function bestCrack(memory, hero, enemy, allowAffondo) {
    if (!hero.alive || hero.erased || (hero.overheated && !hero.sustained)) return 0;
    let best = 0;
    for (const id of HEROES[hero.id].abilities) {
      const ab = ABILITIES[id];
      if (!ab.element || ab.target === 'allEnemies') continue;
      const posture = hero.posture ? (ab.posture ?? (allowAffondo ? 'affondo' : hero.posture)) : null;
      if (ab.posture && ab.posture === 'affondo' && !allowAffondo && hero.posture !== 'affondo') continue;
      best = Math.max(best, intaccoDi(memory, hero, ab, enemy, posture));
    }
    return best;
  }

  /**
   * Piano contro un colpo annunciato: si può mandare il nemico in Infranto prima che colpisca?
   * I punti di Risonanza tolti sono deterministici, quindi il conto è esatto (salvo KO e Registro).
   */
  function pianoInfranto(view, memory, me, threats) {
    const th = threats.filter((t) => t.slot >= 0).sort((x, y) => x.slot - y.slot)[0];
    if (!th) return null;
    const e = th.enemy;
    const shield = e.shield ?? 3; // Ombra: si stima
    if (e.infranto) return null;
    const allowAffondo = !o.noPosture;
    let potential = bestCrack(memory, me, e, allowAffondo);
    const helpers = [];
    for (let i = 1; i < th.slot; i++) {
      const sl = fila(view)[i];
      if (sl.masked || sl.side !== 'hero' || sl.unitId === me.id) continue;
      const h = view.heroes.find((x) => x.id === sl.unitId);
      const c = bestCrack(memory, h, e, allowAffondo);
      potential += c;
      helpers.push({ id: h.id, crack: c });
    }
    return { threat: th, enemy: e, shield, potential, feasible: potential >= shield, helpers };
  }

  function wantedPosture(view, ctx, me, threats, plan) {
    if (o.noPosture) return me.posture;
    const blind = view.enemies.some((e) => e.telegraphHidden);
    if (plan) return plan.feasible && !o.noInfranto ? 'affondo' : 'egida';
    if (threats.length) return 'egida';
    if (hpPct(me) < 0.4) return 'egida';
    if (blind) return 'egida';
    const fragile = view.heroes.some((h) => h.alive && h.id !== me.id && (hpPct(h) < 0.3 || (h.overheated && !h.sustained)));
    if (fragile) return 'egida';
    const foe = view.enemies.find((e) => e.boss) ?? view.enemies[0];
    if (!foe.boss) return 'affondo'; // scontri normali: incrinare i gusci conta più che incassare
    // Boss: Affondo solo se avrò un turno fra i suoi prossimi due: se annuncia, torno in Egida.
    const idx = [];
    fila(view).forEach((sl, i) => { if (i > 0 && sl.unitId === foe.id) idx.push(i); });
    const mine = fila(view).findIndex((sl, i) => i > 0 && sl.unitId === me.id);
    if (foe.infranto) return 'affondo';
    if (idx.length >= 2 && mine > 0 && mine < idx[1]) return 'affondo';
    return 'egida';
  }

  function score(view, ctx, me, a, threats, plan) {
    const memory = ctx.memory;
    const allies = view.heroes.filter((h) => h.alive && h.id !== me.id);
    const boss = view.enemies.find((e) => e.boss);
    const inEclipse = view.eclipse.effectiveStage >= 1;
    const blind = view.enemies.some((e) => e.telegraphHidden);
    const supporterAlive = allies.some((h) => !h.erased);
    let s = 0;

    const supportBonus = (target) => {
      let b = 0;
      if (target.erased) b += 90;
      if (target.overheated && !target.sustained) {
        // Se Lyra agisce comunque prima di NOVE, Kaelen le lascia il compito.
        const iN = fila(view).findIndex((x) => x.unitId === target.id);
        const iL = fila(view).findIndex((x, i) => i > 0 && x.unitId === 'lyra');
        const lyraWill = me.id !== 'lyra' && iL >= 0 && iN >= 0 && iL < iN && allies.some((h) => h.id === 'lyra' && !h.erased);
        b += o.noFuorigiri ? 0 : lyraWill ? 8 : 45;
      }
      return b;
    };

    if (a.type === 'pass') return 0;
    if (a.type === 'controcanto') {
      if (o.noControcanto) return -1000;
      const erased = view.heroes.some((h) => h.alive && h.erased);
      if (view.eclipse.effectiveStage >= 2 || erased || (inEclipse && view.eclipse.anchors <= 2)) return 500;
      return -1000; // fuori dall'Eclissi si conserva per la Fase 2
    }
    if (a.type === 'item') {
      const it = ITEMS[a.id];
      const t = view.heroes.find((h) => h.id === a.target);
      const missing = t.maxHp - t.hp;
      if (hpPct(t) >= 0.4) return -10 + supportBonus(t) * 0.5;
      return Math.min(it.amount, missing) * 0.8 * (hpPct(t) < 0.25 ? 2.2 : 1.2) + supportBonus(t);
    }
    const ab = ABILITIES[a.id];
    const target = a.target ? (view.enemies.find((e) => e.id === a.target) ?? view.heroes.find((h) => h.id === a.target)) : null;

    if (ab.element) {
      // ---- attacchi ----
      const targets = ab.target === 'allEnemies' ? view.enemies : [target];
      let dmg = 0;
      for (const e of targets) {
        let d = expectedDamage(view, memory, me, ab, e, { useRelations: !o.noInfranto });
        if (d < 0) { dmg += d * 3; continue; }
        if (e.hp != null && d >= e.hp) d = e.hp + 30; // colpo di grazia
        dmg += d;
        if (!o.noInfranto) {
          const rel = relOf(memory, e, ab.element);
          if (rel === 'unknown') s += 8; // sondare
          const amount = a.flagged ? 0 : intaccoDi(memory, me, ab, e);
          const urgent = plan && plan.enemy.id === e.id;
          if (e.shield != null && e.shield > 0 && !e.infranto && amount > 0) {
            if (amount >= e.shield) s += 45 + (e.telegraph ? 150 : 0);
            else s += 12 * amount + (urgent ? (plan.feasible ? 100 + 25 * amount : 15 * amount) : 0);
          } else if (e.shield == null && amount > 0) s += 10 * amount + (urgent ? 40 : 0); // Ombra: si incrina alla cieca
        }
        if (!e.boss && e.hp != null) s += 10 * (1 - e.hp / e.maxHp);
        if (e.telegraph && ab.target === 'enemy') s += 6;
      }
      s += dmg * (rankVal('standard') / rankVal(ab.rank));
      if (ab.heat && me.heat + ab.heat > RULES.heat.overheatAbove) {
        if (o.noFuorigiri) s -= 1000;
        else if (!supporterAlive) s -= 15;
      }
      if (ab.cadenza) {
        s += 20;
        if (view.controcanto.unlocked && !o.noControcanto && boss && inEclipse) s -= 1000; // serve al Controcanto
        if (o.noOrdito && ab.ordito) s -= 1000;
      }
      if (ab.effect === 'adesso') s += 30 * allies.length;
    } else {
      // ---- supporto, Ordito, difesa ----
      switch (ab.effect) {
        case 'delay': {
          if (o.noOrdito) return -1000;
          const th = threats.find((t) => t.enemy.id === target.id);
          s = 20;
          if (th && plan && plan.enemy.id === target.id && !plan.feasible) s += th.area === 'all' ? 75 : (view.heroes.some((h) => h.id === 'kaelen' && h.alive && h.posture === 'egida') ? 10 : 60);
          else if (th) s += 15;
          if (target.infranto) s -= 15;
          break;
        }
        case 'haste': {
          if (o.noOrdito) return -1000;
          const best = target.id === 'nove' ? target.atk * 1.1 * (1 + Math.min(target.heat, RULES.heat.sustainedClamp) * RULES.heat.multPerPoint)
            : target.atk * (target.posture === 'affondo' ? 1.5 * RULES.affondo.dealtMult : 1.0);
          const next = fila(view)[1]?.unitId === target.id;
          s = (next ? 0.25 : 0.85) * best + supportBonus(target);
          if (plan && !o.noInfranto && !next) {
            // Dare il turno a chi incrina di più, se serve a mandare in Infranto prima del colpo.
            const c = bestCrack(memory, target, plan.enemy, !o.noPosture);
            const already = plan.helpers.some((h) => h.id === target.id);
            if (c > 0 && plan.potential + (already ? 0 : c) + c * (already ? 1 : 0) >= plan.shield) s += 110 + 20 * c;
          }
          if (boss?.infranto || view.enemies.some((e) => e.infranto)) s += 10;
          break;
        }
        case 'heal': {
          const missing = target.maxHp - target.hp;
          const pending = threats.some((t) => t.area === 'all') && !(plan && plan.feasible);
          const urgency = (hpPct(target) < o.healLow ? 2.4 : hpPct(target) < o.healMid ? 1.1 : 0.35) + (pending && hpPct(target) < 0.7 ? 0.8 : 0);
          s = Math.min(ab.amount, missing) * urgency + supportBonus(target) - (missing < 30 ? 30 : 0);
          // Se il boss è agli sgoccioli (vita leggibile), si chiude invece di curare.
          if (boss && boss.phase === 1 && boss.hp != null && boss.hp < boss.maxHp * o.finishBelow && hpPct(target) > 0.15) s *= 0.3;
          break;
        }
        case 'chiama': s = 4 + supportBonus(target); break;
        case 'cover': {
          s = 2 + supportBonus(target);
          if (threats.some((t) => t.area === 'all' && t.soon) && !(plan && plan.feasible)) s += 55 + 20 * (1 - hpPct(target));
          break;
        }
        case 'vent': s = view.legalActions.filter((x) => !FREE(x)).length === 1 ? 0 : (o.noFuorigiri && me.heat + 30 > RULES.heat.overheatAbove ? 60 : -60); break;
        default: s = 0;
      }
    }
    if (a.flagged) s = s * 0.3 - 25; // Registro: la mossa ripetuta è dimezzata e confutata
    return s;
  }

  return {
    name: o.eps > 0 ? `esperta imperfetta (ε=${o.eps})` : 'esperta',
    opts: o,
    decide(view, ctx) {
      remember(view, ctx.memory);
      const me = view.heroes.find((h) => h.id === view.actorId);
      const scelta = decisioneSulFrammento(view, o.f1);
      if (scelta) return scelta;
      const legal = view.legalActions;
      const mains = legal.filter((a) => !FREE(a));
      // --- mossa casuale (errore del giocatore medio): mai un'incastonatura per sbaglio ---
      if (o.eps > 0 && ctx.rng.float() < o.eps) return ctx.rng.pick(legal.filter((a) => a.type !== 'embed'));
      const threats = threatInfo(view, me);
      const plan = o.noInfranto ? null : pianoInfranto(view, ctx.memory, me, threats);

      // --- Vampata (azione gratuita) ---
      const embeds = legal.filter((a) => a.type === 'embed');
      if (embeds.length && o.vampata !== 'never') {
        const forcedVent = me.overheated;
        const low = hpPct(me) < (o.vampata === 'burn' ? 0.45 : 0.28);
        const dark = o.vampata === 'burn' && view.eclipse.effectiveStage >= 1;
        if (low || dark || (o.vampata === 'burn' && forcedVent)) {
          const f = BURN_ORDER.find((id) => embeds.some((a) => a.fragment === id));
          return embeds.find((a) => a.fragment === f);
        }
      }
      // --- postura (azione gratuita) ---
      const stance = legal.find((a) => a.type === 'stance');
      if (stance && me.posture && wantedPosture(view, ctx, me, threats, plan) !== me.posture) return stance;

      let best = mains[0], bestScore = -Infinity;
      for (const a of mains) {
        // Chi non cerca l'Infranto sceglie a caso fra mosse equivalenti (nessun favore dall'ordine dei menu).
        const sc = score(view, ctx, me, a, threats, plan) + (o.noInfranto ? ctx.rng.float() * 1e-3 : 0);
        if (sc > bestScore) { bestScore = sc; best = a; }
      }
      return best;
    },
  };
}

export const POLICIES = {
  random: () => randomPolicy(),
  greedy: (opts) => greedyPolicy(opts),
  expert: (opts) => expertPolicy(opts),
  imperfect: (opts) => expertPolicy({ eps: 0.2, ...opts }),
};

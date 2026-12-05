// La partita in corso, condivisa dalle scene «gioco» e «battaglia» (ctx.partita): il party fuori
// battaglia, i Frammenti, il Cantario, il tempo di gioco, i «minuti di NOVE», le voci del Lessico già
// incontrate e le battute già viste. Si scrive nel salvataggio (src/core/save.js, PERSISTENZA §1)
// ai punti di controllo della storia e ai punti di ripresa degli scontri.

import { newSave } from '../core/save.js';
import { normalizeParty } from '../combat/index.js';
import { FRAGMENTS } from '../data/combat/fragments.js';

const clona = (v) => (v == null ? v : JSON.parse(JSON.stringify(v)));

/** Una partita nuova, oppure quella di un salvataggio (che non si muta). */
export function creaPartita(save = null, nowIso = new Date().toISOString()) {
  const s = save ? clona(save) : newSave(nowIso);
  return {
    save: s,
    party: normalizeParty(s.party ?? {}),
    playtimeMs: s.playtimeMs ?? 0,
    minutiNove: s.minutiNove ?? 0,
    flags: { ...(s.story?.flags ?? {}) },
    lessico: new Set(s.extra?.lessico ?? []),
    viste: new Set(s.extra?.battuteViste ?? []),
    posizione: s.extra?.posizione ?? null,
    riprova: s.riprova ?? null,
    cantario: (s.cantario?.entries ?? []).map((e) => ({ ...e })),
    testi: {}, // testo di un Frammento letto e non ancora deciso: id → testo
  };
}

/**
 * Scrive la partita. `checkpoint` e `storia` (snapshot del runtime narrativo) aggiornano il punto da
 * cui si riprende; senza, restano quelli dell'ultima scrittura. Restituisce il salvataggio scritto.
 */
export function scriviPartita(ctx, p, { checkpoint = null, storia = null } = {}) {
  const prima = p.save;
  const save = {
    ...prima,
    checkpoint: checkpoint ?? prima.checkpoint,
    act: 1,
    playtimeMs: Math.max(0, Math.round(p.playtimeMs)),
    party: clona(p.party),
    cantario: { ...prima.cantario, entries: p.cantario.map((e) => ({ ...e })) },
    story: { runtime: storia ?? prima.story.runtime, flags: { ...p.flags } },
    extra: { ...prima.extra, lessico: [...p.lessico], battuteViste: [...p.viste], posizione: p.posizione ? { ...p.posizione } : null },
    riprova: clona(p.riprova),
    minutiNove: Math.max(0, Math.round(p.minutiNove)),
  };
  const scritto = ctx.saves.write(save);
  p.save = scritto;
  ctx.saveStatus = { status: 'ok', save: scritto };
  ctx.bus.emit('save:written', { checkpoint: scritto.checkpoint });
  return scritto;
}

/**
 * Lo stato di un Frammento cambia (scelta al ritrovamento, Vampata in battaglia): party e Cantario.
 * Custodito: il testo resta (F3 è illeggibile fino all'Archivio). Incastonato: restano il titolo e
 * l'eroe che lo porta; il testo è bruciato.
 */
export function segnaFrammento(p, id, stato) {
  if (stato === 'missing') return;
  p.party.fragments[id] = stato;
  const testo = p.testi[id] ?? p.cantario.find((e) => e.id === id)?.text ?? '';
  const voce = {
    id,
    title: FRAGMENTS[id].title,
    text: stato === 'kept' && id !== 'F3' ? testo : '',
    state: stato === 'kept' ? 'custodito' : 'incastonato',
    eroe: stato === 'kept' ? null : stato,
  };
  if (id === 'F3') voce.illeggibile = true;
  const i = p.cantario.findIndex((e) => e.id === id);
  if (i >= 0) p.cantario[i] = voce;
  else p.cantario.push(voce);
  delete p.testi[id];
}

/** Dopo uno scontro: i Frammenti come li ha lasciati il motore (una Vampata può averne incastonato uno). */
export function allineaFrammenti(p, fragments) {
  for (const [id, stato] of Object.entries(fragments ?? {})) {
    if (stato !== 'missing' && p.party.fragments[id] !== stato) segnaFrammento(p, id, stato);
  }
}

/** Il tempo passa (solo mentre una scena di gioco è attiva). */
export function scorriTempo(p, dtMs) {
  p.playtimeMs += dtMs;
  if (p.flags.noveInGioco) p.minutiNove += dtMs;
}

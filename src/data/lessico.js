// Testi a schermo dell'interfaccia che vengono da NARRATIVA_STRUTTURA.md, parola per parola:
// il Lessico (§12: la riga che compare la prima volta che il termine entra in un menu, e la
// definizione nella voce «Lessico» del menu), la colonna «Effetto» della tabella dei kit (§5.8)
// e i nomi degli elementi. Il conto delle parole li prende da lì (docs/gate0/interfaccia.json,
// `fonti_narrativa`): qui non si aggiunge testo nuovo.

/** Le venti voci del Lessico, nell'ordine di §12. */
export const LESSICO = Object.freeze([
  { id: 'canto', termine: 'Canto', riga: 'La voce dei Cristalli: tiene su le isole.' },
  { id: 'accensione', termine: 'Accensione', riga: 'Il rito che ridà voce a un Cristallo.' },
  { id: 'cantario', termine: 'Cantario', riga: 'Il libro di Lyra: tiene i Frammenti.' },
  { id: 'egida', termine: 'Egida', riga: 'Kaelen para e contrattacca.' },
  { id: 'ordito', termine: 'Ordito', riga: 'La fila dei prossimi turni.' },
  { id: 'indugio', termine: 'Indugio', riga: 'Sposta indietro un nemico.' },
  { id: 'fuorigiri', termine: 'Fuorigiri', riga: 'Il calore di NOVE, da Mi a La.' },
  { id: 'sfiato', termine: 'Sfiato', riga: 'NOVE scarica il calore e perde il turno.' },
  { id: 'affondo', termine: 'Affondo', riga: 'Kaelen attacca e incrina la Risonanza.' },
  { id: 'risonanza', termine: 'Risonanza', riga: 'Lo scudo dei nemici.' },
  { id: 'infranto', termine: 'Infranto', riga: 'Senza scudo: salta un turno, subisce di più.' },
  { id: 'sprone', termine: 'Sprone', riga: 'Fa agire subito un compagno.' },
  { id: 'frammento', termine: 'Frammento', riga: 'Un ricordo chiuso in una cosa.' },
  { id: 'incastona', termine: 'Incastona o custodisci', riga: 'Forza subito, oppure il testo e la vista.' },
  { id: 'elementi', termine: 'Elementi e debolezze', riga: 'Ogni nemico teme un colore.' },
  { id: 'accordo', termine: 'Accordo dei colori', riga: 'Due colori si sommano; tre intorbidano.' },
  { id: 'controcanto', termine: 'Controcanto', riga: 'Tre turni in uno. Serve il patto.' },
  { id: 'cadenza', termine: 'Cadenza', riga: 'La mossa suprema, a barra piena.' },
  { id: 'registro', termine: 'Registro', riga: 'Le tre mosse che Malakor tiene a vista.' },
  { id: 'eclissi', termine: 'Eclissi', riga: "L'Ordito si oscura, a soglie annunciate." },
]);

export const LESSICO_PER_ID = Object.freeze(Object.fromEntries(LESSICO.map((v) => [v.id, v])));

/** La voce del Lessico che porta il nome di un'abilità (le altre abilità dicono da sole che cosa fanno). */
export const LESSICO_DI_ABILITA = Object.freeze({ l_indugio: 'indugio', l_sprone: 'sprone', n_vent: 'sfiato' });

/** Colonna «Effetto» di §5.8, per abilità, oggetto e postura. */
export const EFFETTI = Object.freeze({
  k_strike: 'Danno',
  k_cleave: 'Danno alto',
  k_cover: 'Dimezza i danni che il compagno subisce fino al prossimo turno di Kaelen',
  k_step: 'Danno molto alto',
  l_ray: 'Danno',
  l_frost: 'Danno',
  l_indugio: "Lo sposta indietro sull'Ordito",
  l_sprone: 'Il compagno agisce subito',
  l_heal: 'Rende vita',
  l_now: 'Danno; i compagni agiscono subito',
  n_arc: 'Danno; il calore sale',
  n_jet: 'Danno; il calore sale',
  n_surge: 'Danno; il calore sale molto',
  n_vent: 'Calore a zero; suona le note',
  n_full: 'Danno al massimo del calore',
  chiama: 'Rende il volto al compagno; gli dà un poco di Cadenza; regge il calore di NOVE',
  tonic: 'Rende vita',
  egida: 'Subisce meno; i colpi singoli vanno su di lui; contrattacca',
  affondo: 'Colpisce più forte, subisce di più',
});

/** Gli elementi come li nomina §5.8. */
export const ELEMENTI = Object.freeze({ physical: 'Fisico', light: 'Luce', ice: 'Ghiaccio', lightning: 'Fulmine', fire: 'Fuoco' });

/** Le posture di Kaelen, a schermo. */
export const POSTURE = Object.freeze({ egida: 'Egida', affondo: 'Affondo' });

/**
 * Le tre tacche della barra del Fuorigiri (NARRATIVA §5.5: «Mi, Sol e La»; §12: «da Mi a La»).
 * `da` è il calore da cui vale la nota; oltre la soglia del surriscaldamento (80) si è al La.
 */
export const NOTE_DEL_CALORE = Object.freeze([
  { nota: 'Mi', da: 1 },
  { nota: 'Sol', da: 45 },
  { nota: 'La', da: 81 },
]);

/** La nota del calore (null a calore zero). */
export function notaDelCalore(calore) {
  let n = null;
  for (const t of NOTE_DEL_CALORE) if (calore >= t.da) n = t.nota;
  return n;
}

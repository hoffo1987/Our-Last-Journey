// I sette Frammenti di Memoria (NARRATIVA §6.3).
// Custodito: Nozione attiva + Àncora. Incastonato: «circa un livello» + sfumatura, Nozione spenta.

export const FRAGMENT_IDS = ['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7'];

// Il «livello» comune a ogni incastonatura (moltiplicatori sulle statistiche di base).
export const EMBED_LEVEL = { maxHp: 0.03, atk: 0.03, def: 0.03 };

// notion: il codice della Nozione (a schermo è un'icona, D-27); notionText: la riga a schermo sulla
// scelta e nel Cantario, parola per parola da NARRATIVA §6.3. Nessuna sfumatura tocca la velocità (C1 d).
export const FRAGMENTS = {
  F1: { id: 'F1', title: 'Il rintocco piccolo', notion: 'tutteDebolezze', notionText: 'Vedrai le debolezze di ogni nemico.', nuance: { maxHp: 0.10 } },
  F2: { id: 'F2', title: 'Conto dei passi', notion: 'bersagliAnnunciati', notionText: 'Di ogni colpo annunciato vedrai il bersaglio.', nuance: {} },
  F3: { id: 'F3', title: 'Tavola dei rintocchi', notion: 'vitaBoss', notionText: 'La vita dei boss resterà leggibile, sempre.', nuance: { cadenzaGain: 0.25 } },
  F4: { id: 'F4', title: 'Ninna nanna di vetro', notion: 'indugioPiuUno', notionText: "L'Indugio sposterà una casella in più.", notionValue: 1, nuance: { def: 0.10 } },
  F5: { id: 'F5', title: "Collaudo dell'Unità IX", notion: 'sfiatoRipara', notionText: 'Lo Sfiato riparerà un poco NOVE.', notionValue: 0.25, nuance: { atk: 0.06 } },
  F6: { id: 'F6', title: 'Il turno di guardia', notion: 'contrattaccoForte', notionText: 'Il contrattacco in Egida sarà più forte.', notionValue: 2, nuance: { maxHp: 0.06, def: 0.06 } },
  F7: { id: 'F7', title: 'VII', notion: 'prossimoColpo', notionText: 'Leggerai il prossimo colpo, anche non annunciato.', nuance: { crit: 0.10 } },
};

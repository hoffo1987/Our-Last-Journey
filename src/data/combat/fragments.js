// I sette Frammenti di Memoria (NARRATIVA §5.2).
// Custodito: Nozione attiva + Àncora. Incastonato: «circa un livello» + sfumatura, Nozione spenta.

export const FRAGMENT_IDS = ['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7'];

// Il «livello» comune a ogni incastonatura (moltiplicatori sulle statistiche di base).
export const EMBED_LEVEL = { maxHp: 0.03, atk: 0.03, def: 0.03 };

export const FRAGMENTS = {
  F1: { id: 'F1', title: 'Il rintocco piccolo', notion: 'sordineWeakness', notionText: 'Debolezze delle Sordine visibili', nuance: { maxHp: 0.10 } },
  F2: { id: 'F2', title: 'Conto dei passi', notion: 'extraSlot', notionText: '+1 casella di anteprima della Timeline', nuance: { speed: 1 } },
  F3: { id: 'F3', title: 'Le sette durate', notion: 'bossHp', notionText: 'Vita dei boss leggibile', nuance: { cadenzaGain: 0.25 } },
  F4: { id: 'F4', title: 'Ninna nanna di vetro', notion: 'longBarrier', notionText: 'Le barriere di Lyra durano due turni in più', notionValue: 2, nuance: { def: 0.10 } },
  F5: { id: 'F5', title: "Collaudo dell'Unità IX", notion: 'ventRepair', notionText: 'Lo Sfiato ripara NOVE (25 % della vita)', notionValue: 0.25, nuance: { atk: 0.06 } },
  F6: { id: 'F6', title: 'Il turno di guardia', notion: 'strongCounter', notionText: 'Il contrattacco in Egida è più forte (doppio)', notionValue: 2, nuance: { maxHp: 0.06, def: 0.06 } },
  F7: { id: 'F7', title: 'VII — ………', notion: null, notionText: "Nessuna Nozione: solo un'Àncora", nuance: { crit: 0.10 } },
};

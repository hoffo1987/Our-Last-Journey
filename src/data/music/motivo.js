// GENERATO da tools/audio/motivo.py: non modificare a mano.
// Le prime tre note del leitmotiv: la «ninna nanna di vetro» di Lyra e le tre note delle
// ventole di NOVE durante lo Sfiato. `durata` è in semiminime.

export const TONALITA = "Re minore";
export const BPM = 72;
export const METRO = [3, 4];

export const MOTIVO = Object.freeze([
  Object.freeze({"nome": "E4", "midi": 64, "hz": 329.628, "durata": 1.0}),
  Object.freeze({"nome": "G4", "midi": 67, "hz": 391.995, "durata": 1.0}),
  Object.freeze({"nome": "A4", "midi": 69, "hz": 440.0, "durata": 1.0}),
]);

/** I nomi delle note, nell'ordine in cui il motore li mette nell'evento `sfiato`. */
export const NOTE_MOTIVO = Object.freeze(MOTIVO.map((n) => n.nome));

// Dichiarazioni comuni: le funzioni esterne di STORIA_CONVENZIONI §5 (tabella in
// src/story/commands.js). Lo stato dei Frammenti vive nel gioco; il copione tiene solo
// le variabili di regia.

// NOVE ha già avvisato all'uscita del Ponte (I.12, V.01).
VAR avvisato_ponte = false

// Con esito: la storia si ferma finché la scena non chiama ctx.story.resolve(esito).
EXTERNAL battle(id)
EXTERNAL fragment(id)
EXTERNAL sequence(id)
// Senza attesa: regia e servizi.
EXTERNAL music(cue)
EXTERNAL sfx(id)
EXTERNAL checkpoint(nome)
EXTERNAL camera(preset)
EXTERNAL walk(attore, x, z)
EXTERNAL play(attore, anim)
EXTERNAL fx(id)
EXTERNAL ending(id)
// Domande allo stato del gioco.
EXTERNAL fragment_state(id)
EXTERNAL nove_minutes()

// Copione di prova per e2e/dialogue.mjs (sezione D5): una battuta arriva insieme alle sue scelte,
// e la scelta presa non porta a un'altra battuta: o a un giro di sole ispezioni, o alla fine.
# storia: scelta
# gruppo: prova
# atti: 1
# finali: atto1
# parlante: lyra = Lyra
EXTERNAL ending(id)
EXTERNAL fx(id)
-> inizio
=== inizio ===
Vuoi guardarti intorno? #chi: lyra #beat: P1.01 #cat: obbligatoria
* [Guardiamo #beat: P1.01 #cat: interfaccia] -> giro
* [Basta così #beat: P1.01 #cat: interfaccia] -> fine
= giro
+ [porta #ispezione: porta] -> porta
+ [uscita #ispezione: uscita] -> fine
= porta
La porta è chiusa. #chi: lyra #beat: P1.02 #cat: opzionale
-> giro
= fine
~ fx("buio")
~ ending("atto1")
-> END

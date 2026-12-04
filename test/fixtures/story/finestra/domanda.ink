// Copione di prova per e2e/dialogue.mjs (sezione E): la condizione di una scelta interroga il gioco,
// quindi le scelte arrivano un passo dopo la battuta (STORIA_CONVENZIONI §4). Sono le scelte di
// quella battuta: confermata con «Avanti», la battuta resta sullo schermo sopra di loro.
# storia: domanda
# gruppo: prova
# atti: 1
# finali: atto1
# parlante: lyra = Lyra
EXTERNAL ending(id)
EXTERNAL fragment_state(id)
-> inizio
=== inizio ===
Che cosa fai adesso? #chi: lyra #beat: P1.01 #cat: obbligatoria
* {fragment_state("F1") == "missing"} [Resto qui #beat: P1.01 #cat: interfaccia] -> fine
* [Vado via #beat: P1.01 #cat: interfaccia] -> fine
= fine
~ ending("atto1")
-> END

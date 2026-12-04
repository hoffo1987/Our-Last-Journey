// Copione di prova per e2e/dialogue.mjs (sezione E): le scelte arrivano senza una battuta, e la
// scelta presa porta a un giro di sole ispezioni oppure alla fine. In tutti e due i casi è un
// congedo: la scena riceve onDismiss (STORIA_CONVENZIONI §5).
# storia: senzariga
# gruppo: prova
# atti: 1
# finali: atto1
# parlante: lyra = Lyra
EXTERNAL ending(id)
EXTERNAL fx(id)
-> inizio
=== inizio ===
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

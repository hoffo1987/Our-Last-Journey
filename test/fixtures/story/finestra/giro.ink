// Copione di prova per e2e/dialogue.mjs (sezione D): la storia comincia su un giro di sole
// ispezioni, senza battute, e un'ispezione avvia una battaglia che riporta al giro.
# storia: giro
# gruppo: prova
# atti: 1
# finali: atto1
# parlante: lyra = Lyra
EXTERNAL ending(id)
EXTERNAL battle(id)
EXTERNAL fx(id)
EXTERNAL fragment_state(id)
-> giro
=== giro ===
+ [campana #ispezione: campana] -> campana
+ [porta #ispezione: porta] -> porta
+ [uscita #ispezione: uscita] -> uscita
= campana
~ battle("E1")
-> giro
= porta
La porta è chiusa. #chi: lyra #beat: P1.02 #cat: opzionale
{ fragment_state("F1") != "missing":
    ~ fx("luce")
}
-> giro
= uscita
Penultima riga di prova. #chi: lyra #beat: P1.01 #cat: obbligatoria
Ultima riga di prova. #chi: lyra #beat: P1.01 #cat: obbligatoria
~ fx("buio")
~ ending("atto1")
-> END

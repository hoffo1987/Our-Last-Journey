=== ponte ===
~ checkpoint("ponte:inizio")
~ music("ponte")
~ camera("esplorazione")
Questa è la prima riga di prova. #chi: lyra #beat: P1.01 #cat: obbligatoria
La seconda riga risponde alla prima. #chi: kaelen #beat: P1.01 #cat: obbligatoria
~ walk("kaelen", 2, -1)
~ battle("E1")
-> scheggia

= scheggia
Una scheggia di prova #chi: narratore #beat: P1.01 #cat: obbligatoria #frammento: F1 #titolo
Il testo del Frammento sta in questa riga. #chi: narratore #beat: P1.01 #cat: obbligatoria #frammento: F1
Incastona: il testo brucia. #beat: P1.01 #cat: interfaccia #etichetta: incastona
Custodisci: resta nel Cantario. #beat: P1.01 #cat: interfaccia #etichetta: custodisci
~ temp scelta = fragment("F1")
{ scelta == "kept":
    L'ho tenuto nel Cantario. #chi: lyra #beat: V.01 #cat: variante
- else:
    Il testo è bruciato. #chi: nove #beat: V.01 #cat: variante
}
-> spiazzo

=== spiazzo ===
~ checkpoint("ponte:spiazzo")
Qui si può guardare intorno. #chi: kaelen #beat: P1.01 #cat: obbligatoria
-> giro

= giro
+ [campana #ispezione: campana] -> campana
* [parapetto #ispezione: parapetto] -> parapetto
+ [uscita #ispezione: uscita] -> uscita

= campana
La campana non ha batacchio. #chi: narratore #beat: P1.02 #cat: opzionale
-> giro

= parapetto
Sul parapetto c'è un secondo Frammento. #chi: lyra #beat: P1.02 #cat: opzionale #frammento: F2
~ fragment("F2")
-> giro

= uscita
~ sfx("passi")
-> cattedrale

=== batt_E1 ===
= apertura
Tre passi sono troppi. #chi: kaelen #beat: P1.01 #cat: battaglia
-> DONE

= ritirata
Indietro, adesso. #chi: lyra #beat: P1.01 #cat: battaglia
-> DONE

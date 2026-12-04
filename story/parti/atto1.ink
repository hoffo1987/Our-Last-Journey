// Atto I — Il Ponte delle Campane Sospese (NARRATIVA §8.2, beat I.01–I.12).
//
// Nodi:   ponte (I.01) · ponte.varco (I.02) · scontro (I.03–I.06) · scontro.scheggia (I.07)
//         valle (I.08) · valle.giro · valle.tavola (I.09) · valle.parapetto (I.10)
//         valle.campana (I.11) · sagrato (I.12) · batt_E1 (battute di E1)
// Coordinate di walk(): quelle di src/data/world/ponte.js (x lungo il Ponte, z di traverso).

=== ponte ===
// I.01 · Vespro sul Ponte. Quindici secondi senza testo: le sette campane suonano da sole, la
// fila di gente lascia la capitale con le lampade spente, Kaelen al varco la lascia passare.
~ checkpoint("ponte:inizio")
~ music("ponte")
~ camera("esplorazione")
~ sfx("campana-ponte")
~ sequence("vespro")
-> varco

= varco
// I.02 · Premessa al varco. Lyra arriva da sola: la meta, la posta, il prezzo che crede.
~ walk("lyra", -18, 0.2)
~ camera("primo-piano:lyra")
«Devo essere alla Guglia entro stanotte. L'Ottavo canta appena, e senza Canto la capitale non regge.» #chi: lyra #beat: I.02 #cat: obbligatoria
~ camera("primo-piano:kaelen")
«Il rito che cosa vuole?» #chi: kaelen #beat: I.02 #cat: obbligatoria
~ camera("primo-piano:lyra")
«Memoria. Per questo porto il Cantario: brucerà lui, non noi.» #chi: lyra #beat: I.02 #cat: obbligatoria
~ camera("primo-piano:kaelen")
«Il Ponte è pieno di Sordine. Tre passi dietro di me.» #chi: kaelen #beat: I.02 #cat: obbligatoria
-> scontro

=== scontro ===
// I.03–I.06 · E1, un solo incontro in quattro tempi. battle("E1") si chiama una volta: la scena
// avvia l'incontro e restituisce l'esito quando il Campanaro è Infranto e F1 cade. Lo scontro
// resta aperto: la storia lo riprende qui sotto e lo chiude con sequence("e1_rintocco").
~ checkpoint("ponte:e1")
~ walk("kaelen", -3, 0.1)
~ walk("lyra", -6, 0.1)
~ camera("battaglia")
~ music("battaglia")
~ battle("E1")
-> scheggia

= scheggia
// I.07 · F1 e la prima scelta, dentro lo scontro. Il titolo del Frammento sta nei dati
// (NARRATIVA §6.3): qui c'è il testo, poi le due etichette, che viaggiano con fragment("F1").
// L'etichetta nomina Kaelen, come il campione: se l'Infranto è di un altro eroe la scena
// sostituisce il nome, e per Lyra «Lo» con «La» (stesso numero di parole).
Un campanaro alza un bambino fino alla campana minore. «Suonala per qualcuno.» «Per chi?» Il campanaro non lo sa più. #chi: narratore #beat: I.07 #cat: obbligatoria #frammento: F1
Incastona in Kaelen: il testo brucia. Lo rimette in forze ora. Più forte dal prossimo scontro. #beat: I.07 #cat: interfaccia #etichetta: incastona
Custodisci: resta nel Cantario. Vedrai le debolezze di ogni nemico. Quando la vista si oscura, terrai leggibile una casella. #beat: I.07 #cat: interfaccia #etichetta: custodisci
~ fragment("F1")
// Il resto dello scontro: il Rintocco finale, su tutti, fino alla caduta del Campanaro.
~ sequence("e1_rintocco")
-> valle

=== valle ===
// I.08 · Brenn, mercante di tavole. La bancarella è sotto l'ultima campana, dove è caduto il
// Campanaro: nessun cammino fra lo scontro e Brenn.
~ checkpoint("ponte:brenn")
~ music("ponte")
~ camera("primo-piano:brenn")
«Tavole dei rintocchi, a peso! Nessuno le sa più leggere, ma bruciano bene.» #chi: brenn #beat: I.08 #cat: obbligatoria
«Tre quartieri al buio. Stanotte il freddo ne ha presi undici.» #chi: brenn #beat: I.08 #cat: obbligatoria
«Per questo saliamo.» #chi: lyra #beat: I.08 #cat: obbligatoria
«Tonici. Pagate al ritorno, se vi ricordate.» #chi: brenn #beat: I.08 #cat: obbligatoria
// Brenn porge i due Tonici: la scena li aggiunge al party su questo gesto.
~ play("brenn", "porge")
~ camera("esplorazione")
-> giro

= giro
// Il Ponte dopo lo scontro. Gli id sono quelli di PONTE.interazioni (src/data/world/ponte.js).
* [Brenn, seconda domanda: la tavola #ispezione: brenn] -> tavola
* [Il luccichio sul parapetto #ispezione: parapetto-f2] -> parapetto
+ [La campana senza batacchio #ispezione: campana-senza-batacchio] -> campana
+ [Verso la Cattedrale #ispezione: uscita-cattedrale] -> uscita

= uscita
// I.12, variante V.01: NOVE avvisa una volta sola se manca un Frammento facoltativo del Ponte,
// con il luogo. Si torna camminando, oppure si esce di nuovo. Nessuna scelta di dialogo:
// I.12 dichiara 0 parole d'interfaccia.
{ avvisato_ponte:
    -> sagrato
}
{ fragment_state("F2") != "missing" and fragment_state("F3") != "missing":
    -> sagrato
}
~ avvisato_ponte = true
{ fragment_state("F3") == "missing":
    «Manca un Frammento da Brenn. Torniamo?» #chi: nove #beat: V.01 #cat: variante
}
{ fragment_state("F2") == "missing":
    «Manca un Frammento sul parapetto. Torniamo?» #chi: nove #beat: V.01 #cat: variante
}
-> giro

= tavola
// I.09 · La tavola (facoltativo; F3). Entra nel Cantario con il titolo e le righe di segni:
// la scelta si fa senza poterla leggere.
~ camera("primo-piano:brenn")
«Dammene una, di quelle tavole.» #chi: lyra #beat: I.09 #cat: opzionale
«Sei righe di tacche, ogni riga più corta, e una settima a metà. Chi le incideva sapeva perché.» #chi: brenn #beat: I.09 #cat: opzionale
~ play("brenn", "porge")
~ fragment("F3")
~ camera("esplorazione")
-> giro

= parapetto
// I.10 · Il parapetto (facoltativo; F2). Il testo, la reazione, poi la scelta.
~ camera("primo-piano:nove")
Una Tessitrice attraversa il Ponte contando i passi ad alta voce. Lo fa per la Guardia giovane che l'aspetta alla porta. Lui ride. #chi: narratore #beat: I.10 #cat: opzionale #frammento: F2
«Duecentododici.» #chi: nove #beat: I.10 #cat: opzionale
«Cosa?» #chi: kaelen #beat: I.10 #cat: opzionale
«I passi del Ponte. Li ho contati.» #chi: nove #beat: I.10 #cat: opzionale
~ fragment("F2")
~ camera("esplorazione")
-> giro

= campana
// I.11 · La campana senza batacchio (facoltativo). Torna nel finale B.
~ sfx("campana-ponte")
«Una campana senza batacchio. Suona lo stesso, ogni sera.» #chi: kaelen #beat: I.11 #cat: opzionale
-> giro

=== sagrato ===
// I.12 · Uscita dal Ponte. Cinque secondi senza testo: dal Ponte al sagrato, la Cattedrale
// affiora dal quarzo sotto la Guglia. Qui finisce il copione dell'Atto I.
// L'avviso di NOVE sui Frammenti mancanti (V.01) sta in valle.uscita; gli avvisi del
// montacarichi (II.08) sono la variante V.14, con il copione dell'Atto II.
~ checkpoint("ponte:uscita")
~ camera("esplorazione")
~ sequence("uscita_ponte")
~ ending("atto1")
-> END

=== batt_E1 ===
// Battute di E1: non fermano lo scontro. La scena di battaglia le chiede con
// ctx.story.aside("batt_E1.<occasione>"). Al più 7 parole l'una.

// I.03 · tempo 1, Kaelen solo: il colpo pesante annunciato; il contrattacco dall'Egida.
= t1_annuncio
«Carica. Lo aspetto qui.» #chi: kaelen #beat: I.03 #cat: battaglia
-> DONE

= t1_contrattacco
«Ora rispondo.» #chi: kaelen #beat: I.03 #cat: battaglia
-> DONE

// I.04 · tempo 2, entra Lyra; il cursore su Indugio, con la Sordina che carica.
= t2_ingresso
«Tre passi sono troppi.» #chi: lyra #beat: I.04 #cat: battaglia
-> DONE

= t2_indugio
«Quella carica. Le allungo il filo.» #chi: lyra #beat: I.04 #cat: battaglia
-> DONE

// I.05 · tempo 3, cade NOVE: la caduta, il motivo per cui resta, il calore, chi lo copre,
// lo Sfiato (una nota: la prima della canzone di Lyra).
= t3_caduta
«Dal campanile. Un costrutto.» #chi: kaelen #beat: I.05 #cat: battaglia
-> DONE

= t3_ingresso
«Quella canzone. La seguo.» #chi: nove #beat: I.05 #cat: battaglia
-> DONE

= t3_calore
«Calore al La. Devo sfiatare.» #chi: nove #beat: I.05 #cat: battaglia
-> DONE

= t3_copertura
«Sfiata. Li tengo io.» #chi: kaelen #beat: I.05 #cat: battaglia
-> DONE

= t3_sfiato
«Il ferro fischia.» #chi: kaelen #beat: I.05 #cat: battaglia
«Fischia intonato.» #chi: lyra #beat: I.05 #cat: battaglia
-> DONE

// I.06 · tempo 4, il Campanaro Sordo: i colpi rimbalzano, l'Affondo, la Risonanza che si
// crepa, poi la catena (Lyra sprona NOVE, NOVE scarica nella finestra).
= t4_ingresso
«Quello non ci sente.» #chi: lyra #beat: I.06 #cat: battaglia
-> DONE

= t4_rimbalzo
«Rimbalza. Vado a fondo.» #chi: kaelen #beat: I.06 #cat: battaglia
-> DONE

= t4_crepa
«Si crepa.» #chi: kaelen #beat: I.06 #cat: battaglia
-> DONE

= t4_sprone
«NOVE, tocca a te. Ora.» #chi: lyra #beat: I.06 #cat: battaglia
-> DONE

= t4_scarica
«Finestra aperta. Scarico.» #chi: nove #beat: I.06 #cat: battaglia
-> DONE

// I.07 · sulla scelta di F1: NOVE dice il costo, Lyra il dubbio, Kaelen il tempo.
= f1_scelta
«Ti rimette in piedi. Il testo brucia.» #chi: nove #beat: I.07 #cat: battaglia
«L'ho appena letto.» #chi: lyra #beat: I.07 #cat: battaglia
«Arriva il Rintocco. Decidi.» #chi: kaelen #beat: I.07 #cat: battaglia
-> DONE

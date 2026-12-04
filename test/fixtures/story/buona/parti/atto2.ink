=== cattedrale ===
~ checkpoint("cattedrale")
~ music("")
~ sequence("accordo")
La sala si apre dopo la prova. #chi: narratore #beat: P2.01 #cat: obbligatoria
Ci sediamo un momento. #chi: kaelen #beat: P2.01 #cat: obbligatoria
* [Resta #beat: P2.01 #cat: interfaccia] -> brace
* [Alzati #beat: P2.01 #cat: interfaccia] -> montacarichi

=== brace ===
~ fx("brace:1")
~ play("nove", "sfiato")
Resto volentieri ad ascoltare. #chi: lyra #beat: P2.02 #cat: opzionale
{ fragment_state("F1") != "kept":
    Me l'hai letto tu, sul Ponte. #chi: kaelen #beat: V.02 #cat: variante
}
Quello che uno perde lo tengono gli altri. #chi: lyra #beat: P2.02 #cat: opzionale
~ patto = true
-> montacarichi

=== montacarichi ===
Si sale. #chi: nove #beat: P2.01 #cat: obbligatoria
-> archivio

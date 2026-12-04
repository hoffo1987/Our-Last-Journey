=== archivio ===
~ checkpoint("archivio")
~ camera("battaglia")
~ battle("E4_1")
Il nemico cambia volto. #chi: narratore #beat: P3.02 #cat: obbligatoria
~ battle("E4_2")
-> altare

=== altare ===
Adesso bisogna scegliere. #chi: lyra #beat: P3.04 #cat: obbligatoria
-> scelta

= scelta
+ [Accendere #beat: P3.04 #cat: interfaccia] -> avviso
+ [Spezzare #beat: P3.04 #cat: interfaccia] -> finale_b
+ {patto and trovato("F2")} [Raccontare #beat: P3.04 #cat: interfaccia] -> finale_c
+ {not (patto and trovato("F2"))} [Raccontare: manca qualcosa #spenta #beat: V.03 #cat: variante] -> finale_c

= avviso
Questa scelta cancella i testi di prova. #chi: sistema #beat: P3.05A #cat: interfaccia
+ [Continua #beat: P3.05A #cat: interfaccia] -> finale_a
+ [Torna alla scelta #beat: P3.05A #cat: interfaccia] -> scelta

=== finale_a ===
~ music("mattino")
Si accende tutto e si dimentica. #chi: narratore #beat: P3.05A #cat: obbligatoria
~ ending("A")
-> END

=== finale_b ===
Resta il buio e resta la memoria. #chi: narratore #beat: P3.05B #cat: obbligatoria
~ fx("buio")
~ ending("B")
-> END

=== finale_c ===
~ temp minuti = nove_minutes()
{
- minuti > 120:
    Più di due ore insieme. #chi: nove #beat: V.04 #cat: variante
- minuti > 60:
    Più di un'ora insieme. #chi: nove #beat: V.04 #cat: variante
- else:
    Pochi minuti insieme. #chi: nove #beat: V.04 #cat: variante
}
Lo racconteremo noi. #chi: lyra #beat: P3.05C #cat: obbligatoria
~ ending("C")
-> END

=== batt_E4_1 ===
{ fragment_state("F1") == "kept":
    Ricordo ancora la scheggia. #chi: lyra #beat: P3.01 #cat: battaglia
- else:
    Fa male lo stesso. #chi: lyra #beat: P3.01 #cat: battaglia
}
-> DONE

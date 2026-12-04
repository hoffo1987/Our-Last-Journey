// Copione di prova: sequenze casuali. Con il seme fisso l'estrazione è sempre la stessa.
# storia: caso
# gruppo: prova
# atti: 1
# finali: fine
# parlante: narratore =
EXTERNAL ending(id)
-> giro

=== giro ===
{~uno|due|tre|quattro|cinque|sei} {~uno|due|tre|quattro|cinque|sei} {~uno|due|tre|quattro|cinque|sei} #chi: narratore #beat: P1.01 #cat: obbligatoria
+ [Ancora #beat: P1.01 #cat: interfaccia] -> giro
+ [Basta #beat: P1.01 #cat: interfaccia] -> fine

=== fine ===
~ ending("fine")
Dado tirato: {RANDOM(1, 1000)}. #chi: narratore #beat: P1.01 #cat: obbligatoria
-> END

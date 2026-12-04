# Solaris Fracta — Target numerici (Gate 0)

> Revisione 3 (prima di qualsiasi testo scritto: fissato N3 dal budget della struttura narrativa, come previsto). Revisione 2 (prima di qualsiasi misura: aggiunto C12, allineati T2 e T5 al beat sheet). Bozza del produttore, dichiarata **prima** di avere numeri reali. Ogni riga dice cosa misuriamo, la soglia e **chi o cosa** la verifica (mai "Claude" o "il cliente" da soli). I target si possono cambiare solo con una motivazione scritta qui, non a posteriori per far passare un gate.

Legenda verificatore: **SIM** simulatore headless di combattimento · **INV** test di invarianti (fast-check) · **BOT** bot Playwright sul gioco reale · **INK** checker del grafo narrativo · **MIS** strumento di misura (ffmpeg, Chrome trace, axe-core, `reuse lint`) · **TEL** telemetria dei playtest · **PT** osservazione e questionario dei playtester · **LET** lettore madrelingua esterno.

## 1. Tempo e ritmo

| # | Metrica | Target | Verifica | Gate |
|---|---|---|---|---|
| T1 | Durata della prima partita (mediana) | 15–25 min (bersaglio ~20) | TEL, PT | 5 |
| T2 | Durata per atto (mediana) | I: 5–7 · II: 5–9 · III: 7–9 min (dal beat sheet: percorso minimo ~16 min, completo ~25) | TEL | 5 |
| T3 | Quota del tempo passata a leggere testo obbligatorio | ≤ 40 % | INK (conteggio parole ÷ 180 parole/min) + TEL | 3, 5 |
| T4 | Puzzle della Cattedrale | mediana 2–4 min; nessun tester > 8 min | TEL, PT | 5 |
| T5 | Incontri totali | 5 fissi e visibili (4 obbligatori + 1 opzionale), zero incontri casuali (DECISIONI D-04) | INK/design | 0 |

## 2. Combattimento (prove al Gate 1 sul simulatore, poi sul gioco reale)

| # | Metrica | Target | Verifica | Gate |
|---|---|---|---|---|
| C1 | **La Timeline non mente**: anteprima dei prossimi 8 turni = ordine realmente eseguito | 0 discrepanze su 10.000 battaglie seedate | INV | 1 |
| C2 | Determinismo dell'ordine dei turni | Il caso tocca solo i danni (varianza ±5 %, critici); mai l'ordine né la velocità | INV (stesso seed + stessi input ⇒ stessa partita) | 1 |
| C3 | Boss, politica esperta | vince 85–95 %, con margine HP mediano 20–40 % | SIM | 1 |
| C4 | Boss, politica che ignora Timeline e Break (solo attacco/cura) | perde ≥ 70 % | SIM | 1 |
| C5 | Boss, politica casuale | vince ≤ 5 % | SIM | 1 |
| C6 | Scontri normali, politica greedy | vince ≥ 80 % (accessibili) | SIM | 1 |
| C7 | Valore del Break | riduce la durata degli scontri normali del 25–40 % rispetto a una politica che non lo cerca | SIM | 1 |
| C8 | Durata scontro normale (giocatore umano) | 60–120 s | TEL | 5 |
| C9 | Durata boss (umano, due fasi) | 4–7 min | TEL | 5 |
| C10 | Tentativi per battere il boss | 1–3 (mediana 1–2) | TEL, PT | 5 |
| C12 | Difficoltà percepita: politica esperta «imperfetta» (ε = 0,2 di mosse casuali) come approssimazione del giocatore medio | vince il boss al primo tentativo nel 45–70 % dei casi | SIM | 1 |
| C11 | Ogni meccanica-firma è necessaria | nelle vittorie della politica esperta sul boss, Postura, manipolazione della Timeline e Overclock usati ciascuno in ≥ 90 % delle partite | SIM | 1 |

## 3. Tesi: la memoria come risorsa

| # | Metrica | Target | Verifica | Gate |
|---|---|---|---|---|
| M1 | **Custodire è sostenibile**: politica esperta senza alcun Frammento incastonato | vince il boss ≥ 75 % | SIM | 1 |
| M2 | **Incastonare tenta**: politica esperta con tutti i Frammenti incastonati | +10–15 punti di vittoria o −15/−25 % di durata del boss rispetto a M1 | SIM | 1 |
| M3 | Nessuno dei due finali principali è "quello giusto" | nessuno dei due scelto da tutti e 5 i tester | PT | 5 |
| M4 | Il vero finale è scopribile, non oscuro | ≥ 1 tester su 5 lo ottiene al primo giro; ≥ 3 su 5 capiscono che esiste | PT | 5 |
| M5 | La tesi arriva | ≥ 3 tester su 5 sanno spiegare il dilemma con parole proprie dopo la partita | PT | 5 |

## 4. Narrativa e struttura

| # | Metrica | Target | Verifica | Gate |
|---|---|---|---|---|
| N1 | Raggiungibilità | 100 % dei nodi raggiungibili; 0 vicoli ciechi; tutti e 3 i finali raggiungibili | INK | 3 |
| N2 | Nessun softlock | il bot completa A, B e C da salvataggio vuoto, e riprende da ogni salvataggio automatico | BOT | 4 |
| N3 | Budget parole | obbligatorio ≤ 1.150 (bersaglio ~820); opzionale ≤ 1.100; battute di battaglia ≤ 300, max 7 parole l'una (NARRATIVA §9, ONE_PAGER) | INK | 3 |
| N4 | Qualità della prosa | revisione di un lettore madrelingua senza errori bloccanti | LET | 5 |
| N5 | Originalità | nessun nome, termine, melodia o scena riconoscibile di altri giochi | revisione + LET | 3, 5 |

## 5. Audio

| # | Metrica | Target | Verifica | Gate |
|---|---|---|---|---|
| A1 | Loudness integrata della musica | −16 LUFS ±1 LU per brano | MIS (ffmpeg ebur128) | 2, 4 |
| A2 | True peak (musica e SFX) | ≤ −1 dBTP | MIS | 2, 4 |
| A3 | Loop senza cuciture | nessun salto di campione o di RMS udibile al punto di loop (soglia automatica + ascolto) | MIS + ascolto umano | 2 |
| A4 | Passaggio Fase 1 → Fase 2 | stem allineati sullo stesso orologio entro 10 ms; nessun silenzio | MIS (analisi del render del passaggio) | 2 |
| A5 | Ducking durante la Cadenza Finale | musica −6 dB (±1) per la durata della mossa | MIS | 2 |
| A6 | Peso audio totale | ≤ 15 MB (OGG/Opus 96–128 kbps) | MIS | 4 |

## 6. Tecnica, prestazioni, accessibilità

| # | Metrica | Target | Verifica | Gate |
|---|---|---|---|---|
| P1 | Errori in console / richieste 404 | 0 in tutte le partite del bot | BOT | 4 |
| P2 | Tempo JS del main thread per frame | p95 ≤ 6 ms con CPU throttling 4× | MIS (Chrome trace nel container) | 4 |
| P3 | Frame rate su hardware reale | p95 ≥ 55 fps su un portatile con GPU integrata | TEL (dai dispositivi dei tester) | 5 |
| P4 | Download iniziale fino al titolo | ≤ 8 MB; totale gioco ≤ 25 MB | MIS | 4 |
| P5 | Fotosensibilità | ≤ 3 flash al secondo in ogni VFX (Break, Cadenza Finale, Fase 2); opzione per ridurre flash e scuotimento | MIS (analisi dei frame) | 4 |
| P6 | Contrasto del testo nei menu | ≥ 4,5:1 | MIS (axe-core) | 4 |
| P7 | Controlli | tastiera completa + mouse; audio sbloccato al primo input | BOT | 4 |
| P8 | Salvataggi | schema versionato; caricamento di un salvataggio della versione precedente senza perdita | INV | 2, 4 |

## 7. Licenze e provenienza

| # | Metrica | Target | Verifica | Gate |
|---|---|---|---|---|
| L1 | Ogni file del repo ha licenza e copyright dichiarati | `reuse lint` pulito | MIS | 4 |
| L2 | Ogni asset esterno ha prova di provenienza | HTML della pagina sorgente salvato + sha256 + data + snapshot Wayback se esiste | MIS (script di audit) | 2, 4 |
| L3 | Licenze ammesse | solo CC0, PD, CC-BY, CC-BY-SA (share-alike isolato e dichiarato), OFL, MIT | MIS | 2, 4 |
| L4 | CREDITS generati dai metadati, non scritti a mano | CREDITS.md = output dello script | MIS | 4 |

## Limiti noti della misura

- **Le prestazioni grafiche non si misurano nel container**: Chromium headless qui rende WebGL via software. Nel container misuriamo il costo JS per frame (P2); il frame rate reale (P3) viene dai dispositivi dei playtester tramite telemetria.
- **L'audio non lo valuto io**: posso misurare loudness, picchi e loop, non la bellezza. Ogni scelta musicale passa da un ascolto umano esplicito.
- **Cinque tester sono un segnale, non una statistica**: M3–M5 servono a scoprire problemi grossi, non a dimostrare medie.

# Coda di revisione del cliente

Cose che **solo un essere umano** può decidere o giudicare. Il lavoro non si ferma in attesa: ogni voce dice cosa ho scelto in via provvisoria e cosa cambia se decidi diversamente. Le voci più importanti sono in cima.

## 1. Da ascoltare (circa 20 minuti)

Cartella: `docs/gate0/evidence/musica-librerie/render/`. Ho scelto in via provvisoria **MuseScore General HQ** (MIT) come libreria principale per comporre il leitmotiv e le sue variazioni.

| File | Cosa ascoltare | Se il giudizio è negativo |
|---|---|---|
| `musescoregeneralhq_full.ogg` | L'arpa è credibile o sembra un carillon? Lo swell finale (40–53 s) con coro, ottoni e timpani suona orchestrale o "a fader"? | Si passa all'ibrido VSCO (sotto) per arpa e ottoni |
| `vsco2hybrid_full.ogg` | Confronto A/B con il precedente (stesso MIDI): arpa, archi e ottoni di VSCO 2 CE (CC0) sono migliori? Timpani trasposti "rallentati"? | — |
| `musescoregeneralhq_rollcall.ogg` | Un timbro ogni 3,3 s. **Decisivi: coro (26,7 s), violoncello (10,0 s), chitarra (46,7 s).** | Il coro è il punto debole noto per la Fase 2 di Malakor: piano B in `DECISIONI.md` quando arriva |
| `salamander_piano_variazione.ogg` | Il pianoforte Salamander (CC-BY 3.0) per il tema del falò è realistico? | Si usa il piano di MuseScore General |
| `*_phase1.ogg` + `*_phase2.ogg` | Gli stem separati della Fase 1 e della Fase 2: l'ingresso della Fase 2 a 40 s ha impatto? | — |

**Brani esterni per battaglia ed esplorazione** (cartella `docs/gate0/evidence/musica-brani/`; decisione D-14). Ho scelto in via provvisoria la famiglia **Juhani Junkala, «JRPG Music Pack»** (CC0).

| File | Cosa ascoltare | Se il giudizio è negativo |
|---|---|---|
| `estratti/A-bat.ogg`, `A-esp.ogg`, `A-boss.ogg` | Suonano abbastanza orchestrali? Sembrano una famiglia? La qualità dei campioni regge? | Battaglia ed esplorazione diventano variazioni originali del leitmotiv |
| `loop/A-bat-giunzione.ogg`, `loop/A-boss-giunzione.ogg` | Alla giunzione (6,0 s) si sente un click o un battito saltato? | Micro-crossfade di 5–10 ms |
| `estratti/D-*.ogg` (Kevin MacLeod) | È nettamente più sinfonico di A, tanto da valere il montaggio dei loop? | — |
| Tutti i brani scelti | Ricordano musiche commerciali note? | Si scarta il brano |

**Effetti sonori** (decisione D-15).

| File | Cosa ascoltare | Se il giudizio è negativo |
|---|---|---|
| `docs/gate0/evidence/sfx/proto_frattura.ogg` | Il suono della Risonanza che si infrange: suona come vetro o come metallo o ceramica? L'attacco è secco? La coda è troppo «campana sorda»? | Si ritocca con la sintesi modale (D-15) |

## 2. Da firmare (decisioni di prodotto)

Tutte in `docs/DECISIONI.md`, prese in via provvisoria su tua delega. Il Gate 0 non è approvato: si prosegue in via provvisoria (D-00) finché non firmi.

**Subito, prima di ogni altra firma: D-13, i derivati LPC sono già sul remoto.** Tre derivati LPC (`assets/sprites/lpc/kaelen.png`, `lyra.png`, `nove.png`, licenza CC-BY-SA) sono nel commit 414fd38, che è stato spinto sul repository remoto `origin` il 2026-12-04, prima della tua firma. Se il remoto è pubblico, per quei tre file la licenza è già concessa e non si ritira: se poi decidi contro D-13, si sostituiscono nel gioco ma restano pubblicati. Se è privato, il punto di non ritorno non è ancora passato. Ti chiedo due cose: di dirmi se il remoto è pubblico (io non lo verifico da qui), e di firmare D-13 ora. Fino alla firma il remoto resta privato e non si spingono altri derivati. Costo d'inversione in `DECISIONI.md`, riga D-13.

**Prima di chiudere la verifica del Gate 1 servono le tue firme su queste sette** (in `DECISIONI.md` hanno la colonna del costo d'inversione, che cresce gate dopo gate):

- **D-01 / D-25 — Persistenza e cancellazione vera.** Partita e archivio dei finali sono separati; il finale A cancella i testi del Cantario della partita alla conferma, dopo un unico avviso fuori dalla storia, senza doppia conferma. Specifica: `docs/gate0/PERSISTENZA.md`.
- **D-07 / D-21 — Controcanto e Cadenze.** Il Controcanto è una mossa di squadra in una sola casella dell'Ordito; le Cadenze stanno su un unico framework, al massimo 4 secondi l'una. Budget: circa 5,5 giorni.
- **D-11 — Niente livelli né esperienza:** l'unica crescita di potenza sono i Frammenti incastonati. È già nelle fondamenta del simulatore: invertirla costa 8–12 giorni.
- **D-12 — Ordine dei turni deterministico.** Anche questa è nelle fondamenta: invertirla costa 10–15 giorni.
- **D-22 — Malakor Fase 2** sullo sprite della Fase 1 che si sfoglia, nella stessa arena, con timebox di 3 giorni (la famiglia LPC, D-13, è sopra: da firmare subito).
- **D-17 — Finali.** C resta il vero finale, ma costa qualcosa sullo schermo; A mostra il suo bene prima della scelta; B fa sentire il suo costo. Vedi anche §5.
- **D-29 — Titolo e nomi della direttiva restano.** La critica ha obiezioni e propone alternative: sono in §5, con il mio parere.

**Target allentati dalla revisione 4** (`docs/gate0/TARGET.md` §9): un allentamento vale solo con la tua firma.
- **T2:** il minimo dell'Atto I scende da 5:00 a 4:30. La firma vale anche per due definizioni della misura sui tester: i tentativi persi non contano (la telemetria li toglie), e dalla revisione 5 ogni atto si misura solo sui tester che in quell'atto completano i contenuti facoltativi, perché le bande sono quelle del percorso completo.
- **T5:** gli incontri passano da 5 (uno opzionale) a 4 obbligatori.
- **C3:** il margine di PV minimo scende dal 20 al 15 %, e sparisce il tetto del 95 % di vittorie (in cambio il minimo sale al 97 %).
- **C6:** la politica cieca non deve più vincere l'80 % di ogni scontro; c'è una scala che rende E2 ed E3 più difficili.
- **C8:** E1 ed E3 possono durare più di 120 secondi.
- **M1:** superato dalla revisione 5, che lo porta a 79–85 %: rispetto alla revisione 3 (≥ 75 %) ora stringe, e la firma non serve più.

**Target cambiati dalla revisione 5** (`docs/gate0/TARGET.md` §9.2). Sono quattro le righe che chiedono la tua firma; le altre stringono o precisano.
- **M2 (b), allentamento.** La condizione passa da «con tutto incastonato il boss dura il 15–25 % in meno» a «la Fase 1 dura il 15–30 % in meno»: banda più larga, misurata sulla sola fase in cui gli incastoni aiutano. Nella revisione 4 era registrata come «stringe»: era un errore di classificazione.
- **C12, misura cambiata.** Il proxy di difficoltà non usa più la politica esperta con il 20 % di mosse casuali, ma una politica «media» (guarda una mossa avanti e legge solo le prime tre caselle dell'Ordito): sbaglia come sbaglia un giocatore, non a caso. Al Gate 1b si misurano tutte e due sugli stessi semi e si riportano entrambe.
- **C3, riserva al 95 %: firma prima del congelamento delle politiche (Gate 1b).** Con C3 ≥ 97 %, M1 ≥ 79 % e un tetto di 6 punti per Frammento (M7), i tre Frammenti della ricetta bastano appena: 97 − 79 = 18 = 3 × 6, margine zero (conto in TARGET §0). Ti chiedo di autorizzare ora la soglia di riserva ≥ 95 %, da usare solo se la misura cade fra 95 e 97 %; altrimenti l'unica via sarebbe allentare dopo la misura, che la regola dei cambiamenti vieta di fare in silenzio. **Il mio parere:** firmarla.
- **N3, riga 4 (testo d'interfaccia): decisione entro il Gate 3.** Il tetto è 400 parole. Contato tutto il testo d'interfaccia della build di gioco (inventario in `docs/gate0/interfaccia.json`, Lessico, tabella dei kit, righe delle Nozioni, interfaccia bloccante), `beats.py` oggi stima circa 570 parole (il valore aggiornato è nel blocco generato del one-pager). Due strade: alzare il tetto a 600 con la tua firma, oppure togliere circa 170 parole, mostrando gli effetti delle azioni con sole icone (proposta della narrativa, NARRATIVA §14, punto 19) e accorciando ancora il Lessico, già ridotto a una riga per voce. **Il mio parere:** 600. Lessico e kit si leggono a richiesta e non fermano il gioco; le icone da sole tolgono proprio le spiegazioni che chiede chi gioca per la prima volta.

**La leva dei tempi: ti chiedo di sceglierla ora** (D-10, D-32). Ai centri delle bande di TARGET il percorso completo con una sconfitta sul boss sta sotto 25:00 di pochi secondi (15 al momento di questa revisione; i valori aggiornati sono nel blocco generato del one-pager). Lo scenario prudente che `beats.py` pubblica accanto (lettura a 150 parole al minuto invece di 180, un ritorno indietro quando NOVE avvisa, una sosta davanti all'Archivio) supera 25:00 di circa un minuto e mezzo, e di circa tre minuti e mezzo se si aggiunge una sconfitta in E3. Le leve strutturali sono tre:
1. **il tetto di 25:00 riferito al percorso senza sconfitte** (oggi poco meno di 22 minuti, con circa tre minuti di margine); la sconfitta resta coperta da T6, che riporta al comando in 10 secondi senza dialoghi ripetuti. È un allentamento di T1 e vuole la tua firma;
2. una Fase 2 più corta di 2:45, contro la banda di C9 e D-20;
3. le decisioni sui Frammenti contate meno di 15 secondi, cioè etichette più corte proprio dove il giocatore deve capire che cosa perde.

**Il mio parere:** la prima. La direttiva chiede 15–25 minuti per una storia «ad alta rigiocabilità», e una prima partita con una sconfitta e una lettura lenta resta comunque intorno ai 25 minuti. Se non la firmi, vale la regola già scritta in D-10: al Gate 2b la telemetria misura lettura, E1, puzzle e sconfitte, `beats.py` ricalcola lo scenario, e se resta sopra 25:00 la narrativa taglia fino a 90 parole obbligatorie (circa 30 secondi) prima del Gate 3; oltre quel taglio ti richiedo la scelta fra le tre leve, con i numeri misurati.

**Deviazioni dalla direttiva, da confermare.** La direttiva descrive alcune cose che la revisione ha cambiato. Ciascuna ha un motivo e un costo per tornare indietro; finché non decidi, restano come sono.

| La direttiva dice | Che cosa abbiamo fatto | Perché | Costo d'inversione |
|---|---|---|---|
| Lyra «tesse barriere d'Aether» | Lyra non ha barriere; protegge solo Kaelen, con l'Egida (NARRATIVA §5.8) | duplicavano l'Egida e davano a Lyra troppe leve accanto all'Ordito, alle cure e agli elementi (desi-5) | prima del Gate 1b: solo documenti; dopo: 2–3 giorni (abilità nel motore, C3–C7 e M8 da rimisurare) |
| La postura d'attacco di Kaelen «applica vulnerabilità elementale» | l'Affondo intacca la Risonanza; le debolezze agli elementi sono dei nemici e le sfrutta NOVE; lo stato «Incrinato» del motore esce (PIANO_1B 1b-12) | due modi di aumentare il danno sullo stesso bersaglio rendevano illeggibile chi sfrutta che cosa; la Risonanza è la meccanica-firma di Kaelen, e C11 la misura | prima del Gate 1b: solo documenti; dopo: 1,5–2 giorni più le misure |
| «Almeno 2» tecniche combinate a coppie | una sola mossa di squadra, il Controcanto a tre, in una casella dell'Ordito (D-21) | è la terza risposta all'Eclissi e la promessa del finale C; una seconda tecnica raddoppia animazioni, VFX e bilanciamento | 3–4 giorni per una seconda tecnica, più le misure |
| Fase 2 di Malakor «con cambio arena» | stessa arena, con il cielo che si apre; stesso sprite che si sfoglia (D-22) | una seconda arena e un secondo battler costavano 5–8 giorni senza un artista; la continuità fa leggere la Fase 2 come la stessa persona | 3–5 giorni per una seconda arena |
| Ritratti dei personaggi nei dialoghi | nessun ritratto | i ritratti disponibili sono in stile anime e stonano con la famiglia LPC; con D-20 l'Eclissi agisce su nome, sagoma ed etichette, non sul ritratto | 3–5 giorni (stima del REPORT visivo) |
| Un «Codex/Bestiario» | Lessico di 20 termini e Cantario; nessun bestiario separato | quattro tipi di nemici, e le debolezze si leggono in battaglia (pilastro «Brevità densa») | 1–2 giorni per una pagina di bestiario |

La fanfara della vittoria e il tema dei titoli di coda, che la direttiva chiede, mancavano dall'inventario: sono stati aggiunti (one-pager, «Inventario dei contenuti»), non sono una deviazione.

**Da confermare, senza scadenza al Gate 1:**
- **D-18, applicata in modo stretto (desi-1).** La scelta su un Frammento si fa solo quando lo si trova: «Incastona» o «Custodisci». Dopo, un Frammento custodito si può bruciare solo in battaglia, con la Vampata; il Cantario non ha un comando per incastonare. Così né la scelta né il rinvio sono gratuiti. Se preferisci poter incastonare dal menu in ogni punto di salvataggio, si aggiunge una domanda esplicita prima di E2, E3 ed E4 (circa 15 secondi in più sul percorso, cioè tutto il margine di oggi) e si rimisurano M6 e M7.
- **D-06 — Il vero finale non è un trionfo** (la città non torna in alto; resta l'obiezione dell'amnistia). Malakor sopravvive svuotato.
- **D-02 / D-03 / D-27 — Nomi a schermo:** «Dual Tech» → Controcanto, stato di «Break» → Infranto, postura di Kaelen → Affondo, Timeline → Ordito, Overclock → Fuorigiri, il puzzle → Accordo dei colori; al massimo 20 termini a schermo. «Magitek» diventa «cantomeccanica» solo nei documenti: a schermo NOVE è «un costrutto».
- **D-09 rivista e il Cantario come offerta** (NARRATIVA §2 e §14, punto 2). La regola dell'oblio «ciò che è già stato dimenticato non brucia due volte» contraddiceva i Frammenti; la narrativa la sostituisce con «ciò che è chiuso in una cosa sola non brucia», che spiega perché i Frammenti esistono, perché NOVE ricorda nel finale A e perché Malakor è esente. Nuova anche la premessa: Lyra crede che il rito bruci soltanto il Cantario, e scopre da Malakor che vuole tutta la memoria della città. Se non confermi, si torna alla regola originale, e premessa, F7 e confronto vanno riscritti prima del Gate 3. Da confermare insieme: l'aggiunta della regola 4 (NARRATIVA §14, punto 18). Quando la memoria comune non basta, il Cristallo prende una persona che tutti ricordano; muore chi fa da combustibile, non chi tesse; alla settima Neve fu tutte e due le cose, per scelta. Senza questa aggiunta la morte di Neve va spiegata in un altro modo prima del Gate 3.
- **La terza rottura con *Final Fantasy X*** (D-28; NARRATIVA §5.2 e §14, punto 3). «Niente pellegrinaggio, niente guardia giurata» cambia il desiderio di Kaelen e il senso del patto; resta il custode sul luogo del rito. Se vuoi una rottura anche lì, la più economica secondo la narrativa è trovare Malakor nell'Archivio e non all'altare.
- **Quanto testo** (D-32). I vincoli di tempo lasciano circa 730 parole lette sul percorso completo, contro le 1.000–1.200 stimate nel brief: le obiezioni di produzione e narrativa sono nei due registri di `docs/gate0/revisione/`. Il testo è già stato accorciato fino a starci. Se ne vuoi di più, servono le stesse leve della scelta sui tempi qui sopra: con la prima, il margine sul percorso senza sconfitte lascerebbe spazio a qualche centinaio di parole, ma lo scenario prudente sfora già oggi, quindi non lo raccomando prima della misura del Gate 2b.
- **La banda della Fase 2 in C9** (D-20: 2:30–3:00). Trenta secondi per una mediana misurata su 5 tester: il target può fallire per puro rumore. È scritto com'è; allargarlo (per esempio a 2:15–3:15) è un allentamento e richiede la tua firma.
- **D-15 / D-16 — Licenze più strette della ricognizione:** niente SFX in share-alike, niente SSE Library, niente OGA-BY. Si perde un po' di materiale, ma ogni file del gioco ha una catena dei diritti documentata.

## 3. Da guardare

Decisione D-13: famiglia **LPC** (Liberated Pixel Cup), ricolorata sulla palette del gioco. Il look che cerchiamo è un **diorama di sprite in pixel con luce volumetrica e profondità di campo**.

| File | Cosa guardare | Se il giudizio è negativo |
|---|---|---|
| `docs/gate0/evidence/visivo/contact_sheet_lpc.png` | Le proporzioni «chibi» (testa grande) reggono il nostro diorama? I nemici in battaglia, che hanno un tratto più spesso, stonano accanto agli eroi? | Si passa ai battler ridisegnati a scala unica |
| `docs/gate0/evidence/visivo/palette_remap_prima_dopo.png` | Una palette di 42 colori (cobalto, oro antico, turchese, cremisi, neutri). Nella riga del robot, la ricolorazione a rampe (ultima colonna) unifica? | Si cambia la palette master |
| `docs/gate0/evidence/visivo/contact_sheet_gothicvania.png`, `contact_sheet_calciumtrice.png` | Le due famiglie scartate: preferiresti una di queste? | Si rifà la ricognizione su quella famiglia |

**Il mio parere da produttore**, che non sostituisce il tuo:
- la ricolorazione a rampe funziona (il robot diventa davvero «nostro»);
- il remap semplice no: la lama di Kaelen vira al bronzo;
- Malakor composto con pezzi esistenti sembra un monaco in miniatura, quindi la Fase 1 va ridisegnata; la Fase 2 nasce dallo stesso sprite che si sfoglia (D-22);
- i ritratti disponibili sono in stile anime e non li userò; con l'Eclissi che agisce su nome, sagoma ed etichette (D-20) non servono.

Il giudizio sul contact sheet di NOVE accanto a Kaelen e Lyra, al Gate 2a, lo danno tre persone esterne (una con esperienza di pixel art), non tu da solo né io: è la regola del verificatore di `TARGET.md`.

## 4. Da fare con altre persone (non posso farlo io)

Date proposte nel Piano del one-pager (`docs/gate0/ONE_PAGER.md`), da confermare.

- **Gate 2a:** tre persone esterne giudicano il contact sheet di NOVE; tre ascoltatori esterni fanno il confronto A/B alla cieca sul coro della Fase 2.
- **Gate 2b:** tre playtester esterni giocano la vertical slice, che ora attraversa la tesi: E1 con F1, E2 con l'Ordito oscurato, Malakor ridotto con l'Eclissi, scelta all'altare con la cancellazione vera. Più il grey-box del puzzle.
- **Gate 3:** un lettore madrelingua per una prima lettura; due revisori dell'originalità con la checklist di N5.
- **Gate 4:** una persona con il dispositivo di riferimento R1 per la misura del frame rate (P3).
- **Gate 5:** 5 playtester ciechi (non quelli del Gate 2), due valutatori indipendenti per la rubrica di M5, il lettore madrelingua per N4.

## 5. Obiezioni della critica sui vincoli della direttiva

La critica interna ha sollevato tre obiezioni su punti che la direttiva fissa. Non le ho applicate (D-29): te le giro con le alternative e il mio parere. Decidi tu.

**Il titolo «Solaris Fracta» (orig-20).** *Solaris* è il romanzo di Lem (e i film di Tarkovskij e Soderbergh), con una memoria che prende corpo come NOVE: somiglianza tematica media. Solaris è anche la città sospesa di *Xenogears*, e noi abbiamo isole sospese: somiglianza alta sul nome. In più il latino è scorretto: «solaris» è un aggettivo; «il Sole spezzato» sarebbe «Sol Fractus».

| Alternativa | Pro | Contro | Costo |
|---|---|---|---|
| Tenere *Solaris Fracta*, con il sottotitolo *L'Elegia dell'Ottavo Cristallo* (com'è oggi nel README) | rispetta la direttiva | le due somiglianze restano; il latino resta scorretto | verifica dei marchi prima del Gate 2b |
| *L'Elegia dell'Ottavo Cristallo* come titolo; *Solaris Fracta* come nome di lavoro | nessuna collisione nota; dice la tesi | si perde il titolo della direttiva | 0,5–1 giorno (schermata del titolo, documenti, manifesto) |
| Un latino corretto: *Sol Fractus* o *Lux Fracta* | tiene il suono latino | va comunque verificato nei registri dei marchi; il gioco di parole con il Sole si perde con *Lux* | 0,5–1 giorno più la verifica |

**Il mio parere:** *L'Elegia dell'Ottavo Cristallo* come titolo a schermo. Se preferisci tenere *Solaris Fracta*, facciamo comunque la verifica dei marchi prima del Gate 2b.

**I nomi (orig-21).** Kaelen, Lyra e Aethel suonano come fantasy di serie. Lyra è la protagonista di *Pokémon HeartGold e SoulSilver* e di Pullman. Malakor è omofono di Malachor, il pianeta di *Star Wars: Knights of the Old Republic II*. I registri sono misti (anglosassone, latino, italiano). La critica propone una regola onomastica «liturgico-artigiana» (sul modello di Brenn) e, per Malakor, un nome tratto dalle sue abilità, come «Mastro Chiosa».

| Alternativa | Costo |
|---|---|
| Tenere tutti i nomi della direttiva | nessuno |
| Cambiare solo Malakor (per esempio «Mastro Chiosa» o «il Glossatore») | 0,5 giorni nei dati prima del Gate 3; 1–2 giorni dopo, con la rilettura |
| Cambiare anche Kaelen e Lyra con la regola onomastica | 1 giorno prima del Gate 3; 2–3 giorni dopo |

**Il mio parere:** tenere i nomi. L'unica collisione forte è Malakor/Malachor; se vuoi ridurre il rischio, cambia solo quello, e fallo prima del Gate 3. I nomi che inventiamo noi (luoghi minori, PNG) seguono comunque la regola onomastica della narrativa, con un'eccezione dichiarata: «Brenn» è un suono, non una parola, scelto perché breve e senza omonimi noti. Se preferisci la regola senza eccezioni, il nome pronto è «il Rigattiere» (NARRATIVA §14, punto 20); costa mezz'ora prima del Gate 3.

**«C è il finale giusto» (gioc-1).** Da giocatore, la critica vede C come «quello giusto» (più fatica, sempre visibile in grigio, i tre restano insieme) e A come una punizione. Propone che nessun finale sia giusto e che al massimo 2 tester su 5 rispondano «sì, il terzo» alla domanda «c'era un finale giusto?». La direttiva però chiama C «vero finale segreto». **Come l'abbiamo trattata (D-17):** C costa qualcosa sullo schermo e su un volto noto; A mostra prima della scelta il suo bene (gente della capitale che soffre adesso); B fa sentire il suo costo con 30–40 secondi giocabili di discesa al buio; il pilastro diventa «fra accendere e spezzare non c'è una risposta giusta; la terza via esiste, ma costa», e M3 misura proprio questo. **Che cosa non abbiamo adottato:** il tetto di 2 su 5 per «sì, il terzo», perché contraddice la direttiva.

**Il mio parere:** tenere la direttiva così com'è. Se invece vuoi che C sia «un terzo finale» e non «il vero finale», si toglie la parola dai documenti e si aggiunge il tetto a M3: costa mezza giornata.

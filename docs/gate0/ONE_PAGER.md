# Solaris Fracta — One-pager di design (Gate 0)

> Documento di sintesi. Il dettaglio sta in quattro file: [`NARRATIVA_STRUTTURA.md`](NARRATIVA_STRUTTURA.md) (storia, finali, sistema della memoria), [`TARGET.md`](TARGET.md) (numeri e verificatori), [`../DECISIONI.md`](../DECISIONI.md) (decisioni provvisorie) e [`evidence/`](evidence/) (ricognizione degli asset con prove misurate). Stato: approvato in via provvisoria su delega del cliente (D-00); le voci che richiedono un giudizio umano sono in [`../REVISIONE_CLIENTE.md`](../REVISIONE_CLIENTE.md).

## In una frase

Un JRPG da browser di venti minuti in cui **la memoria è la risorsa**. Per vincere puoi bruciare ciò che hai trovato, e alla fine scegli se farlo a un'intera città dopo averlo già fatto con le tue mani.

## Cosa deve restare al giocatore

Dopo la partita il giocatore sa dire con parole proprie perché ha scelto quel finale, e sa che gli è costato qualcosa che aveva visto e letto. L'obiettivo non è «ho battuto il boss» ma «ho deciso che cosa valeva la pena ricordare». Lo misurano i target M3–M5.

## Pilastri

| Pilastro | Che cosa significa in pratica | Che cosa esclude |
|---|---|---|
| **La memoria è la posta** | I sette Frammenti si possono custodire (danno informazione e un'Àncora contro l'Eclissi) o incastonare (danno potenza e si perdono). Il finale A cancella davvero il Cantario dal salvataggio (D-01). | Valute e progressioni parallele che la rendano irrilevante: niente esperienza né livelli (D-11) |
| **Il tempo si vede** | La Timeline mostra gli 8 turni successivi e non mente mai (C1, D-12). Ogni decisione tattica è una decisione sull'ordine dei turni. | L'ordine dei turni affidato al caso; gli incontri casuali |
| **Brevità densa** | 15–25 minuti, 5 incontri, circa 820 parole obbligatorie. Ogni scena introduce o mette alla prova una cosa sola. | Sistemi «da gioco lungo»: Materia, equipaggiamento, mercanti, bestiario separato |
| **Un'unica voce** | Una famiglia di sprite su una palette, un leitmotiv in Re minore, un lessico di 15 termini. | Asset assemblati da famiglie che non si parlano |

## La tesi, vissuta con le mani

Il dilemma finale è accendere l'Ottavo Cristallo bruciando i ricordi della capitale (A), spezzarlo e restare al buio (B), oppure raccontare (C). Il giocatore lo ha già vissuto in piccolo **sette volte**: ogni Frammento incastonato è una piccola Accensione.

Nella Fase 2 Malakor scatena l'**Eclissi di Memoria**, che toglie informazione e mai comandi:
1. le icone della Timeline diventano sagome;
2. spariscono i nomi delle abilità e i punti vita;
3. un eroe viene cancellato finché un compagno non lo chiama.

Le tre risposte anticipano i tre finali:
- le Àncore dei ricordi custoditi (B);
- la Vampata, cioè incastonare in emergenza (A);
- il Controcanto sbloccato al falò (C).

## MDA

| Estetica cercata | Dinamica che la produce | Meccanica |
|---|---|---|
| **Sfida** lucida, «ho capito il sistema» | Pianificare sull'anteprima; aprire la Risonanza e colpire durante l'Infranto | Timeline deterministica; Risonanza e Infranto; posture di Kaelen; manipolazione della Timeline di Lyra; Overclock di NOVE |
| **Dilemma**, il peso di una scelta | Custodire o incastonare, a ogni Frammento e sotto pressione nella Fase 2 | 7 Frammenti; Nozione e Àncora contro potenza permanente; Vampata |
| **Narrazione** che si scopre giocando | Il sospetto su NOVE cresce dagli indizi; il Cantario cambia | Note di ventola, lapsus di Lyra al falò, Cantario come salvataggio leggibile |
| **Compagnia** | Proteggere il più forte, che è anche il più fragile | Sfiato forzato di NOVE sopra l'80 %; Egida per coprirlo; Controcanto a tre |

## Struttura

Tre atti, cinque incontri fissi e visibili:
- **Atto I:** tutorial in quattro tempi (1:10–3:30), poi uno scontro di verifica (5:50);
- **Atto II:** uno scontro breve (8:10, D-04) e il Corista opzionale (11:50);
- **Atto III:** Malakor, in due fasi.

![Curva d'intensità: tre picchi crescenti e tre valli sempre più profonde](curva_intensita.svg)

Vista tabellare della curva (percorso completo, intensità 1–10; *corsivo* = opzionale):

| Min | Beat | Int. |
|---|---|---|
| 0:00 | Ponte al vespro, venti secondi senza testo | 2 |
| 1:10 | Primo scontro: Kaelen da solo, Egida e contrattacco | 4 |
| 1:50 | Entra Lyra, compare la Timeline | 5 |
| 2:40 | **NOVE cade dal campanile**: il più forte è da proteggere | 7 |
| 3:30 | Il Campanaro Sordo: le tre meccaniche in catena | 6 |
| 4:15 | **F1, la prima scelta**: incastonare o custodire | 3 |
| 5:50 | Scontro di verifica dell'Atto I | 5 |
| 8:10 | Scontro breve con Sordine di cristallo che assorbono un elemento (D-04) | 5 |
| 9:00 | **Il puzzle della navata** | 6 |
| 11:50 | *Il Corista, guardiano della cappella (F5)* | 6 |
| 13:00 | ***Il falò**: tre confidenze, il patto, il Controcanto* | 2 |
| 16:30 | L'Archivio dei titoli bruciati (F7) | 6 |
| 18:40 | Malakor, Fase 1: punisce chi si ripete | 8 |
| 21:20 | **Fase 2: l'Eclissi** | 10 |
| 23:10 | **«Con chi stavo parlando?»** | 3 |
| 23:30 | **La scelta**, senza timer e senza musica | 8 |
| 25:00 | Il titolo, mutato | 1 |

## Perimetro

**Dentro:**
- tre eroi, ciascuno con una meccanica-firma;
- un boss in due fasi;
- sette Frammenti, un puzzle, un falò;
- tre finali e un salvataggio che è anche un oggetto narrativo (il Cantario);
- al massimo 2 consumabili.

**Fuori, per scelta:**
- incontri casuali, esperienza e livelli;
- equipaggiamento, mercanti, bestiario separato, sistemi di Materia;
- una seconda Sinergia;
- più slot di salvataggio.

**Se il tempo sfora** (D-10), si taglia in quest'ordine:
1. lo scontro della cappella (F5 diventa un'ispezione);
2. le note sui nemici;
3. le ispezioni.

**Budget di parole (fissa N3):**
- obbligatorio: bersaglio circa 820 parole, tetto 1.150 (il 40 % di un percorso minimo di 16 minuti);
- opzionale: tetto 1.100;
- battute di battaglia: tetto 300, al massimo 7 parole ciascuna.

## I target che decidono se abbiamo fatto bene

Elenco completo, con soglie e verificatori, in `TARGET.md`. Questi sei sono quelli senza cui il gioco non ha senso:

| # | Domanda | Chi risponde |
|---|---|---|
| C1 | La Timeline non mente mai? | Test di invarianti su 10.000 battaglie |
| C3/C4 | Il boss premia chi usa il sistema e punisce chi lo ignora? | Simulatore: politica esperta 85–95 %, politica cieca ≤ 30 % |
| M1/M2 | Custodire è sostenibile e incastonare tenta davvero? | Simulatore |
| T1 | La partita dura 15–25 minuti? | Telemetria dei playtest |
| M3 | Nessun finale è «quello giusto»? | 5 playtester |
| M5 | La tesi arriva? | 5 playtester, con parole loro |

## Direzione degli asset

Dalla ricognizione con prove misurate; i dettagli sono nei REPORT.md di `evidence/`.

- **Visivo (D-13):**
  - famiglia LPC, ricolorata a rampe per materiale su una palette master di 42 colori più grigi acciaio;
  - diorama three.js con profondità di campo, bloom e LUT per atto;
  - Malakor Fase 2 come entità di luce e shader;
  - icone da game-icons.net.
- **Musica (D-14):**
  - leitmotiv originale in Re minore, reso con MuseScore General HQ, più il pianoforte Salamander per il falò;
  - battaglia ed esplorazione dal «JRPG Music Pack» di Junkala (CC0), se l'ascolto lo conferma;
  - loudness −16 LUFS, true peak ≤ −1 dBTP.
- **Effetti sonori (D-15):** sintesi modale nostra per cristallo, campane, carillon e servo, con strati registrati CC0/CC-BY.
- **Licenze (D-16):** CC0, PD, CC-BY, CC-BY-SA isolata, OFL, MIT. Crediti generati dai metadati.
- **Caratteri:** Cinzel per i titoli, Cormorant Garamond per la prosa, Barlow Semi Condensed per l'interfaccia. Licenza OFL da verificare al Gate 2.

## Rischi principali

| Rischio | Effetto se accade | Mitigazione | Si chiude al |
|---|---|---|---|
| Il boss è risolvibile senza le meccaniche-firma | La tesi tattica crolla | Target C4 e C11 sul simulatore prima di scrivere una riga di UI | Gate 1 |
| La Vampata rende banale la Fase 2 | Incastonare diventa la scelta ovvia | Target C3 e M2 anche con la Vampata (D-08) | Gate 1 |
| Gli sprite LPC non reggono il look HD-2D | Effetto «gioco da tile» invece di diorama | Prototipo reale nel diorama; giudizio del cliente sui contact sheet | Gate 2 |
| La lettura supera il tetto | Il gioco diventa una visual novel | Checker sul conteggio parole (N3, T3) | Gate 3 |
| Il finale C resta oscuro | Il vero finale non lo vede nessuno | Terza opzione sempre visibile all'altare, in grigio, con l'indicazione di cosa manca (D-05) | Gate 5 |
| Il coro GM della Fase 2 suona finto | Il climax perde forza | Ottoni e campane in primo piano; ascolto del cliente | Gate 2 |

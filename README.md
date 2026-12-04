# Solaris Fracta — L'Elegia dell'Ottavo Cristallo

RPG one-shot per browser (15–25 minuti), mondo originale, ispirato al linguaggio dei JRPG classici. Il look è un diorama di sprite in pixel con luce volumetrica e profondità di campo.

Il progetto avanza per **gate**: non si passa al successivo senza una prova prodotta da qualcosa di esterno (simulatore, test, strumento di misura, playtester).

| Gate | Contenuto | Stato |
|---|---|---|
| 0 | One-pager di design, target numerici, decisioni, persistenza, beat sheet, ricognizione degli asset | in revisione dopo la critica |
| 1 | Core di combattimento headless + simulatore + invarianti | consegnato, verifica e correzione in corso |
| 1b | Modifiche al motore e al simulatore richieste dalla revisione del Gate 0 ([`docs/gate1/PIANO_1B.md`](docs/gate1/PIANO_1B.md)) | da fare |
| 2 | Vertical slice: titolo → E1 con F1 dentro lo scontro → E2 con l'Ordito oscurato → Malakor ridotto, con l'Eclissi → scelta all'altare con la cancellazione vera | fase 1 consegnata (pagina, titolo, impostazioni); 2a (sprite, renderer, audio) in corso; 2b (storia, interfaccia di battaglia, esplorazione, salvataggi v2) da fare |
| 3 | Atti II–III, puzzle, falò, boss, finali | — |
| 4 | Integrazione e audit automatici | — |
| 5 | Playtest cieco | — |

Documenti del Gate 0: [`docs/gate0/`](docs/gate0/). Piano dei gate con date proposte: [`docs/gate0/ONE_PAGER.md`](docs/gate0/ONE_PAGER.md), sezione «Piano».

Strumento del beat sheet (Python 3, solo libreria standard):

```
python3 -I tools/gate0/beats.py                  # valida, controlla, scrive curva (docs/gate0/curva_intensita.svg) e tabella nel one-pager
python3 -I tools/gate0/beats.py --solo-controlli # valida e controlla, senza scrivere
```

Esce con codice 1 se lo schema non è valido o se un controllo fallisce.

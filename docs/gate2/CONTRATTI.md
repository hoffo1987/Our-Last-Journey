# Gate 2 — Contratti fra i moduli

> Scritto dal produttore prima della fase 2, perché renderer, audio, storia e interfaccia di battaglia si costruiscono in parallelo. Un modulo può aggiungere eventi o metodi; non può cambiare quelli qui sotto senza aggiornare questo file nello stesso commit.

## 0. Principi

1. **Il bus è l'unico canale fra sistemi.** La battaglia non chiama l'audio: emette `combat:damage`, e l'audio decide che suono fare. Un modulo che manca, o che fallisce, non blocca il gioco (il bus isola gli errori, `src/core/bus.js`).
2. **Il motore di combattimento è la verità** (`src/combat/index.js`, specifica in `docs/gate1/COMBAT_SPEC.md`). L'interfaccia mostra nomi, numeri e Timeline **solo** da `observe()` e `observePreview()`, mai dagli eventi grezzi (COMBAT_SPEC §11): durante l'Eclissi gli eventi contengono informazioni che il giocatore non deve vedere.
3. **Ogni modulo si installa** con una funzione `install(ctx)` registrata in `src/scenes/index.js` (`INSTALLERS`) e mette la propria interfaccia in `ctx.<nome>`. Il contesto è descritto in `src/main.js`.
4. **Niente DOM nei moduli logici.** Storia (adattatore), audio (grafo) e renderer si possono provare senza interfaccia; il DOM sta in `src/ui/` e nelle scene.
5. **Impostazioni** (`ctx.settings`, evento `settings:changed`): `musicVolume`, `sfxVolume`, `reduceFlash`, `reduceMotion`, `textSpeed`. Ogni modulo le rispetta (P5).

## 1. Eventi del bus

| Evento | Carico | Chi emette | Chi ascolta |
|---|---|---|---|
| `input:first` | `{}` | input | audio (sblocca l'AudioContext) |
| `settings:changed` | impostazioni | main | tutti |
| `scene:enter` / `scene:leave` | `{ id, from }` / `{ from, to }` | gestore scene | audio, renderer, telemetria |
| `frame` | `{ alpha }` | ciclo | renderer (disegno) |
| `music:play` | `{ cue, fadeMs? = 1200 }` | scene, storia | audio |
| `music:stop` | `{ fadeMs? = 1200 }` | scene, storia | audio |
| `music:layer` | `{ layer, on, rampMs? = 2000 }` | battaglia (Fase 2) | audio |
| `music:duck` | `{ db = -6, ms }` | battaglia (Cadenza Finale, A5) | audio |
| `sfx` | `{ id, pan? ∈ [-1,1], gain? = 1 }` | interfaccia, battaglia, mondo | audio |
| `combat:<tipo>` | l'evento del motore, invariato | scena di battaglia, **durante la riproduzione** (sincronizzato con l'animazione, non quando il motore lo produce) | audio, renderer |
| `story:line` | `{ speaker, text, tags }` | adattatore della storia | interfaccia del dialogo, telemetria |
| `story:choice` | `{ choices: [{ index, text }] }` | adattatore della storia | interfaccia del dialogo |
| `story:command` | `{ name, args }` | adattatore della storia (funzioni esterne di Ink) | scena «gioco» |
| `world:interact` | `{ id }` | scena «gioco» | storia, audio |

`<tipo>` è il valore di `EV` in `src/combat/events.js` (es. `combat:damage`, `combat:broken`, `combat:phase_change`, `combat:eclipse_stage`).

## 2. Audio — `ctx.audio` (`src/audio/`)

```
unlock(): Promise<void>                  // chiamato su input:first
playCue(id, { fadeMs }): void            // brano con loop campione-accurato (loopStart/loopEnd sull'AudioBuffer)
stop({ fadeMs }): void
setLayer(name, on, rampMs): void         // stem sincroni avviati con lo stesso `when` (A4)
duck(db, ms): void                       // A5
sfx(id, { pan, gain }): void
```

- I brani e gli effetti sono nel manifesto degli asset (`assets/manifest.json`), gruppo `avvio` per il titolo, `atto1` per il resto della vertical slice.
- Livelli: musica −16 LUFS ±1, true peak ≤ −1 dBTP (A1, A2), misurati con ffmpeg ebur128 sui file consegnati.

## 3. Renderer — `ctx.render` (`src/render/`)

```
loadArea(id): Promise<void>              // diorama di un luogo (es. 'ponte'), dati in src/data/world/
setCamera(preset, { ms }): Promise<void> // inquadrature nominate: 'esplorazione', 'battaglia', 'primo-piano:<attore>'
actor(id): { place(x, z), walkTo(x, z) → Promise, face(dir), play(anim) → Promise, remove() }
spawnActor(id, spriteId, { x, z, facing }): actor
battle.enter(layout): Promise<void>      // posizioni di eroi e nemici per l'incontro
battle.exit(): Promise<void>
fx(id, opts): Promise<void>              // es. 'infranto', 'cadenza', 'eclissi:1'; rispettano reduceFlash (P5: ≤ 3 lampi/s)
setLut(name, { ms }): void               // una LUT per atto
```

- Diorama three.js: sprite in pixel su billboard, profondità di campo (BokehPass), bloom (UnrealBloomPass), luci puntiformi, LUT (LUTPass). Nessuna dipendenza fuori da `vendor/three`.
- Il canvas è `ctx.stage`; il disegno avviene sull'evento `frame`.
- `window.__SF__` (solo con `?bot=1`) espone il costo per frame: il renderer non deve allocare per frame (P2).

## 4. Storia — `ctx.story` (`src/story/`)

```
start(knot?): void
next(): { lines: [{ speaker, text, tags }], choices: [{ index, text }], done }
choose(index): void
snapshot(): string                       // stato del runtime Ink, finisce in save.story.runtime
restore(json): void
```

Funzioni esterne di Ink (emesse come `story:command`):

| Funzione Ink | Effetto |
|---|---|
| `battle("E1")` | la scena «gioco» avvia l'incontro; alla fine la storia riprende |
| `fragment("F1")` | il giocatore trova un Frammento: si apre la scelta custodire/incastonare |
| `music("cue")`, `sfx("id")` | inoltrate al bus |
| `checkpoint("nome")` | salvataggio automatico |
| `camera("preset")`, `walk("attore", x, z)` | regia nel diorama |

- Sorgente: `story/*.ink`, compilato con il compilatore di inkjs (`vendor/inkjs/dist/ink-full.mjs`) da `tools/story/build.mjs` in `assets/story/*.json`.
- Il checker (`tools/story/check.mjs`) misura N1 (nodi raggiungibili, nessun vicolo cieco) e N3/T3 (parole obbligatorie e opzionali per atto).

## 5. Battaglia — scena `battaglia` (`src/scenes/battle.js`, `src/ui/battle/`)

- Entrata: `scenes.go('battaglia', { encounterId, party, seed, onEnd })`.
- Ciclo: `createBattle` → finché `!isOver(state)`: se tocca a un eroe, il giocatore sceglie fra `getLegalActions`; passando sopra un'azione l'interfaccia mostra `previewTimeline(state, azione)` filtrata da `observePreview`; altrimenti `runEnemyTurn`. Gli eventi si riproducono in coda, con tempi propri, ed escono sul bus come `combat:<tipo>`.
- Uscita: `onEnd({ result, party: exportParty(state) })`.
- Interfaccia: Timeline di 8 caselle (più quelle date dalle Nozioni) sempre visibile, menu dei comandi da tastiera e mouse, bersagli, numeri dei danni, Risonanza e Infranto, calore di NOVE, Cadenza. Tutto ciò che è visibile viene da `observe()`.

## 6. Manifesto degli asset — `assets/manifest.json`

```
{ "assets": [ { "id", "type": "image|audio|json|text|font|binary", "url", "group": "avvio|atto1|…",
                "bytes", "sha256", "license", "provenance": "assets/provenance/<file>.json#<id>" } ] }
```

- Generato dalla pipeline (`tools/assets/`), mai scritto a mano. Ogni voce ha la sua provenienza in `assets/provenance/` (L2), da cui `tools/assets/credits.py` genera i riconoscimenti (L4).
- Derivati in CC-BY-SA (LPC): in `assets/sprites/lpc/` con la propria `LICENSE` (D-13).

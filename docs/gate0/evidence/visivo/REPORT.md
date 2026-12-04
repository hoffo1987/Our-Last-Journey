# Ricognizione Gate 0 — visivo

**Esito:** fattibile con riserve

> Rapporto generato da `tools/gate0/report_from_json.py` a partire dal risultato strutturato dell'agente di ricognizione. Le prove citate (HTML delle licenze, misure, render, contact sheet) sono in questa cartella; `SHA256SUMS`, dove presente, ne fissa l'integrità.

## Raccomandazione

Adottare UNA famiglia: l'ecosistema LPC (Liberated Pixel Cup: base assets 2012, wulax, generatore ULPC filtrato per licenza, Redshrike in-battle, LPC Monsters, Golem, Skorpio sci-fi, tile Sharm/Cavern&Ruin). È l'unica fra le 3 famiglie valutate (LPC, Gothicvania/ansimuz CC0, Calciumtrice CC-BY) con:
- Kaelen e Lyra già componibili e animati per la battaglia (walk, slash, spellcast, hurt, thrust, combat_idle);
- una base robotica per NOVE e per le sentinelle Magitek;
- uno spettro e una creatura quasi di cristallo (il Golem);
- tile top-down da 32 px utilizzabili come pavimenti e pareti del diorama three.js;
- personaggi in 4 direzioni per l'esplorazione.

Metodo di unificazione, in ordine:
1. Composizione per layer solo con layer CC0, CC-BY o CC-BY-SA.
2. Ricolorazione a rampe per materiale (gradient map) sulla palette master di 42 colori, estesa con una rampa di grigi acciaio.
3. Snap finale con `-remap -dither None` solo come controllo.
4. Uniformare i contorni.
5. LUT per atto + bloom e luci in three.js.

Il `-remap` da solo NON unifica: testato su 6 sprite di 5 fonti, conserva le tinte d'origine e in due casi le peggiora. Floyd-Steinberg è da scartare.

Da commissionare, circa 17–27 giorni-persona: NOVE, Malakor F1 in scala da boss, Malakor F2 angelico-cosmico, ritratti, vetrate e cristalli. Le icone UI vengono da game-icons.net (CC BY 3.0) a 24–32 px.

Vincoli: i derivati LPC sono CC-BY-SA, da isolare in una cartella con LICENSE e REUSE; i layer solo OGA-BY o GPL vanno esclusi finché il produttore non decide.

## Candidati

| Candidato | Autore | Licenza | Esito |
|---|---|---|---|
| LPC Base Assets (sprites & map tiles) | Redshrike, Sharm, Charles Gabriel e altri (CREDITS.TXT nello zip) | CC-BY-SA 3.0 / GPL 3.0 (Sharm e Redshrike anche OGA-BY 3.0); usare CC-BY-SA | scelto (base della famiglia A) |
| LPC Medieval fantasy character sprites (armature, armi) | Johannes Sjölund (wulax) | CC-BY-SA 3.0 / GPL 3.0 / OGA-BY 3.0 (deroga esplicita alla clausola DRM) | scelto (Kaelen, Malakor F1 per l'esplorazione) |
| Universal LPC Spritesheet Character Generator (layer v3) | molti autori, per layer (metadati credits) | per layer su 755 voci: 310 CC-BY-SA, 134 CC-BY, 60 CC0, 217 solo OGA-BY (fuori lista), 34 solo GPL/OGA-BY (fuori lista) | scelto con filtro di licenza (escludere solo OGA-BY o GPL salvo decisione del produttore; occhi senza credito) |
| LPC in battle RPG sprites | Redshrike, Matthew Nash (basati su Tunicate, Charles Gabriel, Cookiez) | CC-BY-SA 3.0 / GPL 3.0 | scelto per sentinelle e spettro (animazione procedurale); scartato il Gnu Mage (mascotte GNU) |
| [LPC] Monsters | Charles Gabriel, bagzie, bluecarrot16 | CC-BY-SA 3.0 / GPL 3.0 | scelto (spettro animato) |
| [LPC] Golem | Redshrike (William.Thompsonj) | CC-BY 3.0/4.0 (anche GPL, OGA-BY): niente share-alike | scelto (creature di cristallo ricolorate; base alternativa per NOVE) |
| Skorpio's SciFi Sprite Pack | Skorpio | CC-BY-SA 3.0 / GPL 3 | scelto (base per NOVE e sentinelle Magitek; tubi e muri per la cattedrale) |
| [LPC] Portraits Remix | Sebastian 'Basxto' Riedel, Diana 'diana23570' Paymurzina | CC-BY 4.0 | scelto come base per i ritratti (da ridipingere) |
| LPC Interior Castle Tiles | Lanea 'Sharm' Zimmerman | CC-BY 3.0/4.0 (anche BY-SA, GPL, OGA-BY) | parziale (pareti e pavimenti sì; arredo vittoriano non adatto) |
| [LPC] Cavern and ruin tiles | Reemax e altri (credits.txt non letto) | CC-BY-SA 3.0 / GPL | candidato per l'altare di cristallo (trono, obelisco); zip e crediti da verificare |
| [LPC] Wings - New Animations | ElizaWy, Redshrike, JaidynReiman | solo OGA-BY 3.0 (fuori dalla lista ammessa) | respinto salvo decisione del produttore su OGA-BY |
| Anime Portrait for LPC characters | ZeNeRIA29 (commissione PlayCraft) | CC-BY-SA 3.0 con clausola di attribuzione onerosa (link a un'app iOS) | scartato (attribuzione anomala) |
| Bell | SomebodyLarr | CC0 | scelto (prop del ponte delle campane) |
| Rotating Crystal Animation (8-Step) | qubodup | CC-BY 3.0 / GPL | scartato (stile incompatibile, va ridipinto) |
| GothicVania Church Pack | ansimuz (Luis Zuno) | CC0 | famiglia B non scelta (solo laterale, copertura circa 40 %, angelo inadatto) |
| Gothicvania Patreon's Collection | ansimuz (Luis Zuno) | CC0 | famiglia B non scelta (l'eroe richiama Castlevania); il fantasma è un riferimento d'atmosfera |
| Animated Warrior / Wizard / Cleric / Skeleton / Statue / Slime / Rat&Bat + Dungeon Tileset | Calciumtrice | CC-BY 3.0 | famiglia C non scelta (troppo piccola; mancano costrutto, boss e Magitek) |
| game-icons.net (archivio SVG) | Lorc, Delapouite e altri autori | CC BY 3.0 (alcuni autori CC0) | scelto per le icone UI (24-32 px, alfa binaria, tinte della palette) |
| Ninja Adventure Asset Pack | pixel-boy | CC0 (dichiarata sulla pagina) | non valutato |

### LPC Base Assets (sprites & map tiles)

- **Pagina:** https://opengameart.org/content/liberated-pixel-cup-lpc-base-assets-sprites-map-tiles
- **File:** https://opengameart.org/sites/default/files/lpc_base_assets.zip
- **Licenza:** CC-BY-SA 3.0 / GPL 3.0 (Sharm e Redshrike anche OGA-BY 3.0); usare CC-BY-SA
- **Prova di licenza:** docs/gate0/evidence/visivo/licenze/oga_lpc-base-assets.html sha256 a7147107421e49baa1b69b6689aeceacfc2d230ee8077bb867434ce8a548dc84 (recuperata 2026-12-04T02:27:51Z) + licenze/zip_lpc_base_assets_CREDITS.TXT.txt sha256 79431b2aadeff81d5c751fd3b208112a146160a7a0a4c711247b02be8a89139b
- **Wayback:** http://web.archive.org/web/20261030052036/https://opengameart.org/content/liberated-pixel-cup-lpc-base-assets-sprites-map-tiles (restituito dall'API, non aperto)
- **Misure:** frame 64x64, personaggio alto 47 px (bbox), 10 colori per foglio, alfa binaria, scala 1; tile 32 px, 6-20 colori (castlewalls con 2859 px di ombra semitrasparente); female_spellcast 448x258 (2 righe in più)
- **Esito:** scelto (base della famiglia A)

### LPC Medieval fantasy character sprites (armature, armi)

- **Pagina:** https://opengameart.org/content/lpc-medieval-fantasy-character-sprites
- **File:** https://opengameart.org/sites/default/files/lpc_entry.zip ; https://opengameart.org/sites/default/files/expansion_pack-0.04.zip
- **Licenza:** CC-BY-SA 3.0 / GPL 3.0 / OGA-BY 3.0 (deroga esplicita alla clausola DRM)
- **Prova di licenza:** licenze/oga_lpc-medieval-fantasy-character-sprites.html sha256 befd9154723d7ce613fd52b9b79c980ed63c2ea366f28b61dc732b9764ea087c + licenze/zip_wulax_lpc_entry_README.txt sha256 a327e8e41290c5601230f5111821e7a0aa9929fe45b2edd2bde1044e56f4bdd4
- **Wayback:** http://web.archive.org/web/20260911222627/https://opengameart.org/content/lpc-medieval-fantasy-character-sprites (API, non aperto)
- **Misure:** layer 64x64 per materiale; armatura a piastre 30 colori, alfa a 4 livelli (28 px semitrasparenti); spadone in frame 192x192, 16 colori
- **Esito:** scelto (Kaelen, Malakor F1 per l'esplorazione)

### Universal LPC Spritesheet Character Generator (layer v3)

- **Pagina:** https://liberatedpixelcup.github.io/Universal-LPC-Spritesheet-Character-Generator/
- **File:** https://liberatedpixelcup.github.io/Universal-LPC-Spritesheet-Character-Generator/spritesheets/body/bodies/female/spellcast.png (e altri 18 layer: head, eyes, robe, hair/long, male combat_idle/backslash/hurt, wings)
- **Licenza:** per layer su 755 voci: 310 CC-BY-SA, 134 CC-BY, 60 CC0, 217 solo OGA-BY (fuori lista), 34 solo GPL/OGA-BY (fuori lista)
- **Prova di licenza:** licenze/ulpc_index.html sha256 e8272ebed81d57d8147794f8350e8e39fa963eb6a3ab65c65ec063c87bc62bf8; licenze/ulpc_credits-metadata.js.txt sha256 c0b292553aacab7a8f2104eeafb5dd2f80fee49fdaa3a14a057c11be7b948bb0; riepilogo in licenze/ulpc_licenze_riepilogo.txt
- **Wayback:** http://web.archive.org/web/20261202171158/https://liberatedpixelcup.github.io/Universal-LPC-Spritesheet-Character-Generator/ (API, non aperto)
- **Misure:** layer in modo P, 4-6 colori ciascuno, 64x64; animazioni spellcast, hurt, combat_idle, backslash e altre; composito di Lyra 20 colori
- **Esito:** scelto con filtro di licenza (escludere solo OGA-BY o GPL salvo decisione del produttore; occhi senza credito)
- **Note:** Nessuna voce eyes/human nei metadati credits: provenienza degli occhi da verificare

### LPC in battle RPG sprites

- **Pagina:** https://opengameart.org/content/lpc-in-battle-rpg-sprites
- **File:** https://opengameart.org/sites/default/files/in%20battle%20sprites%201_1.PNG
- **Licenza:** CC-BY-SA 3.0 / GPL 3.0
- **Prova di licenza:** licenze/oga_lpc-in-battle-rpg-sprites.html sha256 7a2274299d18004860f2b4fcb85950a00b46ded5da338732fb6ac13920cf095a
- **Wayback:** http://web.archive.org/web/20261024145953/https://opengameart.org/content/lpc-in-battle-rpg-sprites (API, non aperto)
- **Misure:** foglio RGB 254x426 senza alfa (fondo bianco), 114 colori; sprite 41-77 px statici; robot ritagliato 56x55, 6 colori
- **Esito:** scelto per sentinelle e spettro (animazione procedurale); scartato il Gnu Mage (mascotte GNU)

### [LPC] Monsters

- **Pagina:** https://opengameart.org/content/lpc-monsters
- **File:** https://opengameart.org/sites/default/files/lpc-monsters.zip
- **Licenza:** CC-BY-SA 3.0 / GPL 3.0
- **Prova di licenza:** licenze/oga_lpc-monsters.html sha256 88211693d5e68df0f8750e8083031f46ad6f058c0028d2072098104951122247
- **Misure:** 64x64 in 4 direzioni + attacco; fantasma 9 colori, pipistrello 8 colori
- **Esito:** scelto (spettro animato)

### [LPC] Golem

- **Pagina:** https://opengameart.org/content/lpc-golem
- **File:** https://opengameart.org/sites/default/files/golem-atk.png ; https://opengameart.org/sites/default/files/golem-walk.png
- **Licenza:** CC-BY 3.0/4.0 (anche GPL, OGA-BY): niente share-alike
- **Prova di licenza:** licenze/oga_lpc-golem.html sha256 cd0e80b986d53a0dc10b0b3d23a8c2281672c2d0ce3f5c59d5ce941730bb28aa
- **Misure:** foglio d'attacco 448x384 (celle 64x96), alto ≥64 px, 8 colori, alfa binaria
- **Esito:** scelto (creature di cristallo ricolorate; base alternativa per NOVE)

### Skorpio's SciFi Sprite Pack

- **Pagina:** https://opengameart.org/content/lpc-skorpios-scifi-sprite-pack
- **File:** https://opengameart.org/sites/default/files/Skorpios_Sprite_Pack.zip
- **Licenza:** CC-BY-SA 3.0 / GPL 3
- **Prova di licenza:** licenze/oga_lpc-skorpios-scifi-sprite-pack.html sha256 bc3120dc002814a0765070187fd7dd63deeafafbd7c7918b0b376218f8b56392 + licenze/zip_skorpio_License.txt sha256 a2c313ee5ed3fa1c2b90da7ac6a6066abaa6e3e0d4c8d5d1c39943d0e732188a
- **Misure:** Armor2 64x64, alto 49 px, 11 colori (walk, shoot, hurt, death); Mech1 64x64, 13 colori; anteprime RGB da 4631 colori, da non usare
- **Esito:** scelto (base per NOVE e sentinelle Magitek; tubi e muri per la cattedrale)

### [LPC] Portraits Remix

- **Pagina:** https://opengameart.org/content/lpc-portraits-remix
- **File:** https://opengameart.org/sites/default/files/release-v0.1.zip
- **Licenza:** CC-BY 4.0
- **Prova di licenza:** licenze/oga_lpc-portraits-remix.html sha256 ae0400da519bb00a0eae15f3a09e9b23c9325a9f9e9694ab449f26422fc6d08b
- **Misure:** busti 96x96, 62 colori, fondo opaco, stile anime più morbido
- **Esito:** scelto come base per i ritratti (da ridipingere)

### LPC Interior Castle Tiles

- **Pagina:** https://opengameart.org/content/lpc-interior-castle-tiles
- **File:** https://opengameart.org/sites/default/files/castle0a.png ; https://opengameart.org/sites/default/files/castle_2.png
- **Licenza:** CC-BY 3.0/4.0 (anche BY-SA, GPL, OGA-BY)
- **Prova di licenza:** licenze/oga_lpc-interior-castle-tiles.html sha256 e238845f001e55104a06357ee491b643b10daa336cb01e8bd43cd0d6b2e6c3eb
- **Misure:** tile 32 px, 54 colori, alfa binaria
- **Esito:** parziale (pareti e pavimenti sì; arredo vittoriano non adatto)

### [LPC] Cavern and ruin tiles

- **Pagina:** https://opengameart.org/content/lpc-cavern-and-ruin-tiles
- **File:** https://opengameart.org/sites/default/files/preview2_18.png ; https://opengameart.org/sites/default/files/preview1_4.png
- **Licenza:** CC-BY-SA 3.0 / GPL
- **Prova di licenza:** licenze/oga_lpc-cavern-and-ruin-tiles.html sha256 d011fa3ec59f04707c9bc4aed0fd1080f9e68a68d014dc9ffb4b857050d778c6
- **Misure:** solo anteprime 1392x1032 (1770 colori, render della mappa)
- **Esito:** candidato per l'altare di cristallo (trono, obelisco); zip e crediti da verificare

### [LPC] Wings - New Animations

- **Pagina:** https://opengameart.org/content/lpc-wings-new-animations
- **Licenza:** solo OGA-BY 3.0 (fuori dalla lista ammessa)
- **Prova di licenza:** licenze/oga_lpc-wings-new-animations.html sha256 f76f46ec57c14275aa0a1ef33c88ca7eb18571a373e7bcd128b138f783b6ed8e
- **Misure:** 64x64, 6 colori (via ULPC)
- **Esito:** respinto salvo decisione del produttore su OGA-BY

### Anime Portrait for LPC characters

- **Pagina:** https://opengameart.org/content/anime-portrait-for-lpc-characters
- **Licenza:** CC-BY-SA 3.0 con clausola di attribuzione onerosa (link a un'app iOS)
- **Prova di licenza:** licenze/oga_anime-portrait-for-lpc-characters.html sha256 94d84cbc1446a752d35d4ae9a01f9cb108eafa70751682e3c4f8ac15eef4485c
- **Misure:** non scaricato
- **Esito:** scartato (attribuzione anomala)

### Bell

- **Pagina:** https://opengameart.org/content/bell
- **File:** https://opengameart.org/sites/default/files/bell-3.png
- **Licenza:** CC0
- **Prova di licenza:** licenze/oga_bell.html sha256 c62cd537c7f751c0... (completo in licenze/INDEX.tsv)
- **Misure:** 102x70, 57 colori, alfa binaria, contorno compatibile con LPC
- **Esito:** scelto (prop del ponte delle campane)

### Rotating Crystal Animation (8-Step)

- **Pagina:** https://opengameart.org/content/rotating-crystal-animation-8-step
- **File:** https://opengameart.org/sites/default/files/crystals3216all.png
- **Licenza:** CC-BY 3.0 / GPL
- **Prova di licenza:** licenze/oga_rotating-crystal-animation-8-step.html sha256 17b242a717ba7226... (completo in licenze/INDEX.tsv)
- **Misure:** 256x240 RGB a 16 bit, 17778 colori (render 3D)
- **Esito:** scartato (stile incompatibile, va ridipinto)

### GothicVania Church Pack

- **Pagina:** https://opengameart.org/content/gothicvania-church-pack
- **File:** https://opengameart.org/sites/default/files/gothicvania%20church%20files.zip
- **Licenza:** CC0
- **Prova di licenza:** licenze/oga_gothicvania-church-pack.html sha256 cdf7d51ee915d453b64a03eba7214e816ae6fa107b19245a1faa2baddfde1c93 + licenze/zip_gothicvania_church_public-license.txt sha256 2415c7aaa3f7b45d7ed51cb2897470fcb87cd87b1da66d1678840b5fce328109
- **Misure:** tile 16 px, 29 colori; mago 81x66, 15 colori; angelo 10 colori; vista laterale
- **Esito:** famiglia B non scelta (solo laterale, copertura circa 40 %, angelo inadatto)

### Gothicvania Patreon's Collection

- **Pagina:** https://opengameart.org/content/gothicvania-patreons-collection
- **File:** https://opengameart.org/sites/default/files/%20gothicvania%20patreon%20collection.zip
- **Licenza:** CC0
- **Prova di licenza:** licenze/oga_gothicvania-patreons-collection.html sha256 4a3ee5b53aaa523dcd523d49e29faef4fdac5ca0fea2dc32d779eca2e66f7ab6 + licenze/zip_gothicvania_patreon_public-license.txt sha256 f15f2c9749db76a6c71e93ea32d05861306b2ac82014f657a0ce1a3f2f7144ba
- **Misure:** eroe alto 41 px, 15-16 colori (idle, attack, hurt); fantasma 64x80, 8 colori; demone 160x144, 9 colori
- **Esito:** famiglia B non scelta (l'eroe richiama Castlevania); il fantasma è un riferimento d'atmosfera

### Animated Warrior / Wizard / Cleric / Skeleton / Statue / Slime / Rat&Bat + Dungeon Tileset

- **Pagina:** https://opengameart.org/content/animated-warrior
- **File:** https://opengameart.org/sites/default/files/warrior%20spritesheet%20calciumtrice.png (e i fogli wizard, cleric, skeleton, statue, slime, rat-and-bat, dungeon tileset)
- **Licenza:** CC-BY 3.0
- **Prova di licenza:** licenze/oga_animated-warrior.html sha256 03e2b6016dec3e70f06f0e2c6ed68cc73739856f7321f1c5b5a344e6ff6f051a (le altre 7 pagine sono in licenze/INDEX.tsv)
- **Misure:** frame 32x32, personaggi alti 20-31 px, 7-22 colori, nessuna animazione di colpito; statua 64 px; tileset 16 px con 581 colori
- **Esito:** famiglia C non scelta (troppo piccola; mancano costrutto, boss e Magitek)

### game-icons.net (archivio SVG)

- **Pagina:** https://game-icons.net/about.html
- **File:** https://game-icons.net/archives/ffffff/transparent/game-icons.net.svg.zip
- **Licenza:** CC BY 3.0 (alcuni autori CC0)
- **Prova di licenza:** licenze/gameicons_about.html sha256 7580aa5d73a4cce099cc62e64957f3e68636198aafa56da635db2ef119d0bb1a + licenze/zip_gameicons_license.txt sha256 2fe755f0c211ced825df0b66071589d43e2511ba9179be850367bfff8e2dda52
- **Misure:** 4180 SVG in 36 cartelle d'autore; rasterizzate a 24 px leggibili, a 16 px le complesse diventano rumore
- **Esito:** scelto per le icone UI (24-32 px, alfa binaria, tinte della palette)

### Ninja Adventure Asset Pack

- **Pagina:** https://pixel-boy.itch.io/ninja-adventure-asset-pack
- **Licenza:** CC0 (dichiarata sulla pagina)
- **Prova di licenza:** licenze/itch_ninja-adventure-asset-pack.html sha256 c7816c4d883d4075ce0a8da41cbe46d55dd3a06afaeec56391a7b348fd577dd3
- **Misure:** non misurato (zip da 90 MB dietro il flusso 'name your own price')
- **Esito:** non valutato

## Lacune di copertura

- NOVE (costrutto Magitek non umano): esiste solo una base (Armor2 di Skorpio o Golem), da ridipingere; circa 2-3 giorni-persona
- Malakor F1 in scala da boss: la composizione LPC sembra un monaco chibi; serve un battler da 96-128 px; circa 3-4 giorni-persona
- Malakor F2 angelico-cosmico: assente in tutte le famiglie (le ali LPC sono solo OGA-BY); sprite a strati animato in three.js; circa 4-6 giorni-persona
- Vetrate e cristalli colorati della cattedrale allagata: assenti in stile LPC (i cristalli di qubodup sono render 3D); circa 2-3 giorni-persona
- Mare di nuvole e cielo: non esistono tile adatti; vanno fatti come piani 3D con shader
- Ritratti: nessuna fonte pronta; base Portraits Remix ridipinta o busti 2×; circa 3-5 giorni-persona
- Nemici in-battle statici (un solo frame): serve animazione procedurale nel motore
- Unificazione palette: il remap da solo fallisce; servono maschere e rampe per materiale e una rampa di grigi acciaio nella palette
- Pulizia dei layer: female_spellcast alto 258 px; ombre e alfa diverse fra wulax e ULPC
- Totale stimato: circa 17-27 giorni-persona di pixel art (±50 %, non validato)

## Bloccato o fallito

- REPORT.md non scritto: l'harness rifiuta la scrittura di file di report dai subagent; il testo integrale è nel messaggio finale dell'agente e va salvato dall'orchestratore
- Host di codice bloccati dall'ambiente (repository del generatore ULPC, mirror di Ninja Adventure): non tentati; usati i metadati credits su github.io
- CREDITS.csv del sito ULPC: HTTP 404
- ULPC wings feathered fg e bg walk.png: HTTP 404 (risolto con spellcast/white.png)
- Mirror del generatore ULPC da 31 MB: timeout, non usato
- web.archive.org non risponde: gli snapshot restituiti dall'API non sono stati aperti né verificati
- Ninja Adventure (itch.io): il download passa da un flusso d'acquisto JS; non tentato
- ImageMagick senza delegato SVG: risolto installando librsvg2-bin
- Foglio in-battle di Redshrike senza alfa: ritaglio a flood-fill dal bianco, con possibile erosione delle parti bianche
- Cavern&Ruin: scaricate solo le anteprime; zip e credits.txt non letti
- Kenney e Freesound non usati (nessun login tentato)

## Da verificare da un umano

- Art director: proporzioni chibi LPC rispetto al target HD-2D e scarto fra battler Redshrike e sprite dei personaggi (contact_sheet_lpc.png)
- Art director: giudizio su palette_remap_prima_dopo.png e sulla palette master di 42 colori (aggiungere grigi acciaio)
- Prototipo reale nel diorama three.js con DoF, bloom e LUT (qui WebGL è software-rendered)
- Produttore: accettare o no OGA-BY 3.0 (217 layer ULPC, ali piumate comprese); in alternativa filtrare
- Parere legale sullo share-alike: atlas misti, separazione da codice e altri asset
- Originalità: non usare l'eroe Gothicvania (ispirato a Castlevania) né il Gnu Mage (mascotte GNU)
- Provenienza degli occhi ULPC (nessuna voce eyes/human nei metadati credits)
- credits.txt di Cavern&Ruin e CREDITS.TXT per file della base LPC prima dell'uso
- Clausola di attribuzione anomala dell'Anime Portrait for LPC (scartato)
- Aprire a mano, almeno a campione, gli snapshot Wayback restituiti dall'API
- Confermare le stime di sforzo con un pixel artist

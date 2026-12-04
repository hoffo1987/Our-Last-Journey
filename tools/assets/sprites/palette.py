"""Palette master di Solaris Fracta e rampe per materiale (D-13).

La palette master di 42 colori è quella della ricognizione del Gate 0
(docs/gate0/evidence/visivo/palette/solaris_master_42.hex), ricopiata qui senza modifiche.
D-13 la estende con una **rampa di grigi acciaio** (7 colori), aggiunta in questo file:

  Perché: i neutri freddi della master (0a0a10 … c4c8d6) sono grigi violacei a basso contrasto,
  adatti a pietra e ombre ma non al metallo lucido. Senza una rampa dedicata il -remap della
  ricognizione mandava la lama di Kaelen verso il bronzo (palette_remap_prima_dopo.png).
  Come: grigi con una lieve dominante cobalto (tinta 215–220°, saturazione bassa), passo di
  luminanza regolare dal nero-acciaio al riflesso, così che armature, lame e canne d'organo
  abbiano un'ombra fredda distinta dal violetto delle ombre di pietra e un riflesso più chiaro
  del neutro più chiaro della master.

Totale: 49 colori. Ogni pixel opaco degli sprite e delle texture consegnati appartiene a questo
insieme; build.py lo verifica, e contact.py ripete il controllo con ImageMagick
(-remap -dither None: zero pixel cambiati).

Le rampe per materiale (RAMPE) sono sottoinsiemi ordinati dal più scuro al più chiaro: una
mappa a gradiente porta ogni livello di luminanza di uno strato sorgente sul gradino
corrispondente della rampa del suo materiale.
"""

MASTER_42 = [
    # cobalto profondo (6)
    "0b1026", "141f4a", "1d3170", "2a4a9c", "4169c4", "7a9be0",
    # oro antico (6)
    "2e1f0a", "5a3c12", "8a611c", "b98e2e", "dcb94e", "f3e08e",
    # turchese Aether (5)
    "0b2e33", "145a5c", "1f8a85", "3dbfb0", "8ae8d8",
    # cremisi (5)
    "2a070d", "5a0f1c", "8c1a2a", "c22b3a", "e8606a",
    # neutri freddi (6)
    "0a0a10", "23232e", "3c3c4c", "5d5f72", "8c90a3", "c4c8d6",
    # neutri caldi, pelle, cuoio (6)
    "2b1a14", "4f3022", "7d4f37", "b07a58", "d9a982", "f2d6b8",
    # luci (2)
    "f7f4ea", "ffffff",
    # verdi muschio (3)
    "1a2e1a", "3c5e2e", "7a9a4a",
    # viola ombra e magia (3)
    "2a1838", "4d2d66", "8a5fb0",
]

# Estensione D-13: rampa dei grigi acciaio (scuro -> riflesso).
ACCIAIO = ["151a26", "262f40", "3b475c", "566580", "7a8aa3", "a5b3c7", "d5dee9"]

PALETTE = MASTER_42 + ACCIAIO


def rgb(h):
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))


# Contorno esterno unico per tutti gli sprite («contorni uniformati», D-13).
CONTORNO = "0a0a10"

# Rampe per materiale, dal più scuro al più chiaro. Solo colori di PALETTE.
RAMPE = {
    # metalli
    "acciaio": ACCIAIO,
    "ottone": ["2e1f0a", "5a3c12", "8a611c", "b98e2e", "dcb94e", "f3e08e"],
    "ferro": ["0a0a10", "151a26", "262f40", "3b475c", "566580", "7a8aa3"],
    # tessuti
    "cobalto": ["0b1026", "141f4a", "1d3170", "2a4a9c", "4169c4", "7a9be0"],
    "notte": ["0a0a10", "141f4a", "1d3170", "2a4a9c"],
    "velo": ["3c3c4c", "5d5f72", "8c90a3", "c4c8d6", "f7f4ea"],
    # corpo
    "pelle": ["4f3022", "7d4f37", "b07a58", "d9a982", "f2d6b8"],
    "occhi": ["0b1026", "2a4a9c", "7a9be0", "f7f4ea"],
    # Capelli rame di Lyra. La master non ha arancioni: il rame si costruisce con ombre cremisi
    # e toni medi e chiari di cuoio-rame (spostamento di tinta verso il rosso in ombra).
    "rame": ["2a070d", "5a0f1c", "8c1a2a", "7d4f37", "b07a58", "d9a982"],
    # Capelli di Kaelen: castano scuro cenere.
    "castano": ["0a0a10", "2b1a14", "4f3022", "7d4f37", "b07a58"],
    "cuoio": ["2b1a14", "4f3022", "7d4f37", "b07a58"],
    # pietra, legno, muschio
    "pietra": ["23232e", "3c3c4c", "5d5f72", "8c90a3", "c4c8d6"],
    "legno": ["2b1a14", "4f3022", "7d4f37", "b07a58", "d9a982"],
    "muschio": ["1a2e1a", "3c5e2e", "7a9a4a"],
    # luci e magia
    "aether": ["0b2e33", "145a5c", "1f8a85", "3dbfb0", "8ae8d8", "f7f4ea"],
    "vetro": ["145a5c", "1f8a85", "3dbfb0", "8ae8d8", "f7f4ea"],
    "brace": ["5a3c12", "b98e2e", "dcb94e", "f3e08e", "f7f4ea"],
    "viola": ["0a0a10", "2a1838", "4d2d66", "8a5fb0"],
    "verderame": ["0b2e33", "145a5c", "1f8a85", "3dbfb0", "8ae8d8"],
    "cremisi": ["2a070d", "5a0f1c", "8c1a2a", "c22b3a", "e8606a"],
}


def check_rampe():
    s = set(PALETTE)
    for nome, r in RAMPE.items():
        for c in r:
            if c not in s:
                raise ValueError(f"rampa {nome}: {c} fuori palette")
    if len(set(PALETTE)) != len(PALETTE):
        raise ValueError("colori duplicati nella palette")


check_rampe()

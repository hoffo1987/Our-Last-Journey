"""Registro dei file sorgente esterni e importatore (TARGET L2).

Ogni sorgente si copia nel repository, in una cartella `sorgenti/` accanto ai derivati, così la
pipeline si rifà da capo senza rete:
  - CC-BY-SA (LPC)  -> assets/sprites/lpc/sorgenti/   (isolati con la LICENSE della cartella, D-13)
  - CC-BY (Golem)   -> assets/sprites/sorgenti/
  - CC0 (Campana)   -> assets/textures/sorgenti/
I file vengono estratti per nome di membro dagli archivi scaricati dalla ricognizione (mai
estrazione completa) dopo averne verificato lo sha256 registrato al download.

Uso: python3 -I tools/assets/sprites/fonti.py <cartella dei download>
     (di solito /tmp/…/scratchpad/dl; senza argomento verifica soltanto gli sha256 nel repository)
"""
import hashlib
import json
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]

OGA = "https://opengameart.org/sites/default/files/"
ULPC = "https://liberatedpixelcup.github.io/Universal-LPC-Spritesheet-Character-Generator/"
EV0 = "docs/gate0/evidence/visivo/licenze/"
EV2 = "docs/gate2/evidence/sprites/licenze/"

# Archivi e file scaricati: percorso relativo alla cartella dei download, URL, sha256 al download.
ARCHIVI = {
    "lpc_base": ("visivo/lpc-base/lpc_base_assets.zip", OGA + "lpc_base_assets.zip",
                 "69efec8a26ef20b26cfd7a8de370e87d0e667136eba2d00392dde13d2ac52465"),
    "wulax": ("visivo/lpc-wulax/lpc_entry.zip", OGA + "lpc_entry.zip",
              "709896aa94fd9f190934901065f0e8f0bf74ca8a258b4160d1bff9af803a1db9"),
    "wulax_exp": ("visivo/lpc-wulax-exp/exp.zip", OGA + "expansion_pack-0.04.zip",
                  "d36aae0085ecc1ca467a0957bc12fd9b3f1e147836d7ecf623685aae6df7d77c"),
    "skorpio": ("visivo/lpc-skorpio-zip/skorpio.zip", OGA + "Skorpios_Sprite_Pack.zip",
                "3dbbcda0fef8ca024e68dabb6a7f77dd8f879db313fe39ec9e66907b77d1b5ee"),
}

# Opere (una voce di provenienza ciascuna): autori, licenza scelta fra quelle offerte, prove.
OPERE = {
    "lpc_base": {
        "opera": "Liberated Pixel Cup (LPC) Base Assets: modelli dei personaggi",
        "autori": "Stephen Challener (Redshrike)",
        "licenza": "CC-BY-SA-3.0",
        "fonte": "https://opengameart.org/content/liberated-pixel-cup-lpc-base-assets-sprites-map-tiles",
        "prove": [EV0 + "oga_lpc-base-assets.html", EV0 + "zip_lpc_base_assets_CREDITS.TXT.txt"],
        "note": "Offerti in CC-BY-SA 3.0 / GPL 3.0 (Redshrike anche OGA-BY 3.0): si usa CC-BY-SA 3.0. "
                "Autore dei file female_* e del corpo maschile secondo CREDITS.TXT dell'archivio.",
    },
    "wulax": {
        "opera": "LPC Medieval fantasy character sprites (armatura a piastre, sopravveste, capelli, spadone)",
        "autori": "Johannes Sjölund (wulax); corpo maschile di base di Stephen Challener (Redshrike)",
        "licenza": "CC-BY-SA-3.0",
        "fonte": "https://opengameart.org/content/lpc-medieval-fantasy-character-sprites",
        "prove": [EV0 + "oga_lpc-medieval-fantasy-character-sprites.html", EV0 + "zip_wulax_lpc_entry_README.txt"],
        "note": "Offerti in CC-BY-SA 3.0 / GPL 3.0 / OGA-BY 3.0, con rinuncia dell'autore alla clausola DRM: "
                "si usa CC-BY-SA 3.0. I file BODY_* sono le basi LPC di Redshrike (README dell'archivio).",
    },
    "ulpc_robe": {
        "opera": "Female mage clothing set (veste femminile), via Universal LPC Spritesheet Character Generator",
        "autori": "Luke Mehl",
        "licenza": "CC-BY-SA-3.0",
        "fonte": "https://opengameart.org/content/female-mage-clothing-set",
        "prove": [EV2 + "oga_female-mage-clothing-set.html", EV0 + "ulpc_credits-metadata.js.txt", EV0 + "lpc_about.html"],
        "note": "Voce del concorso LPC 2012 (licenza del concorso: CC-BY-SA 3.0 e GPL 3.0, lpc_about.html); "
                "i metadati dei crediti ULPC per torso/clothes/robe riportano CC-BY-SA 3.0, GPL 3.0.",
    },
    "ulpc_hair": {
        "opera": "Capelli lunghi LPC (hair/long), via Universal LPC Spritesheet Character Generator",
        "autori": "Manuel Riecke (MrBeast), JaidynReiman",
        "licenza": "CC-BY-SA-3.0",
        "fonte": "https://opengameart.org/content/lpc-expanded-hair",
        "prove": [EV2 + "oga_lpc-expanded-hair.html", EV0 + "ulpc_credits-metadata.js.txt"],
        "note": "Metadati dei crediti ULPC per hair/long: CC-BY-SA 3.0, GPL 3.0 (originale di MrBeast nelle "
                "LPC Base Assets, animazioni estese di JaidynReiman).",
    },
    "skorpio": {
        "opera": "Skorpio's SciFi Sprite Pack (Armor2), base ridipinta di NOVE",
        "autori": "Skorpio",
        "licenza": "CC-BY-SA-3.0",
        "fonte": "https://opengameart.org/content/lpc-skorpios-scifi-sprite-pack",
        "prove": [EV0 + "oga_lpc-skorpios-scifi-sprite-pack.html", EV0 + "zip_skorpio_License.txt"],
        "note": "Offerto in CC-BY-SA 3.0 / GPL 3: si usa CC-BY-SA 3.0.",
    },
    "golem": {
        "opera": "[LPC] Golem, base ridipinta del Campanaro Sordo",
        "autori": "Stephen \"Redshrike\" Challener (grafica), William.Thompsonj (contributo)",
        "licenza": "CC-BY-3.0",
        "fonte": "https://opengameart.org/content/lpc-golem",
        "prove": [EV0 + "oga_lpc-golem.html"],
        "note": "Offerto in CC-BY 4.0 / CC-BY 3.0 / GPL / OGA-BY: si usa CC-BY 3.0, attribuzione come chiesta "
                "dalla pagina (Redshrike grafico, William.Thompsonj contributore). Nessuno share-alike: "
                "il derivato resta fuori da assets/sprites/lpc/.",
    },
    "campana": {
        "opera": "Bell",
        "autori": "SomebodyLarr",
        "licenza": "CC0-1.0",
        "fonte": "https://opengameart.org/content/bell",
        "prove": [EV0 + "oga_bell.html"],
        "note": "CC0. L'autore gradisce un credito facoltativo, che diamo.",
    },
}

W = "lpc_entry/png/"
SORGENTI = []  # (opera, percorso nel repo, archivio o None, membro o percorso diretto, url del file)


def _lpc(opera, nome, archivio, membro):
    SORGENTI.append((opera, f"assets/sprites/lpc/sorgenti/{nome}", archivio, membro, ARCHIVI[archivio][1]))


for anim in ("walkcycle", "slash", "hurt"):
    corpo = "BODY_human.png" if anim == "slash" else "BODY_male.png"
    for strato in (corpo, "FEET_plate_armor_shoes.png", "LEGS_plate_armor_pants.png", "TORSO_plate_armor_torso.png",
                   "TORSO_plate_armor_arms_shoulders.png", "HANDS_plate_armor_gloves.png", "HEAD_hair_blonde.png",
                   "TORSO_chain_armor_jacket_purple.png"):
        _lpc("wulax", f"wulax/{anim}/{strato}", "wulax", W + f"{anim}/{strato}")
_lpc("wulax", "wulax/slash192/WEAPON_longsword.png", "wulax_exp", "expansion_pack-0.04/png/192x192/slash/WEAPON_longsword.png")
for anim in ("walkcycle", "spellcast", "hurt"):
    _lpc("lpc_base", f"lpc_base/female_{anim}.png", "lpc_base", f"LPC Base Assets/sprites/people/female_{anim}.png")
_lpc("lpc_base", "lpc_base/CREDITS.TXT", "lpc_base", "LPC Base Assets/CREDITS.TXT")
for anim in ("Walk", "Shoot", "Hurt"):
    _lpc("skorpio", f"skorpio/Armor2{anim}.png", "skorpio", f"Skorpio's Pack/Characters/Armor2/Armor2{anim}.png")
_lpc("skorpio", "skorpio/License.txt", "skorpio", "Skorpio's Pack/License.txt")

# File singoli (non in archivio): percorso relativo alla cartella dei download, url, sha256 al download.
DIRETTI = [
    ("ulpc_robe", "assets/sprites/lpc/sorgenti/ulpc/robe_female_walk_blue.png", "sprites-ulpc-walk/robe_female_walk_blue.png",
     ULPC + "spritesheets/torso/clothes/robe/female/walk/blue.png", "51afb1fa208d95f10335f1c5992a668aaa26f8b877193a87e563a3acd03fa439"),
    ("ulpc_robe", "assets/sprites/lpc/sorgenti/ulpc/robe_female_spellcast_blue.png", "visivo/ulpc-lyra/torso_clothes_robe_female_spellcast_blue.png",
     ULPC + "spritesheets/torso/clothes/robe/female/spellcast/blue.png", "fb93c17c470bf46c625d5b7c4cacc71966bac2e3a233887d1e3729c52dee06f1"),
    ("ulpc_robe", "assets/sprites/lpc/sorgenti/ulpc/robe_female_hurt_blue.png", "visivo/ulpc-lyra/torso_clothes_robe_female_hurt_blue.png",
     ULPC + "spritesheets/torso/clothes/robe/female/hurt/blue.png", "1bb1fe0fbcf793464ae61df764e0c0ff6254d0a97a06d2d88c5e5ace5a2018d2"),
    ("ulpc_hair", "assets/sprites/lpc/sorgenti/ulpc/hair_long_adult_walk.png", "sprites-ulpc-walk/hair_long_adult_walk.png",
     ULPC + "spritesheets/hair/long/adult/walk.png", "e5017ce13b1788fb70e0268170cebff2819f5dbf3256a108189816b3f219bbb0"),
    ("ulpc_hair", "assets/sprites/lpc/sorgenti/ulpc/hair_long_adult_spellcast.png", "visivo/ulpc-lyra/hair_long_adult_spellcast.png",
     ULPC + "spritesheets/hair/long/adult/spellcast.png", "51ebbebdf682a19a75f8e213ce827e2b3b16bef2483c856f77bf0d0bf46cead2"),
    ("ulpc_hair", "assets/sprites/lpc/sorgenti/ulpc/hair_long_adult_hurt.png", "visivo/ulpc-lyra/hair_long_adult_hurt.png",
     ULPC + "spritesheets/hair/long/adult/hurt.png", "f6d439c621fd93512315245f000a9a018e5870a8e77b2f0b371bcc531e20fb21"),
    ("golem", "assets/sprites/sorgenti/golem-walk.png", "visivo/lpc-golem/golem-walk.png", OGA + "golem-walk.png",
     "417d2cecc79f59f68b3874162829603ccc172e3b5c4481434e9158db53a09c63"),
    ("golem", "assets/sprites/sorgenti/golem-atk.png", "visivo/lpc-golem/golem-atk.png", OGA + "golem-atk.png",
     "eeceb64be7a4b70f0ced9af02a43517d9ab9360e26e07cac4420525b8db1d525"),
    ("golem", "assets/sprites/sorgenti/golem-die.png", "sprites-golem-die/golem-die.png", OGA + "golem-die.png",
     "fd2885ccdbd14ad0b07e8d48bf7de1e920f2f8925d070a69b7251ad5752ddd4c"),
    ("campana", "assets/textures/sorgenti/bell-3.png", "visivo/oga-bell/bell-3.png", OGA + "bell-3.png",
     "d90f64912f302a3931f7ca95d0fe3ce6bb78bd6c6740a6e9377ec028816eaf34"),
]

# Prove di licenza scaricate in questo compito (pagine sorgente), copiate in docs/gate2/evidence/sprites/licenze/.
PROVE_NUOVE = [
    ("sprites-pagine/oga_female-mage-clothing-set.html", "https://opengameart.org/content/female-mage-clothing-set"),
    ("sprites-pagine/oga_lpc-expanded-hair.html", "https://opengameart.org/content/lpc-expanded-hair"),
    ("sprites-pagine/oga_lpc-character-bases.html", "https://opengameart.org/content/lpc-character-bases"),
]
LICENZA_TESTO = ("sprites-pagine/cc-by-sa-3.0_legalcode.txt", "https://creativecommons.org/licenses/by-sa/3.0/legalcode.txt",
                 "3f941b3b89cf7b8370ceb83cc76d2120d471b58735d8ca60238a751a48d7f72f")


def sha256(b):
    return hashlib.sha256(b).hexdigest()


def tutte():
    """Elenco uniforme: {opera, path, url, origine}."""
    out = []
    for opera, path, arch, membro, url in SORGENTI:
        out.append({"opera": opera, "path": path, "url": url, "origine": f"{Path(ARCHIVI[arch][0]).name}!{membro}"})
    for opera, path, rel, url, _ in DIRETTI:
        out.append({"opera": opera, "path": path, "url": url, "origine": Path(rel).name})
    return out


def importa(dl):
    dl = Path(dl)
    zips = {}
    for k, (rel, url, h) in ARCHIVI.items():
        b = (dl / rel).read_bytes()
        if sha256(b) != h:
            raise SystemExit(f"sha256 diverso per {rel}")
        zips[k] = zipfile.ZipFile(dl / rel)
    n = 0
    for opera, path, arch, membro, url in SORGENTI:
        data = zips[arch].read(membro)  # lettura per nome: nessun percorso dell'archivio tocca il disco
        dest = ROOT / path
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(data)
        n += 1
    for opera, path, rel, url, h in DIRETTI + [("", "assets/sprites/lpc/LICENSE", LICENZA_TESTO[0], LICENZA_TESTO[1], LICENZA_TESTO[2])]:
        b = (dl / rel).read_bytes()
        if sha256(b) != h:
            raise SystemExit(f"sha256 diverso per {rel}")
        dest = ROOT / path
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(b)
        n += 1
    for rel, url in PROVE_NUOVE:
        dest = ROOT / EV2 / Path(rel).name
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes((dl / rel).read_bytes())
    print(f"{n} file importati")


def verifica():
    mancanti = [s["path"] for s in tutte() if not (ROOT / s["path"]).is_file()]
    if mancanti:
        raise SystemExit("Sorgenti mancanti (lanciare fonti.py <cartella dei download>):\n" + "\n".join(mancanti))
    for o in OPERE.values():
        for p in o["prove"]:
            if not (ROOT / p).is_file():
                raise SystemExit(f"Prova di licenza assente: {p}")


if __name__ == "__main__":
    if len(sys.argv) > 1:
        importa(sys.argv[1])
    verifica()
    print(json.dumps({"sorgenti": len(tutte())}))

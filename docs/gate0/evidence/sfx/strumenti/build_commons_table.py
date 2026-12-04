import json
P = json.load(open("/home/user/Our-Last-Journey/docs/gate0/evidence/sfx/misure/prove_licenza.json"))
# slug (nome file raw senza 'raw_') -> (bisogni, titolo leggibile, autore, licenza, giudizio)
E = {
 "Sound_effect_of_cleaning_broken_and_shattered_glass_wav": ("N1", "Subhashish Panigrahi", "CC BY-SA 4.0", "DA SCARICARE (SA)"),
 "Wine_glass_ogg": ("N2", "hugh (pdsounds.org)", "PD-author (via pdsounds.org)", "DA VERIFICARE (PD dichiarato da terzi)"),
 "Binaural_Cuencos_de_Cuarzo_ogg": ("N2, N6", "Lufke", "CC BY-SA 4.0", "PRIORITARIO (ciotole di quarzo: 'cristallinita'), SA"),
 "Japanese_rin_played_as_friction_idiophone_ogg": ("N2, N6", "MichaelMaggs", "CC BY-SA 4.0", "PRIORITARIO, SA"),
 "Sound_recording_of_a_hand_forged_Nepalese_Full_Moon_singing_bowl_346_3_Hz_F4_wav": ("N2, N6", "JAMBATI eu", "CC BY 4.0", "PRIORITARIO (WAV, CC BY)"),
 "Samariter_Church_Bell_I_Es_ogg": ("N3", "Pete w. View", "CC BY-SA 4.0", "DA SCARICARE (SA)"),
 "Strike_of_the_hour_of_St_Georgen_church_in_St_Gallen_SG_01_wav": ("N3", "Matutinho (attribuzione: Martin Thurnherr)", "CC BY-SA 4.0", "DA SCARICARE (WAV, SA)"),
 "Campane_Dardine_Angelus_Mezzogiorno_wav": ("N3", "Cirolini P", "CC0", "PRIORITARIO (WAV, CC0, campane italiane)"),
 "Church_bells_dying_away_of_St_Ursula_Cologne_ogg": ("N3", "Teacoolish", "CC BY-SA 3.0", "RISERVA (coda di campane, SA)"),
 "141225_MF_Klingl_solo_ogg": ("N4", "Rongaman", "GFDL | CC BY-SA 3.0 (doppia, si sceglie CC BY-SA 3.0)", "RISERVA (SA)"),
 "R_hrenglocken_Windspiel_ogg": ("N5", "Sleepytomcat", "CC BY-SA 3.0 (de/unported) | GFDL", "PRIORITARIO per canne tubolari (SA)"),
 "Windglockenspiel_Koshi_ogg": ("N5, N6", "Membeth", "CC0", "PRIORITARIO (CC0)"),
 "Music_box_notes_1_ogg": ("N6", "Luisalvaz", "CC BY-SA 4.0", "PRIORITARIO per carillon (SA)"),
 "Winding_a_music_box_ogg": ("N6, N14", "ezwa (pdsounds.org)", "PD-author (via pdsounds.org)", "DA VERIFICARE (PD dichiarato da terzi)"),
 "Metal_Clanging_Noises_ogg": ("N7", "Camshaft64", "CC BY-SA 4.0", "DA SCARICARE (SA)"),
 "WWS_Blacksmith8217sanvil_ogg": ("N7", "Work With Sounds (progetto UE)", "CC BY 4.0", "PRIORITARIO (incudine, CC BY)"),
 "Campfire_sound_ambience_ogg": ("N9", "Glaneur de sons (Freesound, LicenseReview su Commons)", "CC BY 3.0", "DA SCARICARE"),
 "WWS_Fireoftheforge_ogg": ("N9", "Work With Sounds", "CC BY 4.0", "DA SCARICARE"),
 "Massie_Wireless_Station_PJ_Spark_Sound_ogg": ("N10", "Djringjr", "CC BY 4.0", "PRIORITARIO (scintillatore radio storico: scarica vera)"),
 "Electric_Shock_ogg": ("N10", "'NA', 'Taken from FreeSounds.org'", "CC BY-SA 4.0 dichiarata ma provenienza ignota", "SCARTATO (licenza ambigua / riciclata)"),
 "Water_drops_dripping_ogg": ("N11", "ZooFari", "CC BY-SA 3.0", "DA SCARICARE (SA)"),
 "Barbican_Conservatory_Sonic_Release_Part_A_hydrophone_in_pond_wav": ("N11", "AcousticSurveyArtLab", "CC BY-SA 4.0", "DA SCARICARE (idrofono, WAV, SA)"),
 "Underwater_sound_of_a_river_mp3": ("N11", "ComputerHotline", "CC BY 4.0", "RISERVA (MP3)"),
 "fs161691": ("N11", "Felix Blume (via Freesound)", "CC0", "RISERVA (delfini: solo come colore)"),
 "Howling_wind_ogg": ("N12", "Tvabutzku1234", "CC0", "PRIORITARIO (CC0)"),
 "Sound_of_cracking_ice_ogg": ("N1, N2", "Amada44", "CC BY-SA 3.0 | GFDL", "INTERESSANTE per 'Frattura' (ghiaccio che si spacca), SA"),
 "Pasos_en_escalera_de_caracol_ogg": ("N13", "Hippocampuz", "CC BY-SA 4.0", "DA SCARICARE (passi su scala a chiocciola, SA)"),
 "WWS_Wallclockwithweightticking_ogg": ("N14", "Work With Sounds", "CC BY 4.0", "PRIORITARIO (orologeria, CC BY)"),
 "223959_klankbeeld_pendulum_slow_ten_o_clock_wav": ("N14", "klankbeeld (via Freesound)", "CC BY 4.0", "DA SCARICARE (pendolo, WAV)"),
 "Tools_Ratchet_ogg": ("N14", "CapsLok", "CC0", "DA SCARICARE (cricchetto: base per ingranaggi)"),
 "Clockwork_ogg": ("N14", "n/d", "solo GFDL", "SCARTATO (GFDL non accettata)"),
 "fs415061": ("N5", "gsb1039", "CC0", "SCARTATO (realizzato in MuseScore: non e' una registrazione)"),
}
rows = []
for p in P:
    if p["tipo"] != "wikitext_commons": continue
    k = p["slug"]; need, aut, lic, g = E[k]
    rows.append((need.split(",")[0], f'| {need} | `{k}` | {aut} | {lic} | {p["url"]} | `{p["evidenza"].replace("docs/gate0/evidence/sfx/", "")}` sha256 `{p["sha256"]}` ({p["recuperato_utc"]}) | {g} |'))
rows.sort(key=lambda x: int(x[0][1:]))
out = "| Bisogni | File Commons (wikitext) | Autore | Licenza (dal wikitext) | URL scaricato (action=raw, HTTP 200) | Prova | Giudizio |\n|---|---|---|---|---|---|---|\n" + "\n".join(r for _, r in rows)
open("/tmp/claude-0/s/006553459578/scratchpad/work_sfx/commons_table.md", "w", encoding="utf-8").write(out + "\n")
print(len(rows), "righe")

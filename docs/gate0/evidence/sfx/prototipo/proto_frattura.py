"""proto_frattura.py -- builds the 'Frattura' prototype (~1.2 s) from 3 raw recordings + synthetic IR.
Writes exact commands to work_sfx/proto/proto_frattura_comandi.txt; outputs proto_frattura.wav (float) and proto_frattura.ogg."""
import subprocess, shlex, re, os, json
D = "/tmp/claude-0/s/006553459578/scratchpad/dl/sfx"; W = "/tmp/claude-0/s/006553459578/scratchpad/work_sfx/proto"
SRC = {
 "crack":  D + "/oga_glass_break_tinyworlds/original_glass_breaking.wav",   # OGA 'Glass Break' TinyWorlds/Till Behrend, CC0
 "shards": D + "/gs_glass_breaking/original.wav",                             # Commons 'Glass breaking (Gravity Sound).wav', CC BY 4.0
 "metal":  D + "/oga_metal_impact_bmaczero/original_bong1.wav",               # OGA 'Metal Impact Sounds' bong1.wav, BMacZero, CC0
 "ir":     W + "/ir_synth_cristallo.wav",                                     # synthetic IR (make_ir.py, seed 8), no third-party material
}
fc = ";".join([
 # L1 attacco/crepa: vetro CC0, -2 semitoni (x0.8909), HPF 180 Hz, dissolvenza esponenziale 0.3-1.0 s (la sorgente ha un taglio netto a ~0.95 s), -4 dB (la sorgente ha 23 campioni a fondo scala)
 "[0:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,atrim=0:1.0,asetpts=PTS-STARTPTS,asetrate=42763,aresample=48000,highpass=f=180,afade=t=out:st=0.3:d=0.7:curve=exp,volume=-4dB[crack]",
 # L2 schegge: Gravity Sound da 0.076 s, +5 semitoni (x1.3348), HPF 2.5 kHz, ritardo 20 ms, -6 dB
 "[1:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,atrim=0.076:0.56,asetpts=PTS-STARTPTS,asetrate=64070,aresample=48000,highpass=f=2500,adelay=20|20,volume=-6dB[shards]",
 # L3 'anello di cristallo': impatto metallico CC0 trasposto +19 semitoni (x3.0), HPF 400 Hz, eco multi-tap corta (pettine) per la cristallinita'
 "[2:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,atrim=0.029:2.1,asetpts=PTS-STARTPTS,asetrate=144000,aresample=48000,highpass=f=400,aecho=0.8:0.7:13|29|47:0.45|0.35|0.25,adelay=8|8,volume=-3dB[ring]",
 # L4 peso/sub: stesso impatto -12 semitoni (x0.5), LPF 600 Hz
 "[3:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,atrim=0.029:2.1,asetpts=PTS-STARTPTS,asetrate=24000,aresample=48000,lowpass=f=600,volume=-2dB[sub]",
 "[crack][shards][ring][sub]amix=inputs=4:normalize=0:duration=longest[dry]",
 "[dry]asplit=2[d1][d2]",
 # riverbero a convoluzione con IR sintetica (RT60 1.3 s)
 "[4:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo[irr]",
 "[d2][irr]afir=dry=1:wet=1:irgain=1[wet0]",
 "[wet0]volume=-8dB[wet]",
 "[d1][wet]amix=inputs=2:normalize=0:duration=first,acompressor=threshold=-18dB:ratio=3:attack=5:release=120:makeup=1,atrim=0:1.2,afade=t=out:st=0.85:d=0.35[out]",
])
cmd1 = ["ffmpeg", "-y", "-v", "error", "-i", SRC["crack"], "-i", SRC["shards"], "-i", SRC["metal"], "-i", SRC["metal"], "-i", SRC["ir"],
        "-filter_complex", fc, "-map", "[out]", "-c:a", "pcm_f32le", "-ar", "48000", W + "/proto_frattura_raw.wav"]
r = subprocess.run(cmd1, capture_output=True, text=True); assert r.returncode == 0, r.stderr
e = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", W + "/proto_frattura_raw.wav", "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
tp = float(re.findall(r"Peak:\s+([-\d.]+) dBFS", e)[-1])
gain = round(-1.3 - tp, 2)   # normalizzazione: true peak -> -1.3 dBTP (margine per la codifica Vorbis)
cmd2 = ["ffmpeg", "-y", "-v", "error", "-i", W + "/proto_frattura_raw.wav", "-af", "volume=%sdB" % gain, "-c:a", "pcm_f32le", W + "/proto_frattura.wav"]
subprocess.run(cmd2, check=True)
cmd3 = ["ffmpeg", "-y", "-v", "error", "-i", W + "/proto_frattura.wav", "-c:a", "libvorbis", "-q:a", "6", "-ar", "48000", W + "/proto_frattura.ogg"]
subprocess.run(cmd3, check=True)
with open(W + "/proto_frattura_comandi.txt", "w") as f:
    f.write("# Prototipo 'Frattura' - comandi esatti eseguiti (ffmpeg 6.1.1)\n# Sorgenti:\n")
    for k, v in SRC.items(): f.write("#   %s = %s\n" % (k, v))
    f.write("\n# 1) stratificazione + elaborazione + riverbero a convoluzione\n" + " ".join(shlex.quote(c) for c in cmd1) + "\n")
    f.write("\n# 2) normalizzazione: true peak misurato del grezzo = %.1f dBTP -> guadagno %+.2f dB (obiettivo -1.3 dBTP sul WAV, <= -1.0 dBTP dopo Vorbis)\n" % (tp, gain) + " ".join(shlex.quote(c) for c in cmd2) + "\n")
    f.write("\n# 3) codifica OGG Vorbis q6 48 kHz\n" + " ".join(shlex.quote(c) for c in cmd3) + "\n")
print("TP raw", tp, "gain", gain)

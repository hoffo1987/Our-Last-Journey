// Voce 1b-01 (PIANO_1B §1): gli identificativi interni seguono i nomi a schermo (D-27).
// Il test cerca in src/combat/, src/data/combat/ e sim/ gli identificativi VECCHI della tabella
// di §1 e fallisce se ne trova. La parola chiave `break` di JavaScript non è nella lista.
// Gli identificativi che §1 affida a una voce non ancora eseguita stanno in RINVIATI, con la
// voce che li toglie: finché ci sono il test li tollera, e quando spariscono chiede di spostarli
// fra i vietati (così l'elenco non invecchia in silenzio).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const ROOT = new URL('../', import.meta.url);
const DIRS = ['src/combat/', 'src/data/combat/', 'sim/'];

function sources() {
  const out = [];
  for (const d of DIRS) {
    for (const e of readdirSync(new URL(d, ROOT), { withFileTypes: true })) {
      if (e.isFile() && e.name.endsWith('.js')) out.push({ file: d + e.name, text: readFileSync(new URL(d + e.name, ROOT), 'utf8') });
    }
  }
  return out;
}

// [espressione, nome nuovo]. Il nome del file di test `test/timeline.c1.test.js` resta (PIANO_1B §0):
// è l'unica occorrenza ammessa di «timeline», e si toglie dal testo prima della ricerca.
const AMMESSI = [/test\/timeline\.c1\.test\.js/g];
const VIETATI = [
  [/frattura/i, "'affondo', RULES.affondo"],
  [/overclock/i, 'fuorigiri'],
  [/timeline/i, 'ordito (ordito.js, previewOrdito, maskOrdito, ordito: true, EV.INDUGIO, EV.SPRONE)'],
  [/previewSlots/, 'RULES.orditoSlots'],
  [/forcedBreak/, 'risonanza'],
  [/extraBreak/, 'extraRisonanza'],
  [/noBreak/, 'nonIntacca (motore), noInfranto (ablazione)'],
  [/breakPower/, 'intaccaSuDebolezza'],
  [/onBreak/, 'onInfranto'],
  [/\bbroken/i, 'infranto, infrantoDamageMult, EV.INFRANTO'],
  [/\bl_delay\b/, 'l_indugio'],
  [/\bl_haste\b/, 'l_sprone'],
  [/'call'|\bcall:/, 'chiama'],
  [/sordineWeakness/, 'tutteDebolezze'],
  [/extraSlot/, 'bersagliAnnunciati'],
  [/bossHp/, 'vitaBoss'],
  [/longBarrier/, 'indugioPiuUno'],
  [/ventRepair/, 'sfiatoRipara'],
  [/strongCounter/, 'contrattaccoForte'],
  // Voce 1b-02: quattro incontri, via la Sordina Grave.
  [/'E5'|\bE5:/, "'E4' (Malakor)"],
  [/sordina_grave|g_toll/, 'tolti (1b-02)'],
  // Voci 1b-12, 1b-13, 1b-17: fuori dal kit.
  [/k_brace|braceMult|selfBrace|\bBRACE\b|\bbraced\b/, 'tolto (1b-12: Saldo non è nel kit)'],
  [/applyCracked|crackedMult|crackedTurns|\bCRACKED\b|\bcracked\b/, 'tolto (1b-12: Incrinato non è nel kit)'],
  [/l_barrier|\bBARRIER\b|\bbarrier\b|absorbedByBarrier/, 'tolto (1b-13: Lyra non ha barriere)'],
  [/rimando/i, 'tolto (1b-13)'],
  [/\bember\b|\bREVIVE\b|'revive'|koAlly/, "tolto (1b-17: niente Scintilla d'Eco)"],
  // Voci 1b-03, 1b-04: via il Rintocco scriptato e i pavimenti di vita dei nemici del tutorial.
  [/s_first_toll|scriptedLeaveAt|leaveAtFraction|hpFloorUntilExhaust/, 'tolti (1b-04: entra c_rintocco_finale, nessuna vita imposta)'],
  // Voce 1b-05: la Vampata non ha prezzo di Registro o di Eclissi, e non è più «una per turno».
  [/vampataNotes|vampataAdvance|vampataRage|REGISTRO_BURN|ECLIPSE_FED|registro_burn|eclipse_fed|turnFlags\.vampata/, 'tolti (1b-05)'],
  // Voce 1b-06: F2 non aggiunge una casella; l'Ordito ha sempre RULES.orditoSlots caselle.
  [/orditoSlots\s*\(/, 'RULES.orditoSlots (costante)'],
];

// Identificativi di §1 che restano finché non si esegue la loro voce.
const RINVIATI = [
  [/stageAt/, "1b-07 / 1b-08 (via la Penombra; stadi 'ombra' e 'totalita' al posto di 1, 2, 3)"],
  [/flags\.vigil|vigilGauge|\bvigil\b/, '1b-11 (la veglia senza effetto)'],
  [/controcantoUses|gaugeCost/, '1b-11 (Controcanto in una casella, senza costo in Cadenza)'],
  [/lastHeroActor/, '1b-09 (eroe cancellato: criterio deterministico)'],
  [/notePower|maxNotes|REGISTRO_NOTE\b/, '1b-16 (Registro a tre righe: via le Note)'],
];

const pulito = (text) => AMMESSI.reduce((t, re) => t.replace(re, ''), text);

test('lessico degli identificativi: nessun nome vecchio di PIANO_1B §1 nel motore, nei dati, nel simulatore', () => {
  const trovati = [];
  for (const { file, text } of sources()) {
    const righe = pulito(text).split('\n');
    righe.forEach((riga, i) => {
      for (const [re, nuovo] of VIETATI) if (re.test(riga)) trovati.push(`${file}:${i + 1}: ${riga.trim().slice(0, 100)}  → ${nuovo}`);
    });
  }
  assert.deepEqual(trovati, [], `identificativi vecchi trovati:\n${trovati.join('\n')}`);
});

test('lessico degli identificativi: ogni nome rinviato esiste ancora (altrimenti va fra i vietati)', () => {
  const tutto = sources().map((s) => pulito(s.text)).join('\n');
  for (const [re, voce] of RINVIATI) assert.ok(re.test(tutto), `${re} non c'è più: spostalo fra i VIETATI (voce ${voce})`);
});

test('lessico degli identificativi: il file dell’Ordito si chiama ordito.js ed esporta le sei funzioni', async () => {
  const names = readdirSync(new URL('src/combat/', ROOT));
  assert.ok(names.includes('ordito.js') && !names.includes('timeline.js'));
  const m = await import('../src/combat/ordito.js');
  for (const f of ['tick', 'nextUnit', 'announcedRank', 'schedule', 'bringToFront', 'project']) assert.equal(typeof m[f], 'function', f);
});

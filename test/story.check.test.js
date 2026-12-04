// Il checker (tools/story/check.mjs): PASS sulla fixture corretta, FAIL su ogni difetto seminato
// apposta, e mai un PASS su un'esplorazione troncata.

import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkStory, loadLimits, loadLexicon, main } from '../tools/story/check.mjs';
import { exploreStory, scanCompiled } from '../tools/story/explore.mjs';
import { compiledGood, goodBeats, variantOfGood, compileDir, tempDir, GOOD } from './support/story.js';

const limits = loadLimits();
const lexicon = loadLexicon();
const run = (json, beats = goodBeats(), extra = {}) => checkStory({ json, beats, limits, lexicon, ...extra });
const failed = (report) => report.checks.filter((c) => !c.ok).map((c) => c.id);
const details = (report, id) => report.checks.find((c) => c.id === id).details.join('\n');
/** Compila la fixture con un difetto e la controlla. */
const withDefect = (edits, beats) => run(compileDir(variantOfGood(edits)), beats);

test('la fixture corretta passa tutti i controlli', () => {
  const report = run(compiledGood());
  assert.deepEqual(failed(report), []);
  assert.equal(report.ok, true);
  assert.deepEqual(report.warnings, []);
  assert.equal(report.esplorazione.troncata, false);
  assert.equal(report.esplorazione.nodi_raggiunti, report.esplorazione.nodi);
  assert.deepEqual(Object.keys(report.esplorazione.finali).sort(), ['A', 'B', 'C']);
  // I numeri del rapporto sono quelli contati a mano sulla fixture.
  const row = (beat, cat) => report.beat.find((b) => b.beat === beat && b.cat === cat).measured;
  assert.equal(row('P1.01', 'obbligatoria'), 30);
  assert.equal(row('P1.01', 'interfaccia'), 8);
  assert.equal(row('P1.01', 'battaglia'), 6);
  assert.equal(row('P1.02', 'opzionale'), 11);
  assert.equal(row('P3.05A', 'interfaccia'), 11);
  assert.deepEqual(report.varianti.map((v) => v.measured), [8, 6, 3, 12]);
  assert.deepEqual(report.percorsi.map((p) => [p.percorso, p.finale, p.parole]), [['minimo', 'A', 80], ['minimo', 'B', 70], ['completo', 'A', 103], ['completo', 'B', 93], ['completo', 'C', 89]]);
});

test('l\'esplorazione prova ogni esito dei comandi e ogni risposta del gioco', () => {
  const ex = exploreStory({ json: compiledGood(), maxStates: 100000 });
  const texts = ex.lines.map((l) => l.text);
  // I due rami della scelta su F1 (esito «kept» e gli altri).
  assert.ok(texts.includes('L\'ho tenuto nel Cantario.') && texts.includes('Il testo è bruciato.'));
  // Le tre risposte di nove_minutes.
  for (const t of ['Più di due ore insieme.', 'Più di un\'ora insieme.', 'Pochi minuti insieme.']) assert.ok(texts.includes(t), t);
  // Un Frammento custodito può essere stato incastonato nel frattempo: entrambe le battute.
  assert.ok(texts.includes('Ricordo ancora la scheggia.') && texts.includes('Fa male lo stesso.'));
  // Le battute di battaglia sono viste come a-parte, e solo quelle.
  assert.deepEqual(ex.lines.filter((l) => l.aside).map((l) => l.aside).sort(), ['batt_E1.apertura', 'batt_E1.ritirata', 'batt_E4_1', 'batt_E4_1']);
  // Stessa riga da strade diverse: una sola voce.
  assert.equal(texts.filter((t) => t === 'Si sale.').length, 1);
  assert.equal(texts.length, new Set(texts).size);
  // La fixture interroga i Frammenti anche con un argomento non letterale: vanno distinti tutti.
  assert.equal(scanCompiled(compiledGood()).queried.size, 7);
});

test('difetto: vicolo cieco (un ramo finisce senza dichiarare un finale)', () => {
  const report = withDefect([{ file: 'parti/atto3.ink', find: '~ fx("buio")\n~ ending("B")', replace: '~ fx("buio")' }]);
  assert.deepEqual(failed(report), ['N1.vicoli', 'N1.finali']);
  assert.match(details(report, 'N1.vicoli'), /senza dichiarare un finale.*percorso:.*scelta «Spezzare»/);
  assert.match(details(report, 'N1.finali'), /finale mai raggiunto: B/);
});

test('difetto: finale non dichiarato nei tag globali', () => {
  const report = withDefect([{ file: 'parti/atto3.ink', find: '~ ending("B")', replace: '~ ending("Z")' }]);
  assert.ok(failed(report).includes('N1.vicoli'));
  assert.match(details(report, 'N1.vicoli'), /finale «Z», che non è fra quelli dichiarati/);
});

test('difetto: knot irraggiungibile', () => {
  const report = withDefect([{ file: 'parti/atto3.ink', append: '\n=== orfano ===\nNessuno arriva qui. #chi: narratore #beat: P3.02 #cat: obbligatoria\n-> END\n' }]);
  assert.deepEqual(failed(report), ['N1.nodi']);
  assert.match(details(report, 'N1.nodi'), /mai raggiunto: orfano/);
});

test('difetto: stitch irraggiungibile e a-parte di un incontro che non esiste', () => {
  const a = withDefect([{ file: 'parti/atto1.ink', find: '= uscita\n', replace: '= cortile\nNon ci si arriva. #chi: narratore #beat: P1.02 #cat: opzionale\n-> giro\n\n= uscita\n' }]);
  assert.deepEqual(failed(a), ['N1.nodi']);
  assert.match(details(a, 'N1.nodi'), /mai raggiunto: spiazzo\.cortile/);
  const b = withDefect([{ file: 'parti/atto1.ink', find: '=== batt_E1 ===', replace: '=== batt_E9 ===' }]);
  assert.ok(failed(b).includes('N1.nodi'));
  assert.match(details(b, 'N1.nodi'), /batt_E9\.apertura/);
});

test('difetto: ciclo senza uscita', () => {
  const report = withDefect([{ file: 'parti/atto1.ink', find: '+ [uscita #ispezione: uscita] -> uscita', replace: '+ [uscita #ispezione: uscita] -> giro' }]);
  const f = failed(report);
  assert.ok(f.includes('N1.uscita') && f.includes('N1.finali') && f.includes('N1.nodi'), f.join(', '));
  assert.equal(report.checks.find((c) => c.id === 'N1.vicoli').ok, true); // non è un vicolo: si gira per sempre
  assert.match(report.checks.find((c) => c.id === 'N1.uscita').value, /^[1-9]/);
});

test('difetto: scelte tutte spente', () => {
  const report = withDefect([
    { file: 'parti/atto3.ink', find: '+ [Accendere #beat: P3.04 #cat: interfaccia] -> avviso', replace: '+ [Accendere #spenta #beat: P3.04 #cat: interfaccia] -> avviso' },
    { file: 'parti/atto3.ink', find: '+ [Spezzare #beat: P3.04 #cat: interfaccia] -> finale_b', replace: '+ [Spezzare #spenta #beat: P3.04 #cat: interfaccia] -> finale_b' },
  ]);
  assert.ok(failed(report).includes('N1.vicoli'));
  assert.match(details(report, 'N1.vicoli'), /Tutte le scelte aperte sono spente/);
});

test('difetto: riga senza tag', () => {
  const noBeat = withDefect([{ file: 'parti/atto1.ink', find: 'La seconda riga risponde alla prima. #chi: kaelen #beat: P1.01 #cat: obbligatoria', replace: 'La seconda riga risponde alla prima. #chi: kaelen #cat: obbligatoria' }]);
  assert.deepEqual(failed(noBeat), ['TAG.forma', 'N3.beat']);
  assert.match(details(noBeat, 'TAG.forma'), /ponte: «La seconda riga risponde alla prima\.»: manca il tag «beat»/);
  const bare = withDefect([{ file: 'parti/atto2.ink', find: 'Si sale. #chi: nove #beat: P2.01 #cat: obbligatoria', replace: 'Si sale.' }]);
  const d = details(bare, 'TAG.forma');
  for (const k of ['chi', 'beat', 'cat']) assert.match(d, new RegExp(`montacarichi: «Si sale\\.»: manca il tag «${k}»`));
});

test('difetto: tag sbagliati (parlante, beat, categoria, chiave, scelta)', () => {
  const cases = [
    ['#chi: kaelen #beat: P1.01 #cat: obbligatoria\n~ walk', '#chi: brenn #beat: P1.01 #cat: obbligatoria\n~ walk', /parlante non dichiarato «brenn»/],
    ['#chi: kaelen #beat: P1.01 #cat: obbligatoria\n~ walk', '#chi: kaelen #beat: P9.99 #cat: obbligatoria\n~ walk', /il beat «P9\.99» non esiste/],
    ['#chi: kaelen #beat: P1.01 #cat: obbligatoria\n~ walk', '#chi: kaelen #beat: P1.01 #cat: importante\n~ walk', /categoria sconosciuta «importante»/],
    ['#chi: kaelen #beat: P1.01 #cat: obbligatoria\n~ walk', '#chi: kaelen #beat: P1.01 #cat: obbligatoria #tono: secco\n~ walk', /tag sconosciuto «tono»/],
    ['#chi: kaelen #beat: P1.01 #cat: obbligatoria\n~ walk', '#chi: kaelen #beat: V.01 #cat: obbligatoria\n~ walk', /«V\.01» è una variante/],
    ['#chi: kaelen #beat: P1.01 #cat: obbligatoria\n~ walk', '#chi: kaelen #beat: P1.01 #cat: battaglia\n~ walk', /«battaglia» vale solo nei nodi batt_/],
    ['La campana non ha batacchio. #chi: narratore #beat: P1.02 #cat: opzionale', 'La campana non ha batacchio. #chi: narratore #beat: P1.02 #cat: obbligatoria', /«obbligatoria» in un beat opzionale/],
    ['+ [campana #ispezione: campana] -> campana', '+ [campana #beat: P1.02 #cat: interfaccia] -> campana', /Scelte di dialogo e ispezioni nello stesso punto/],
  ];
  for (const [find, replace, expected] of cases) {
    const report = withDefect([{ file: 'parti/atto1.ink', find, replace }]);
    assert.ok(failed(report).includes('TAG.forma'), String(expected));
    assert.match(details(report, 'TAG.forma'), expected);
  }
  const choice = withDefect([{ file: 'parti/atto2.ink', find: '* [Resta #beat: P2.01 #cat: interfaccia]', replace: '* [Resta #cat: interfaccia]' }]);
  assert.match(details(choice, 'TAG.forma'), /scelta «Resta»: manca il tag «beat»/);
  const label = withDefect([{ file: 'parti/atto1.ink', find: '#etichetta: incastona', replace: '#etichetta: brucia' }]);
  assert.match(details(label, 'TAG.forma'), /etichetta sconosciuta «brucia»/);
});

test('difetto: una battuta di battaglia fuori categoria', () => {
  const report = withDefect([{ file: 'parti/atto1.ink', find: 'Indietro, adesso. #chi: lyra #beat: P1.01 #cat: battaglia', replace: 'Indietro, adesso. #chi: lyra #beat: P1.01 #cat: obbligatoria' }]);
  assert.match(details(report, 'TAG.forma'), /una riga in batt_E1\.ritirata è una battuta di battaglia/);
});

test('difetto: conteggio di parole diverso da beats.json', () => {
  // Una parola in più nel copione.
  const longer = withDefect([{ file: 'parti/atto1.ink', find: 'La seconda riga risponde alla prima.', replace: 'La seconda riga risponde subito alla prima.' }]);
  assert.deepEqual(failed(longer), ['N3.beat']);
  assert.match(details(longer, 'N3.beat'), /P1\.01: 31 parole «obbligatoria» nel copione, 30 in beats\.json \(scostamento \+1\)/);
  assert.equal(longer.beat.find((b) => b.beat === 'P1.01' && b.cat === 'obbligatoria').delta, 1);
  // Il copione è giusto, la dichiarazione no.
  const beats = goodBeats();
  beats.beats.find((b) => b.id === 'P2.02').parole_opzionali = 20;
  beats.varianti.find((v) => v.id === 'V.02').parole = 5;
  const declared = run(compiledGood(), beats);
  assert.deepEqual(failed(declared), ['N3.beat']);
  assert.match(details(declared, 'N3.beat'), /P2\.02: 12 parole «opzionale» nel copione, 20 in beats\.json \(scostamento -8\)/);
  assert.match(details(declared, 'N3.beat'), /V\.02: 6 parole di variante nel copione, 5 in beats\.json \(scostamento \+1\)/);
  // I totali del rapporto seguono il copione, non la dichiarazione.
  assert.equal(declared.percorsi.find((p) => p.percorso === 'completo' && p.finale === 'A').parole, 103);
  assert.equal(declared.percorsi.find((p) => p.percorso === 'completo' && p.finale === 'A').dichiarate, 111);
});

test('difetto: beat che dichiara parole senza testo, e testo in un beat che non ne dichiara', () => {
  const beats = goodBeats();
  beats.beats.find((b) => b.id === 'P3.06').parole_obbligatorie = 9;
  const missing = run(compiledGood(), beats);
  assert.match(details(missing, 'N3.beat'), /P3\.06: beats\.json dichiara 9 parole «obbligatoria», il copione non ne ha/);
  const extra = withDefect([{ file: 'parti/atto3.ink', find: 'Adesso bisogna scegliere. #chi: lyra #beat: P3.04', replace: 'Adesso bisogna scegliere. #chi: lyra #beat: P3.03' }]);
  assert.match(details(extra, 'N3.beat'), /P3\.03: il copione ha 3 parole «obbligatoria», beats\.json non ne dichiara/);
  assert.match(details(extra, 'N3.beat'), /P3\.04: beats\.json dichiara 3 parole «obbligatoria», il copione non ne ha/);
});

test('difetto: testo di un atto che il copione non dichiara', () => {
  const report = withDefect([{ file: 'prova.ink', find: '# atti: 1, 2, 3', replace: '# atti: 1, 2' }]);
  assert.ok(failed(report).includes('TAG.forma'));
  assert.match(details(report, 'TAG.forma'), /il beat P3\.02 è dell'atto 3, che il copione non dichiara/);
  assert.match(report.copertura, /atti 1, 2 misurati sul copione, il resto dichiarato/);
});

test('difetto: termine fuori Lessico e nomi vietati', () => {
  const synonym = withDefect([{ file: 'parti/atto1.ink', find: 'Il testo del Frammento sta in questa riga.', replace: 'Il testo del Residuo sta in questa riga.' }]);
  assert.deepEqual(failed(synonym), ['LES.termini']);
  assert.match(details(synonym, 'LES.termini'), /«Residuo» è vietato \(NARRATIVA §12\); al suo posto: Frammento/);
  const old = withDefect([{ file: 'parti/atto2.ink', find: 'La sala si apre dopo la prova.', replace: 'La Timeline si apre dopo la prova.' }]);
  assert.match(details(old, 'LES.termini'), /«Timeline» è vietato \(D-27\); al suo posto: Ordito/);
  const invented = withDefect([{ file: 'parti/atto2.ink', find: 'La sala si apre dopo la prova.', replace: 'La sala del Sigillo si apre adesso.' }]);
  assert.deepEqual(failed(invented), ['LES.termini']);
  assert.match(details(invented, 'LES.termini'), /«Sigillo» ha la maiuscola ma non è nel Lessico né fra i nomi ammessi/);
  const lower = withDefect([{ file: 'parti/atto2.ink', find: 'Si sale. #chi: nove', replace: 'Sale Nove. #chi: nove' }]);
  assert.match(details(lower, 'LES.termini'), /«Nove» ha la maiuscola/);
  const inChoice = withDefect([{ file: 'parti/atto2.ink', find: '* [Resta #beat', replace: '* [Overclock #beat' }]);
  assert.match(details(inChoice, 'LES.termini'), /scelta «Overclock»: «Overclock» è vietato/);
});

test('difetto: categoria smentita dal grafo', () => {
  // Una riga «obbligatoria» su un ramo che si può saltare.
  const skippable = withDefect([{ file: 'parti/atto2.ink', find: 'Resto volentieri ad ascoltare. #chi: lyra #beat: P2.02 #cat: opzionale', replace: 'Resto volentieri ad ascoltare. #chi: lyra #beat: P2.01 #cat: obbligatoria' }]);
  assert.ok(failed(skippable).includes('TAG.categorie'));
  assert.match(details(skippable, 'TAG.categorie'), /brace: «Resto volentieri ad ascoltare\.»: marcata «obbligatoria» nel beat P2\.01, ma il finale .* si raggiunge senza leggerla/);
  // Una riga «opzionale» da cui si passa per forza.
  const forced = withDefect([{ file: 'parti/atto2.ink', find: 'Si sale. #chi: nove #beat: P2.01 #cat: obbligatoria', replace: 'Si sale. #chi: nove #beat: P2.01 #cat: opzionale' }]);
  assert.ok(failed(forced).includes('TAG.categorie'));
  assert.match(details(forced, 'TAG.categorie'), /«Si sale\.»: marcata «opzionale», ma non c'è modo di arrivare al finale/);
  // Il testo di un finale vale per il suo finale soltanto: la fixture corretta non lo segnala.
  assert.equal(run(compiledGood()).checks.find((c) => c.id === 'TAG.categorie').ok, true);
});

test('difetto: battute troppo lunghe', () => {
  const battle = withDefect([{ file: 'parti/atto1.ink', find: 'Tre passi sono troppi.', replace: 'Tre passi sono troppi, quattro passi sono anche peggio.' }]);
  assert.ok(failed(battle).includes('N3.lunghezza'));
  assert.match(details(battle, 'N3.lunghezza'), /9 parole in una battuta di battaglia/);
  const long = `${'parola '.repeat(25)}fine.`;
  const dialog = withDefect([{ file: 'parti/atto2.ink', find: 'Ci sediamo un momento.', replace: long }]);
  assert.match(details(dialog, 'N3.lunghezza'), /26 parole in una battuta/);
});

test('difetto: tetti di N3 superati', () => {
  const tight = { ...limits, values: { ...limits.values, 'N3.riga1': 79, 'N3.riga2': 102, 'N3.riga3': 131, 'N3.battaglia': 13 } };
  const report = checkStory({ json: compiledGood(), beats: goodBeats(), limits: tight, lexicon });
  assert.deepEqual(failed(report), ['N3.riga1', 'N3.riga2', 'N3.riga3', 'N3.battaglia']);
  const exact = { ...limits, values: { ...limits.values, 'N3.riga1': 80, 'N3.riga2': 103, 'N3.riga3': 132, 'N3.battaglia': 14 } };
  assert.deepEqual(failed(checkStory({ json: compiledGood(), beats: goodBeats(), limits: exact, lexicon })), []);
});

test('difetto: tempi fuori dai vincoli quando il testo cresce', () => {
  const beats = goodBeats();
  beats.beats.find((b) => b.id === 'P1.01').combattimento_s = 400;
  const report = run(compiledGood(), beats);
  assert.deepEqual(failed(report), ['T1.completo', 'T1.ripresa', 'T1.minimo', 'T2.atto1']);
});

test('difetto: il copione legge l\'indice dei turni', () => {
  const report = withDefect([{ file: 'parti/atto2.ink', find: '~ patto = true', replace: '~ patto = TURNS_SINCE(-> cattedrale) >= 0' }]);
  assert.ok(failed(report).includes('N1.turni'));
});

test('difetto: errore di esecuzione nel copione', () => {
  const report = withDefect([{ file: 'parti/atto1.ink', find: '~ walk("kaelen", 2, -1)', replace: '~ walk("kaelen", "due", -1)' }]);
  assert.ok(failed(report).includes('N1.errori'));
  assert.match(details(report, 'N1.errori'), /walk: argomento 2 non valido/);
});

test('il caso nel copione è un avviso, non un errore', () => {
  const report = withDefect([{ file: 'parti/atto2.ink', find: 'Ci sediamo un momento.', replace: '{~Ci sediamo un momento.|Sediamoci un momento qui.}' }]);
  assert.equal(report.warnings.length, 1);
  assert.match(report.warnings[0], /seme è fisso/);
});

test('un\'esplorazione troncata non è mai un PASS', () => {
  const report = run(compiledGood(), goodBeats(), { maxStates: 40 });
  assert.equal(report.ok, false);
  assert.equal(report.esplorazione.troncata, true);
  // Solo ciò che non dipende dal grafo può restare PASS: ogni numero misurato è parziale.
  const free = ['P.tetti', 'P.intestazione', 'N1.turni', 'N1.sequenze'];
  assert.deepEqual(report.checks.filter((c) => c.ok).map((c) => c.id), free);
  for (const c of report.checks.filter((x) => !free.includes(x.id) && x.id !== 'N1.esplorazione')) {
    assert.match(c.value, /PARZIALE: esplorazione troncata/, c.id);
    assert.match(c.details[0], /grafo visto a metà/, c.id);
    assert.ok(!c.details.includes('tutto misurato sul copione'), c.id);
  }
  assert.match(report.copertura, /^PARZIALE/);
  assert.match(details(report, 'N1.esplorazione'), /il grafo NON è stato visto tutto/);
  // Con il limite a 25 le parole misurate sono meno di quelle vere (79 contro 80 sul minimo): mai un PASS.
  const tiny = run(compiledGood(), goodBeats(), { maxStates: 25 });
  for (const id of ['N3.riga1', 'N3.riga2', 'N3.riga3', 'N3.riga4', 'N3.battaglia', 'N3.lunghezza', 'N3.beat', 'T1.completo', 'T3.lettura', 'LES.termini', 'N1.errori', 'TAG.forma']) {
    assert.equal(tiny.checks.find((c) => c.id === id).ok, false, id);
  }
  // Al limite esatto degli stati necessari passa.
  const full = run(compiledGood());
  assert.equal(run(compiledGood(), goodBeats(), { maxStates: full.esplorazione.stati }).ok, true);
  assert.equal(run(compiledGood(), goodBeats(), { maxStates: full.esplorazione.stati - 1 }).ok, false);
});

// ------------------------------------------------------------------ copioni piccoli, scritti qui

const HEAD = `# storia: f
# gruppo: prova
# atti: 1
# finali: FINALI
# parlante: narratore =
EXTERNAL ending(id)
EXTERNAL battle(id)
VAR x = false
VAR n = 0
-> inizio
`;
/** Compila un copione scritto nel test. */
function inkOf(body, finali = 'A') {
  const dir = tempDir();
  writeFileSync(join(dir, 'f.ink'), HEAD.replace('FINALI', finali) + body);
  return compileDir(dir, 'f.ink');
}
/**
 * beats.json minimo: [id, percorso, obbligatorie, opzionali, interfaccia, secondi di combattimento].
 * `forme` = { beat: parole }: le voci «F.<beat>» di «varianti», cioè le forme alternative delle
 * righe con testo condizionale di quel beat (il campo del beat porta la più lunga di ogni riga).
 */
function beatsOf(rows, forme = {}) {
  const model = goodBeats();
  return {
    ...model,
    varianti: Object.entries(forme).map(([id, parole]) => ({ id: `F.${id}`, parole, nota: `Forme alternative delle righe condizionali di ${id}.` })),
    beats: rows.map(([id, percorso, o = 0, z = 0, i = 0, s = 0]) => ({ ...model.beats[0], id, atto: 1, percorso, parole_obbligatorie: o, parole_opzionali: z, parole_interfaccia_bloccante: i, parole_battaglia: 0, combattimento_s: s, puzzle_s: 0, attraversamento_s: 0, decisioni_frammento: 0, scelta_finale: false, fase_boss: null })),
  };
}
const check = (report, id) => report.checks.find((c) => c.id === id);

test('una scelta con il testo condizionale: ogni forma è contata e letta dal Lessico', () => {
  const json = inkOf(`=== inizio ===
Apertura. #chi: narratore #beat: X.01 #cat: obbligatoria
* [Sì #beat: X.01 #cat: interfaccia]
  ~ x = true
* [No #beat: X.01 #cat: interfaccia]
- -> bivio
= bivio
* [{x:Vai con la Timeline del Zorgon|Resta} #beat: X.01 #cat: interfaccia] -> fine
= fine
~ ending("A")
-> END
`);
  const ex = exploreStory({ json, maxStates: 1000 });
  assert.deepEqual(ex.choices.map((c) => c.text).sort(), ['No', 'Resta', 'Sì', 'Vai con la Timeline del Zorgon']);
  // Il beat dichiara la forma più lunga di ogni scelta (1 + 1 + 6), la voce «F.X.01» l'altra forma (1).
  // Dichiarando la forma corta (3 parole) il conto non torna.
  const short = run(json, beatsOf([['X.01', 'obbligatorio', 1, 0, 3]], { 'X.01': 1 }));
  assert.equal(check(short, 'N3.beat').ok, false);
  assert.match(details(short, 'N3.beat'), /X\.01: 8 parole «interfaccia» nel copione, 3 in beats\.json/);
  // Né dichiarando la somma di tutte le forme nel campo del beat: sul percorso se ne legge una.
  const summed = run(json, beatsOf([['X.01', 'obbligatorio', 1, 0, 9]]));
  assert.equal(check(summed, 'N3.beat').ok, false);
  assert.match(details(summed, 'N3.beat'), /X\.01: 8 parole «interfaccia» nel copione, 9 in beats\.json/);
  assert.match(details(summed, 'N3.beat'), /aggiungi a «varianti» la voce «F\.X\.01» con 1 parole/);
  const report = run(json, beatsOf([['X.01', 'obbligatorio', 1, 0, 8]], { 'X.01': 1 }));
  assert.equal(check(report, 'N3.beat').ok, true);
  assert.equal(report.beat.find((b) => b.cat === 'interfaccia').measured, 8);
  assert.deepEqual(report.varianti, [{ id: 'F.X.01', measured: 1, declared: 1, delta: 0 }]);
  // Sul minimo si leggono «Apertura.», le due etichette della prima scelta e una forma della seconda: al più 9.
  assert.equal(check(report, 'N3.riga1').value, '9 parole');
  // Tutta l'interfaccia scritta: le quattro etichette.
  assert.equal(check(report, 'N3.riga4').value, '9 parole');
  assert.equal(check(report, 'LES.termini').ok, false);
  assert.match(details(report, 'LES.termini'), /scelta «Vai con la Timeline del Zorgon»: «Timeline» è vietato/);
  assert.match(details(report, 'LES.termini'), /«Zorgon» ha la maiuscola/);
});

test('una riga con il testo condizionale: ogni forma è una voce; la stessa forma con tag accessori diversi si conta una volta', () => {
  const report = withDefect([
    { file: 'parti/atto3.ink', find: '+ [Spezzare #beat: P3.04 #cat: interfaccia] -> finale_b', replace: '+ [Spezzare #beat: P3.04 #cat: interfaccia {patto: #tono: grave}] -> finale_b' },
  ]);
  // Il tag in più c'è solo con il patto: va visto (TAG.forma), ma «Spezzare» resta una parola sola.
  assert.deepEqual(failed(report), ['TAG.forma']);
  assert.match(details(report, 'TAG.forma'), /scelta «Spezzare»: tag sconosciuto «tono»/);
  assert.equal(report.beat.find((b) => b.beat === 'P3.04' && b.cat === 'interfaccia').measured, 3);
});

test('difetto: il testo di un finale imposto a tutti, e interfaccia inevitabile in un beat opzionale', () => {
  const json = inkOf(`=== inizio ===
Apertura comune a tutti. #chi: narratore #beat: X.01 #cat: obbligatoria
Questa riga del finale la leggono tutti quanti prima di scegliere. #chi: narratore #beat: X.C #cat: obbligatoria
Avviso inevitabile ma messo in un beat opzionale. #chi: narratore #beat: X.02 #cat: interfaccia
* [Accendi #beat: X.01 #cat: interfaccia] -> fa
* [Spezza #beat: X.01 #cat: interfaccia] -> fb
* [Racconta #beat: X.01 #cat: interfaccia] -> fc
=== fa ===
Fine prima. #chi: narratore #beat: X.A #cat: obbligatoria
~ ending("A")
-> END
=== fb ===
Fine seconda. #chi: narratore #beat: X.B #cat: obbligatoria
~ ending("B")
-> END
=== fc ===
Fine terza. #chi: narratore #beat: X.C #cat: obbligatoria
~ ending("C")
-> END
`, 'A, B, C');
  const report = run(json, beatsOf([['X.01', 'obbligatorio', 4, 0, 3], ['X.02', 'opzionale', 0, 0, 8], ['X.A', 'finale:A', 2], ['X.B', 'finale:B', 2], ['X.C', 'finale:C', 13]]));
  // beats.json è coerente con i tag: senza la verifica sul grafo il minimo direbbe 9 parole, lette 28.
  assert.equal(check(report, 'N3.beat').ok, true);
  assert.equal(check(report, 'TAG.categorie').ok, false);
  const d = details(report, 'TAG.categorie');
  assert.match(d, /«Questa riga del finale.*sta nel beat X\.C \(finale:C\), ma la legge per forza anche chi arriva al finale/);
  assert.match(d, /«Avviso inevitabile.*sta nel beat opzionale X\.02, ma non c'è modo di arrivare al finale/);
  assert.equal(check(report, 'TAG.categorie').details.length, 2); // le tre righe dei finali sono al loro posto
});

test('difetto: il testo di una scelta inevitabile in un beat opzionale, o nel beat di un finale che il copione non dichiara', () => {
  const a = withDefect([{ file: 'parti/atto2.ink', find: '* [Resta #beat: P2.01 #cat: interfaccia]', replace: '* [Resta #beat: P2.02 #cat: interfaccia]' }]);
  assert.ok(failed(a).includes('TAG.categorie'));
  assert.match(details(a, 'TAG.categorie'), /cattedrale: scelta «Resta»: sta nel beat opzionale P2\.02/);
  // L'avviso del finale A si può leggere e poi tornare indietro verso B: è evitabile per B, quindi è al suo posto.
  assert.equal(check(run(compiledGood()), 'TAG.categorie').ok, true);
  const json = inkOf(`=== inizio ===
Riga del finale sbagliato. #chi: narratore #beat: X.B #cat: obbligatoria
~ ending("A")
-> END
`);
  const b = run(json, beatsOf([['X.B', 'finale:B', 4]]));
  assert.match(details(b, 'TAG.categorie'), /sta nel beat X\.B \(finale:B\), ma il copione non dichiara il finale B/);
});

const LOOP = (campana, fuori = '') => `=== inizio ===
Apertura. #chi: narratore #beat: X.01 #cat: obbligatoria
-> giro
= giro
+ [campana #ispezione: campana] -> campana
+ [uscita #ispezione: uscita] -> fuori
= campana
${campana}
-> giro
= fuori
${fuori}
~ ending("A")
-> END
`;
const LOOP_BEATS = (opz) => beatsOf([['X.01', 'obbligatorio', 1], ['X.02', 'opzionale', 0, opz]]);

test('difetto: testo che cambia da solo a ogni visita ({a|b}, {&…}, {!…})', () => {
  // Fuori da un giro la seconda forma non la mostra nessun percorso: non è contata né letta dal Lessico.
  const once = inkOf(`=== inizio ===
Apertura. #chi: narratore #beat: X.01 #cat: obbligatoria
{Prima forma della riga.|Seconda forma scritta con la Timeline del Zorgon.} #chi: narratore #beat: X.01 #cat: obbligatoria
~ ending("A")
-> END
`);
  assert.equal(scanCompiled(once).sequence, true);
  const r = run(once, beatsOf([['X.01', 'obbligatorio', 5]]));
  assert.equal(check(r, 'N1.sequenze').ok, false);
  assert.match(details(r, 'N1.sequenze'), /sequenza in inizio/);
  assert.equal(r.ok, false);
  // Dentro un giro ripetibile l'esplorazione finisce lo stesso, in pochi stati, e vede tutte le forme.
  for (const [seq, forms] of [['{Uno due.|Tre quattro cinque.|Sei.}', 3], ['{&Uno due.|Tre quattro cinque.}', 2], ['{!Uno due.|Tre quattro cinque.}', 2]]) {
    const json = inkOf(LOOP(`${seq} #chi: narratore #beat: X.02 #cat: opzionale`));
    const ex = exploreStory({ json, maxStates: 2000 });
    assert.equal(ex.truncated, false, seq);
    assert.ok(ex.stateCount < 40, `${seq}: ${ex.stateCount} stati`);
    assert.equal(ex.lines.length, 1 + forms, seq);
    const rep = run(json, LOOP_BEATS(6), { maxStates: 2000 });
    assert.equal(check(rep, 'N1.sequenze').ok, false, seq);
    assert.match(details(rep, 'N1.sequenze'), /sequenza in inizio\.campana/);
    assert.equal(check(rep, 'N1.esplorazione').ok, true, seq);
  }
  // La fixture corretta non ne ha, e il caso ({~…}) resta un avviso.
  assert.equal(check(run(compiledGood()), 'N1.sequenze').ok, true);
  assert.equal(scanCompiled(compiledGood()).sequence, false);
});

test('leggere «ci sono stato?» dentro un giro ripetibile non rende infinita l\'esplorazione', () => {
  const cases = [
    ['{ campana: Hai guardato la campana. #chi: narratore #beat: X.02 #cat: opzionale }', ['Hai guardato la campana.']],
    ['{ not campana: Non hai guardato. #chi: narratore #beat: X.02 #cat: opzionale }', ['Non hai guardato.']],
    // Una soglia scritta: la riga compare solo alla terza visita, e l'esplorazione deve arrivarci.
    ['{ campana >= 3: Tre volte almeno. #chi: narratore #beat: X.02 #cat: opzionale }', ['Tre volte almeno.']],
    ['{ campana == 2: Due volte esatte. #chi: narratore #beat: X.02 #cat: opzionale }', ['Due volte esatte.']],
  ];
  for (const [fuori, expected] of cases) {
    const json = inkOf(LOOP('La campana tace. #chi: narratore #beat: X.02 #cat: opzionale', fuori));
    const ex = exploreStory({ json, maxStates: 2000 });
    assert.equal(ex.truncated, false, fuori);
    assert.ok(ex.stateCount < 40, `${fuori}: ${ex.stateCount} stati`);
    for (const t of expected) assert.ok(ex.lines.some((l) => l.text === t), t);
    assert.deepEqual(ex.growth, []);
  }
  const report = run(inkOf(LOOP('La campana tace. #chi: narratore #beat: X.02 #cat: opzionale', cases[0][0])), LOOP_BEATS(7));
  for (const id of ['N1.esplorazione', 'N1.nodi', 'N1.uscita', 'N1.finali', 'TAG.categorie', 'N3.beat']) assert.equal(check(report, id).ok, true, id);
});

test('un valore che cresce a ogni giro: l\'esplorazione è troncata e il rapporto ne dice la causa', () => {
  // Il contatore stampato non si può ridurre a una soglia: ogni giro è uno stato nuovo.
  const printed = run(inkOf(LOOP('La campana tace. #chi: narratore #beat: X.02 #cat: opzionale', 'Guardata {campana} volte. #chi: narratore #beat: X.02 #cat: opzionale')), LOOP_BEATS(6), { maxStates: 300 });
  assert.equal(printed.esplorazione.troncata, true);
  assert.match(details(printed, 'N1.esplorazione'), /Non convergono: visite inizio\.campana/);
  const counter = run(inkOf(LOOP('~ n = n + 1\nLa campana tace. #chi: narratore #beat: X.02 #cat: opzionale')), LOOP_BEATS(3), { maxStates: 300 });
  assert.equal(counter.esplorazione.troncata, true);
  assert.match(details(counter, 'N1.esplorazione'), /Non convergono: variabile n/);
  assert.match(details(counter, 'N1.esplorazione'), /STORIA_CONVENZIONI §11/);
});

// ------------------------------------------------------------------ riga con testo condizionale

/** I controlli falliti, senza i tempi: un copione di poche righe è per forza fuori dalle bande di T1–T3. */
const failedText = (report) => failed(report).filter((id) => !/^T\d\./.test(id));

const COND = (riga, tags) => `=== inizio ===
Apertura. #chi: narratore #beat: X.01 #cat: obbligatoria
* [Prometti #beat: X.01 #cat: interfaccia]
  ~ x = true
* [Taci #beat: X.01 #cat: interfaccia]
- ${riga} #chi: narratore ${tags}
~ ending("A")
-> END
`;

test('una riga con testo condizionale è una riga sola: obbligatoria se nessun percorso evita tutte le sue forme', () => {
  // Chi arriva alla fine legge una delle due forme: la riga è inevitabile, marcata bene.
  for (const riga of [
    'Lyra ti guarda {x: con fiducia|in silenzio}.',
    '{x: Con fiducia|In silenzio} Lyra ti guarda.', // le due forme cominciano con testi diversi
    '{x: Con fiducia Lyra|In silenzio Lyra} ti {x:guarda|osserva}.',
  ]) {
    // Le due forme hanno cinque parole: il beat ne dichiara una (1 + 5), «F.X.01» l'altra.
    const ok = run(inkOf(COND(riga, '#beat: X.01 #cat: obbligatoria')), beatsOf([['X.01', 'obbligatorio', 6, 0, 2]], { 'X.01': 5 }));
    assert.deepEqual(failedText(ok), [], riga);
    // La stessa riga marcata «opzionale»: si legge sul minimo e non si conterebbe.
    const bad = run(inkOf(COND(riga, '#beat: X.01 #cat: opzionale')), beatsOf([['X.01', 'obbligatorio', 1, 5, 2]], { 'X.01': 5 }));
    assert.deepEqual(failedText(bad), ['TAG.categorie'], riga);
    assert.match(details(bad, 'TAG.categorie'), /\(riga con 2 forme\): marcata «opzionale», ma non c'è modo di arrivare al finale A senza leggerla/);
    assert.equal(check(bad, 'TAG.categorie').details.length, 1);
    // E in un beat opzionale: lo stesso.
    const scope = run(inkOf(COND(riga, '#beat: X.02 #cat: interfaccia')), beatsOf([['X.01', 'obbligatorio', 1, 0, 2], ['X.02', 'opzionale', 0, 0, 5]], { 'X.02': 5 }));
    assert.deepEqual(failedText(scope), ['TAG.categorie'], riga);
    assert.match(details(scope, 'TAG.categorie'), /\(riga con 2 forme\): sta nel beat opzionale X\.02, ma non c'è modo di arrivare al finale A senza leggerla/);
  }
  // Due righe diverse dentro un condizionale restano due righe: ognuna si può evitare.
  const two = inkOf(COND(`Riga comune.`, '#beat: X.01 #cat: obbligatoria').replace('~ ending', `{ x:
    Lyra ti guarda con fiducia. #chi: narratore #beat: X.01 #cat: obbligatoria
- else:
    Lyra ti guarda in silenzio. #chi: narratore #beat: X.01 #cat: obbligatoria
}
~ ending`));
  const r = run(two, beatsOf([['X.01', 'obbligatorio', 13, 0, 2]]));
  assert.deepEqual(failedText(r), ['TAG.categorie']);
  assert.equal(check(r, 'TAG.categorie').details.length, 2);
  assert.doesNotMatch(details(r, 'TAG.categorie'), /forme/);
});

test('il testo di una funzione usato da due righe non le fonde in una', () => {
  // «Lyra parla.» la leggono tutti; «Lyra tace.» solo chi promette, ed è marcata obbligatoria per errore.
  const json = inkOf(`=== function nome() ===
Lyra
=== inizio ===
{nome()} parla. #chi: narratore #beat: X.01 #cat: obbligatoria
* [Prometti #beat: X.01 #cat: interfaccia]
  {nome()} tace. #chi: narratore #beat: X.01 #cat: obbligatoria
* [Taci #beat: X.01 #cat: interfaccia]
- 
~ ending("A")
-> END
`);
  const ex = exploreStory({ json, maxStates: 1000 });
  assert.deepEqual(ex.lines.map((l) => l.text).sort(), ['Lyra parla.', 'Lyra tace.']);
  assert.notEqual(ex.lines[0].row, ex.lines[1].row);
  const r = run(json, beatsOf([['X.01', 'obbligatorio', 4, 0, 2]]));
  assert.deepEqual(failedText(r), ['TAG.categorie']);
  assert.match(details(r, 'TAG.categorie'), /«Lyra tace\.»: marcata «obbligatoria» nel beat X\.01, ma il finale A si raggiunge senza leggerla/);
  assert.equal(check(r, 'TAG.categorie').details.length, 1);
  // Due righe di seguito, senza niente in mezzo: arrivato alla fine della prima, Ink guarda avanti
  // e chiama già la funzione dalla seconda, poi torna indietro. Quella chiamata non è della prima riga.
  const close = inkOf(`=== function nome() ===
Lyra
=== inizio ===
{nome()} parla. #chi: narratore #beat: X.01 #cat: obbligatoria
{nome()} tace e ascolta. #chi: narratore #beat: X.01 #cat: obbligatoria
~ ending("A")
-> END
`);
  const cx = exploreStory({ json: close, maxStates: 1000 });
  assert.deepEqual(cx.lines.map((l) => l.text), ['Lyra parla.', 'Lyra tace e ascolta.']);
  assert.notEqual(cx.lines[0].row, cx.lines[1].row);
  // Due righe, 2 + 4 parole: fuse in una, sul percorso se ne conterebbero 4.
  const cr = run(close, beatsOf([['X.01', 'obbligatorio', 6]]));
  assert.deepEqual(failedText(cr), []);
  assert.equal(check(cr, 'N3.riga1').value, '6 parole');
});

test('le forme di una riga hanno gli stessi beat e cat; una scelta con testo condizionale è una scelta sola', () => {
  const mixed = run(inkOf(COND('Lyra ti guarda {x: con fiducia #beat: X.01 #cat: obbligatoria|in silenzio #beat: X.01 #cat: opzionale}.', '')), beatsOf([['X.01', 'obbligatorio', 6, 5, 2]]));
  assert.ok(failedText(mixed).includes('TAG.forma'));
  assert.match(details(mixed, 'TAG.forma'), /le forme della stessa riga hanno «beat» o «cat» diversi/);
  // La scelta «Resta/Rimani» è mostrata a tutti, in una forma o nell'altra: in un beat opzionale è fuori posto.
  const choice = (beat) => inkOf(`=== inizio ===
Apertura. #chi: narratore #beat: X.01 #cat: obbligatoria
* [Prometti #beat: X.01 #cat: interfaccia]
  ~ x = true
* [Taci #beat: X.01 #cat: interfaccia]
- Seconda riga. #chi: narratore #beat: X.01 #cat: obbligatoria
* [{x: Resta|Rimani} #beat: ${beat} #cat: interfaccia]
* [Vai #beat: X.01 #cat: interfaccia]
- Fine. #chi: narratore #beat: X.01 #cat: obbligatoria
~ ending("A")
-> END
`);
  const ex = exploreStory({ json: choice('X.02'), maxStates: 1000 });
  const forms = ex.choices.filter((c) => c.text === 'Resta' || c.text === 'Rimani');
  assert.equal(forms.length, 2);
  assert.equal(forms[0].row, forms[1].row);
  // Chiesta forma per forma, ognuna sembra evitabile; la scelta intera no.
  for (const f of forms) assert.equal(ex.avoidable(f.id, ex.endingStates.get('A'), 'choices'), true);
  assert.equal(ex.avoidable(forms.map((f) => f.id), ex.endingStates.get('A'), 'choices'), false);
  const bad = run(choice('X.02'), beatsOf([['X.01', 'obbligatorio', 4, 0, 3], ['X.02', 'opzionale', 0, 0, 1]], { 'X.02': 1 }));
  assert.deepEqual(failedText(bad), ['TAG.categorie']);
  assert.match(details(bad, 'TAG.categorie'), /scelta «(Resta|Rimani)» \(riga con 2 forme\): sta nel beat opzionale X\.02/);
  assert.deepEqual(failedText(run(choice('X.01'), beatsOf([['X.01', 'obbligatorio', 4, 0, 4]], { 'X.01': 1 }))), []);
});

// ------------------------------------------------------------------ divert a variabile, READ_COUNT

test('un divert a variabile verso un nodo di un giro ripetibile non rende infinita l\'esplorazione', () => {
  // Ink conta visite e turni di «inizio.giro» perché è usato come valore: nessuno li legge.
  const viaVar = (fuori = '') => inkOf(LOOP('La campana tace. #chi: narratore #beat: X.02 #cat: opzionale', fuori)
    .replace('=== inizio ===', 'VAR ritorno = -> inizio.giro\n=== inizio ===').replace('${campana}', '').replace(/-> giro\n= fuori/, '-> ritorno\n= fuori'));
  const plain = exploreStory({ json: inkOf(LOOP('La campana tace. #chi: narratore #beat: X.02 #cat: opzionale')), maxStates: 2000 });
  const dt1 = exploreStory({ json: viaVar(), maxStates: 2000 });
  assert.equal(dt1.truncated, false);
  assert.equal(dt1.stateCount, plain.stateCount);
  assert.deepEqual(dt1.growth, []);
  // Con una soglia lecita sul nodo: si ferma alla soglia, come senza il divert a variabile.
  const soglia = '{ giro > 1: Hai fatto almeno un giro. #chi: narratore #beat: X.02 #cat: opzionale }';
  const withThreshold = exploreStory({ json: inkOf(LOOP('La campana tace. #chi: narratore #beat: X.02 #cat: opzionale', soglia)), maxStates: 2000 });
  const dt2 = exploreStory({ json: viaVar(soglia), maxStates: 2000 });
  assert.equal(dt2.truncated, false);
  assert.equal(dt2.stateCount, withThreshold.stateCount);
  assert.ok(dt2.lines.some((l) => l.text === 'Hai fatto almeno un giro.'));
  const report = run(viaVar(soglia), LOOP_BEATS(8), { maxStates: 2000 });
  assert.deepEqual(failedText(report), []);
  // READ_COUNT con il bersaglio scritto vale come il nome del nodo: soglia.
  const rc = exploreStory({ json: viaVar('{ READ_COUNT(-> inizio.campana) >= 2: Due volte almeno. #chi: narratore #beat: X.02 #cat: opzionale }'), maxStates: 2000 });
  assert.equal(rc.truncated, false);
  assert.ok(rc.stateCount < 40, `${rc.stateCount} stati`);
  assert.ok(rc.lines.some((l) => l.text === 'Due volte almeno.'));
});

test('un contatore che nessuno legge non conta, ma «già presa?» di una scelta che si prende una volta sola sì', () => {
  // La campana si guarda una volta sola: dopo, resta solo l'uscita. Lo stato «prima» e «dopo» sono diversi.
  const json = inkOf(LOOP('La campana tace. #chi: narratore #beat: X.02 #cat: opzionale').replace('+ [campana', '* [campana'));
  const ex = exploreStory({ json, maxStates: 2000 });
  assert.equal(ex.truncated, false);
  assert.deepEqual(ex.growth, []);
  // inizio → giro (2 ispezioni) → campana → giro (1 ispezione) → fine; oppure giro → fine.
  const rt = ex.stateCount;
  const sticky = exploreStory({ json: inkOf(LOOP('La campana tace. #chi: narratore #beat: X.02 #cat: opzionale')), maxStates: 2000 });
  assert.ok(rt > sticky.stateCount, `${rt} stati con la scelta che si consuma, ${sticky.stateCount} con quella che resta`);
  assert.deepEqual(failedText(run(json, LOOP_BEATS(3), { maxStates: 2000 })), []);
});

test('READ_COUNT su una variabile: il contatore resta esatto e il rapporto dice perché non converge', () => {
  const json = inkOf(LOOP('La campana tace. #chi: narratore #beat: X.02 #cat: opzionale', 'Giri: {READ_COUNT(ritorno)}. #chi: narratore #beat: X.02 #cat: opzionale')
    .replace('=== inizio ===', 'VAR ritorno = -> inizio.giro\n=== inizio ===').replace(/-> giro\n= fuori/, '-> ritorno\n= fuori'));
  const r = run(json, LOOP_BEATS(5), { maxStates: 300 });
  assert.equal(r.esplorazione.troncata, true);
  assert.match(details(r, 'N1.esplorazione'), /Non convergono: visite inizio\.giro \(READ_COUNT lo può leggere da una variabile\)/);
  assert.doesNotMatch(details(r, 'N1.esplorazione'), /troppe variabili indipendenti/);
});

test('riga di comando: rapporto e codice d\'uscita', () => {
  const out = tempDir();
  const lines = [];
  const code = main(['--sorgenti', GOOD, '--beats', join(GOOD, 'beats.json'), '--rapporto', out], (l) => lines.push(l));
  assert.equal(code, 0, lines.join('\n'));
  const md = readFileSync(join(out, 'CHECK.md'), 'utf8');
  assert.match(md, /\*\*Esito: PASS\*\*/);
  assert.match(md, /\| PASS \| N1\.nodi/);
  const json = JSON.parse(readFileSync(join(out, 'check.json'), 'utf8'));
  assert.equal(json.ok, true);
  assert.equal(json.storie[0].storia, 'prova');

  const bad = variantOfGood([{ file: 'parti/atto1.ink', find: 'Il testo del Frammento', replace: 'Il testo del Residuo' }]);
  const out2 = tempDir();
  assert.equal(main(['--sorgenti', bad, '--beats', join(GOOD, 'beats.json'), '--rapporto', out2], () => {}), 1);
  const md2 = readFileSync(join(out2, 'CHECK.md'), 'utf8');
  assert.match(md2, /\*\*Esito: FAIL\*\*/);
  assert.match(md2, /### Dettaglio dei FAIL[\s\S]*«Residuo» è vietato/);
  assert.equal(JSON.parse(readFileSync(join(out2, 'check.json'), 'utf8')).ok, false);

  // Un copione che non compila: FAIL, senza rapporto.
  const broken = tempDir();
  writeFileSync(join(broken, 'rotto.ink'), '-> da_nessuna_parte\n');
  const out3 = join(tempDir(), 'rapporto');
  assert.equal(main(['--sorgenti', broken, '--beats', join(GOOD, 'beats.json'), '--rapporto', out3], () => {}), 1);
  assert.equal(existsSync(out3), false);

  // Nessun copione: codice 2 e nessun rapporto.
  const empty = tempDir();
  mkdirSync(join(empty, 'parti'));
  const out4 = join(tempDir(), 'rapporto');
  const said = [];
  assert.equal(main(['--sorgenti', empty, '--rapporto', out4], (l) => said.push(l)), 2);
  assert.match(said.join('\n'), /non c'è un copione da misurare/);
  assert.equal(existsSync(out4), false);
});

// ------------------------------------------------------------------ riga scritta dentro una funzione

/** La riga intera, testo e tag, sta nel corpo di una funzione: nel nodo c'è solo la chiamata. */
const IN_FUNCTION = (riga) => `=== function saluto() ===
${riga}
=== inizio ===
Apertura. #chi: narratore #beat: X.01 #cat: obbligatoria
* [Prometti #beat: X.01 #cat: interfaccia]
  ~ x = true
* [Taci #beat: X.01 #cat: interfaccia]
- {saluto()}
~ ending("A")
-> END
`;

test('una riga scritta tutta dentro una funzione, con testo condizionale, è una riga sola', () => {
  // Le due forme non hanno un testo in comune: le unisce la chiamata, che è un pezzo della riga.
  const forme = '{x: Lyra ti guarda con fiducia.|Lyra ti guarda in silenzio.} #chi: narratore';
  const ex = exploreStory({ json: inkOf(IN_FUNCTION(`${forme} #beat: X.01 #cat: obbligatoria`)), maxStates: 1000 });
  const [a, b] = ex.lines.filter((l) => l.text.startsWith('Lyra'));
  assert.ok(a && b && a.text !== b.text);
  assert.equal(a.row, b.row);
  assert.notEqual(a.row, ex.lines.find((l) => l.text === 'Apertura.').row);
  // (a) Obbligatoria: ogni percorso ne legge una forma, nessun FAIL falso. Sul minimo si leggono 1 + 5 + 2 parole.
  const ok = run(inkOf(IN_FUNCTION(`${forme} #beat: X.01 #cat: obbligatoria`)), beatsOf([['X.01', 'obbligatorio', 6, 0, 2]], { 'X.01': 5 }));
  assert.deepEqual(failedText(ok), []);
  assert.equal(check(ok, 'N3.riga1').value, '8 parole');
  // (b) Opzionale: nessun PASS falso, tutti la leggono.
  const bad = run(inkOf(IN_FUNCTION(`${forme} #beat: X.01 #cat: opzionale`)), beatsOf([['X.01', 'obbligatorio', 1, 5, 2]], { 'X.01': 5 }));
  assert.deepEqual(failedText(bad), ['TAG.categorie']);
  assert.match(details(bad, 'TAG.categorie'), /«Lyra ti guarda (con fiducia|in silenzio)\.» \(riga con 2 forme\): marcata «opzionale», ma non c'è modo di arrivare al finale A senza leggerla/);
  assert.equal(check(bad, 'TAG.categorie').details.length, 1);
  // (c) Un avviso inevitabile in un beat opzionale non sfugge: le forme hanno in comune «Avviso» e i tag, tutti nella funzione.
  const avviso = 'Avviso {x: per chi ha promesso|per chi ha taciuto}: il Ponte cede. #chi: narratore #beat: X.02 #cat: interfaccia';
  const scope = run(inkOf(IN_FUNCTION(avviso)), beatsOf([['X.01', 'obbligatorio', 1, 0, 2], ['X.02', 'opzionale', 0, 0, 8]], { 'X.02': 8 }));
  assert.deepEqual(failedText(scope), ['TAG.categorie']);
  assert.match(details(scope, 'TAG.categorie'), /\(riga con 2 forme\): sta nel beat opzionale X\.02, ma non c'è modo di arrivare al finale A senza leggerla/);
  // Le due forme scritte per esteso nella funzione, ognuna con i suoi tag: non hanno nessun pezzo
  // scritto in comune, ma escono dalla stessa chiamata, nella stessa riga del nodo.
  const block = (cat) => inkOf(IN_FUNCTION(`{ x:
    Lyra ti guarda con fiducia. #chi: narratore #beat: X.01 #cat: ${cat}
- else:
    Lyra ti guarda in silenzio. #chi: narratore #beat: X.01 #cat: ${cat}
}`));
  const blockRows = exploreStory({ json: block('obbligatoria'), maxStates: 1000 }).lines.filter((l) => l.text.startsWith('Lyra')).map((l) => l.row);
  assert.equal(blockRows.length, 2);
  assert.equal(blockRows[0], blockRows[1]);
  assert.deepEqual(failedText(run(block('obbligatoria'), beatsOf([['X.01', 'obbligatorio', 6, 0, 2]], { 'X.01': 5 }))), []);
  assert.deepEqual(failedText(run(block('opzionale'), beatsOf([['X.01', 'obbligatorio', 1, 5, 2]], { 'X.01': 5 }))), ['TAG.categorie']);
  // I tag al punto di chiamata, il testo nella funzione: lo stesso giudizio.
  const atCall = inkOf(IN_FUNCTION('{x: Lyra ti guarda con fiducia.|Lyra ti guarda in silenzio.}').replace('- {saluto()}', '- {saluto()} #chi: narratore #beat: X.01 #cat: opzionale'));
  assert.deepEqual(failedText(run(atCall, beatsOf([['X.01', 'obbligatorio', 1, 5, 2]], { 'X.01': 5 }))), ['TAG.categorie']);
});

test('una funzione che stampa una riga intera: due chiamate sono due righe, e più righe della stessa chiamata restano distinte', () => {
  // «saluto» è chiamata due volte: la prima la leggono tutti (nessuno ha ancora promesso), la
  // seconda solo chi promette, ed è marcata obbligatoria per errore.
  const twice = inkOf(`=== function saluto() ===
{x: Lyra ti guarda con fiducia.|Lyra ti guarda in silenzio.} #chi: narratore #beat: X.01 #cat: obbligatoria
=== function due() ===
Prima riga della funzione. #chi: narratore #beat: X.01 #cat: obbligatoria
Seconda riga, più lunga della prima. #chi: narratore #beat: X.01 #cat: obbligatoria
=== inizio ===
~ due()
{saluto()}
* [Prometti #beat: X.01 #cat: interfaccia]
  ~ x = true
  {saluto()}
* [Taci #beat: X.01 #cat: interfaccia]
- 
~ ending("A")
-> END
`);
  const ex = exploreStory({ json: twice, maxStates: 1000 });
  const row = (text) => ex.lines.find((l) => l.text === text).row;
  // Due righe stampate dalla stessa chiamata non sono due forme di una riga.
  assert.notEqual(row('Prima riga della funzione.'), row('Seconda riga, più lunga della prima.'));
  // Lo stesso corpo da due chiamate: due righe, non due forme della stessa.
  assert.notEqual(row('Lyra ti guarda con fiducia.'), row('Lyra ti guarda in silenzio.'));
  assert.equal(new Set(ex.lines.map((l) => l.row)).size, 4);
  // 4 + 6 + 5 + 5 obbligatorie: quattro righe di una forma sola, nessuna forma alternativa.
  const r = run(twice, beatsOf([['X.01', 'obbligatorio', 20, 0, 2]]));
  assert.deepEqual(failedText(r), ['TAG.categorie']);
  assert.match(details(r, 'TAG.categorie'), /«Lyra ti guarda con fiducia\.»: marcata «obbligatoria» nel beat X\.01, ma il finale A si raggiunge senza leggerla/);
  assert.equal(check(r, 'TAG.categorie').details.length, 1);

  // La stessa forma stampata da due chiamate è scritta una volta sola: una voce, contata una volta,
  // e con le altre forme di ognuna delle due chiamate fa una riga sola. Qui chi promette legge
  // «con fiducia» dalla prima chiamata e di nuovo dalla seconda, dove chi tace legge «in silenzio».
  const shared = inkOf(`=== function saluto() ===
{x: Lyra ti guarda con fiducia.|Lyra ti guarda in silenzio.} #chi: narratore #beat: X.01 #cat: obbligatoria
=== inizio ===
* [Prometti #beat: X.01 #cat: interfaccia]
  ~ x = true
  {saluto()}
* [Taci #beat: X.01 #cat: interfaccia]
- {saluto()}
~ ending("A")
-> END
`);
  const sx = exploreStory({ json: shared, maxStates: 1000 });
  assert.deepEqual(sx.lines.map((l) => l.text).sort(), ['Lyra ti guarda con fiducia.', 'Lyra ti guarda in silenzio.']);
  assert.equal(sx.lines[0].row, sx.lines[1].row);
  // Una forma (5 parole) nel beat, l'altra in «F.X.01»; tutti ne leggono almeno una.
  assert.deepEqual(failedText(run(shared, beatsOf([['X.01', 'obbligatorio', 5, 0, 2]], { 'X.01': 5 }))), []);
});

test('una riga tutta condizionale: le forme si riconoscono dai tag che hanno in comune', () => {
  // Nessun testo in comune fra le due forme: restano i tag, scritti una volta sola.
  const riga = '{x: Lyra ti abbraccia.|Lyra si volta.} #chi: narratore';
  const json = inkOf(COND('', '').replace('-  #chi: narratore \n', `- ${riga} #beat: X.01 #cat: obbligatoria\n`));
  const ex = exploreStory({ json, maxStates: 1000 });
  const forms = ex.lines.filter((l) => l.text.startsWith('Lyra'));
  assert.equal(forms.length, 2);
  assert.equal(forms[0].row, forms[1].row);
  assert.deepEqual(failedText(run(json, beatsOf([['X.01', 'obbligatorio', 4, 0, 2]], { 'X.01': 3 }))), []);
  const bad = run(inkOf(COND('', '').replace('-  #chi: narratore \n', `- ${riga} #beat: X.01 #cat: opzionale\n`)), beatsOf([['X.01', 'obbligatorio', 1, 3, 2]], { 'X.01': 3 }));
  assert.deepEqual(failedText(bad), ['TAG.categorie']);
  assert.match(details(bad, 'TAG.categorie'), /\(riga con 2 forme\): marcata «opzionale»/);
});

// ------------------------------------------------------------------ pila delle chiamate

test('un tunnel che non torna dentro un giro ripetibile: l\'esplorazione si ferma subito e il rapporto nomina la pila', () => {
  // «campana» è chiamata come tunnel (-> campana -> giro) ma finisce con «-> giro» invece di «->->»:
  // ogni giro lascia una chiamata aperta. Ink lo compila senza avvisi.
  const stuck = inkOf(LOOP('La campana tace. #chi: narratore #beat: X.02 #cat: opzionale').replace('-> campana\n', '-> campana -> giro\n'));
  // Con un limite di stati piccolo la pila è riconosciuta prima del limite, non al limite.
  const small = exploreStory({ json: stuck, maxStates: 600 });
  assert.equal(small.truncated, true);
  assert.ok(small.stateCount < 100, `${small.stateCount} stati: la pila che cresce va riconosciuta presto`);
  assert.ok(small.stackOverflow && small.stackOverflow.depth > small.maxStack);
  assert.equal(small.stackOverflow.node, 'inizio.giro');
  assert.match(small.growth.join('\n'), /^pila delle chiamate \(oltre 32 livelli aperti, fermi in inizio\.giro/);
  // Con i limiti predefiniti (400.000 stati) il rapporto arriva in pochi secondi, con la diagnosi di §11.
  const t0 = Date.now();
  const report = run(stuck, LOOP_BEATS(3));
  const elapsed = Date.now() - t0;
  assert.ok(elapsed < 5000, `${elapsed} ms`);
  assert.equal(report.esplorazione.limite, limits.tool.max_stati);
  assert.equal(report.esplorazione.troncata, true);
  assert.equal(check(report, 'N1.esplorazione').ok, false);
  assert.match(details(report, 'N1.esplorazione'), /Non convergono: pila delle chiamate/);
  assert.match(details(report, 'N1.esplorazione'), /lasciato fuori gli stati con più di 32 chiamate aperte/);
  assert.match(details(report, 'N1.esplorazione'), /ci si arriva con: ispezione «campana» \(×32\)\)/);
  assert.match(details(report, 'N1.esplorazione'), /un tunnel deve tornare/);
  // Grafo visto a metà: nessun numero misurato è un PASS.
  for (const id of ['N1.nodi', 'N1.finali', 'TAG.categorie', 'N3.beat', 'N3.riga1']) assert.match(check(report, id).value, /PARZIALE/, id);
  // Il limite è un parametro dello strumento, scritto in limiti.json.
  assert.equal(limits.tool.max_pila, 32);
  assert.equal(exploreStory({ json: stuck, maxStates: 600, maxStack: 5 }).stackOverflow.depth, 6);

  // Lo stesso tunnel che torna («->->») converge, e così tunnel dentro tunnel: la pila non cresce.
  const sound = inkOf(LOOP('La campana tace. #chi: narratore #beat: X.02 #cat: opzionale').replace('-> campana\n', '-> campana -> giro\n').replace('-> giro\n= fuori', '-> eco ->\n->->\n= eco\nUn\'eco risponde. #chi: narratore #beat: X.02 #cat: opzionale\n->->\n= fuori'));
  const ex = exploreStory({ json: sound, maxStates: 2000 });
  assert.equal(ex.truncated, false);
  assert.equal(ex.stackOverflow, null);
  assert.deepEqual(ex.growth, []);
  assert.ok(ex.stateCount < 40, `${ex.stateCount} stati`);
  assert.deepEqual(failedText(run(sound, LOOP_BEATS(5))), []); // 3 + 2 parole opzionali
});

// ------------------------------------------------------------------ scelte che si prendono una volta sola

test('scelte «*» in un giro: lo stato ricorda quali sono già prese, fino all\'uscita che si apre quando sono finite', () => {
  // Le due scelte portano alla stessa riga e tornano al giro: a distinguere gli stati è solo «già presa?».
  const json = inkOf(`=== inizio ===
Apertura. #chi: narratore #beat: X.01 #cat: obbligatoria
-> giro
= giro
* [Uno #beat: X.01 #cat: interfaccia] -> passo
* [Due #beat: X.01 #cat: interfaccia] -> passo
* -> fine
= passo
Riga di passaggio. #chi: narratore #beat: X.01 #cat: obbligatoria
-> giro
= fine
Finite le scelte. #chi: narratore #beat: X.01 #cat: obbligatoria
~ ending("A")
-> END
`);
  const ex = exploreStory({ json, maxStates: 1000 });
  assert.equal(ex.truncated, false);
  assert.deepEqual(ex.growth, []);
  // inizio; presa Uno; presa Due; al giro con una sola scelta (due stati); prese tutte e due
  // (in un ordine o nell'altro, lo stesso stato); il giro vuoto che va alla fine; la fine.
  assert.equal(ex.stateCount, 8);
  assert.ok(ex.lines.some((l) => l.text === 'Finite le scelte.'));
  assert.ok(ex.visited.has('inizio.fine'));
  assert.deepEqual([...ex.endings.keys()], ['A']);
  const report = run(json, beatsOf([['X.01', 'obbligatorio', 7, 0, 2]]));
  assert.deepEqual(failedText(report), []);
  // La riga di passaggio e quella finale sono inevitabili: il finale non si raggiunge senza averle lette.
  for (const text of ['Riga di passaggio.', 'Finite le scelte.']) {
    assert.equal(ex.avoidable(ex.lines.find((l) => l.text === text).id, ex.endingStates.get('A')), false, text);
  }
});

// ------------------------------------------------------------------ quante parole vale una riga condizionale

/**
 * Tre righe con forme di lunghezza diversa. Conti fatti a mano (una parola = una sequenza senza spazi):
 *   «Lyra …»         obbligatoria X.01: 8 parole con la promessa, 2 senza; tutte e due verso ogni finale;
 *   «La campana …»   opzionale X.02: 6 e 3;
 *   «Il Cristallo …» obbligatoria X.01: 8 per chi spezza (solo verso B), 3 per chi accende (solo verso A).
 * Il resto: «Apertura.» 1; etichette 1 + 1 + 3 + 1 + 1 + 1 = 8; un finale di 2 parole per A e per B.
 */
const FORMS = `VAR y = false
=== inizio ===
Apertura. #chi: narratore #beat: X.01 #cat: obbligatoria
* [Prometti #beat: X.01 #cat: interfaccia]
  ~ x = true
* [Taci #beat: X.01 #cat: interfaccia]
- Lyra {x: ti guarda con molta fiducia e sorride|tace}. #chi: narratore #beat: X.01 #cat: obbligatoria
* [Guarda la campana #beat: X.01 #cat: interfaccia] -> campana
* [Prosegui #beat: X.01 #cat: interfaccia] -> bivio
= campana
La campana {x: suona piano per te|tace}. #chi: narratore #beat: X.02 #cat: opzionale
-> bivio
= bivio
* [Accendi #beat: X.01 #cat: interfaccia] -> esito
* [Spezza #beat: X.01 #cat: interfaccia]
  ~ y = true
  -> esito
= esito
Il Cristallo {y: si spezza con un grido lungo|resta}. #chi: narratore #beat: X.01 #cat: obbligatoria
{ y: -> fb }
-> fa
=== fa ===
Finale acceso. #chi: narratore #beat: X.A #cat: obbligatoria
~ ending("A")
-> END
=== fb ===
Finale spezzato. #chi: narratore #beat: X.B #cat: obbligatoria
~ ending("B")
-> END
`;
/** beats.json della fixture: nei campi la forma più lunga di ogni riga, in «F.<beat>» le altre. */
const FORMS_BEATS = (secondi = 0) => beatsOf([
  ['X.01', 'obbligatorio', 1 + 8 + 8, 0, 8, secondi],
  ['X.02', 'opzionale', 0, 6],
  ['X.A', 'finale:A', 2],
  ['X.B', 'finale:B', 2],
], { 'X.01': 2 + 3, 'X.02': 3 });

test('riga condizionale: sul percorso si conta una forma (la più lunga per i tetti), nel testo scritto tutte', () => {
  const json = inkOf(FORMS, 'A, B');
  const report = run(json, FORMS_BEATS());
  assert.deepEqual(failedText(report), []);
  // Il confronto con beats.json, a tolleranza zero: la più lunga nel campo del beat, le altre in «F.<beat>».
  const row = (beat, cat) => report.beat.find((b) => b.beat === beat && b.cat === cat).measured;
  assert.equal(row('X.01', 'obbligatoria'), 17);
  assert.equal(row('X.01', 'interfaccia'), 8);
  assert.equal(row('X.02', 'opzionale'), 6);
  assert.deepEqual(report.varianti, [{ id: 'F.X.01', measured: 5, declared: 5, delta: 0 }, { id: 'F.X.02', measured: 3, declared: 3, delta: 0 }]);
  // Riga 1, letto sul minimo. Verso A: 1 + 8 + 3 («resta»: l'altra forma è solo di chi spezza) + 8 + 2 = 22.
  // Verso B: 1 + 8 + 8 + 8 + 2 = 27. Vale il caso peggiore.
  assert.equal(check(report, 'N3.riga1').value, '27 parole');
  assert.match(check(report, 'N3.riga1').name, /finale B/);
  // Riga 2, letto sul completo: in più la campana, nella forma più lunga (6). A 28, B 33.
  assert.equal(check(report, 'N3.riga2').value, '33 parole');
  // Riga 3, tutto il testo scritto senza l'interfaccia: 1 + (8 + 2) + (8 + 3) + (6 + 3) + 2 + 2 = 35.
  assert.equal(check(report, 'N3.riga3').value, '35 parole');
  assert.equal(check(report, 'N3.riga4').value, '8 parole');
  // Per finale: la forma più lunga e la più corta fra quelle che il percorso può mostrare.
  // Il finale C non è raggiunto: non restringe le forme (17 + 8 + 6 al più, 1 + 2 + 3 + 8 + 3 almeno).
  assert.deepEqual(report.percorsi.map((p) => [p.percorso, p.finale, p.parole_minime, p.parole]), [
    ['minimo', 'A', 16, 22], ['minimo', 'B', 21, 27],
    ['completo', 'A', 19, 28], ['completo', 'B', 24, 33], ['completo', 'C', 17, 31],
  ]);

  // Dichiarare nel campo del beat la somma di tutte le forme è un FAIL: gonfierebbe il letto sul percorso.
  const summed = run(json, beatsOf([['X.01', 'obbligatorio', 22, 0, 8], ['X.02', 'opzionale', 0, 9], ['X.A', 'finale:A', 2], ['X.B', 'finale:B', 2]]));
  assert.deepEqual(failedText(summed), ['N3.beat']);
  assert.match(details(summed, 'N3.beat'), /X\.01: 17 parole «obbligatoria» nel copione, 22 in beats\.json/);
  assert.match(details(summed, 'N3.beat'), /aggiungi a «varianti» la voce «F\.X\.02» con 3 parole/);
  // E la voce «F.<beat>» si confronta anch'essa a tolleranza zero, e deve nominare un beat che esiste.
  const off = FORMS_BEATS();
  off.varianti[0].parole = 4;
  off.varianti.push({ id: 'F.X.99', parole: 1, nota: '' });
  const wrong = run(json, off);
  assert.match(details(wrong, 'N3.beat'), /F\.X\.01: 5 parole nelle forme alternative delle righe di X\.01, 4 in beats\.json \(scostamento \+1\)/);
  assert.match(details(wrong, 'N3.beat'), /F\.X\.99: la voce dichiara le forme alternative di un beat che non esiste/);
  // Una voce «F.» non è una variante che una riga possa portare nei tag.
  const tagged = run(inkOf(FORMS.replace('Finale acceso. #chi: narratore #beat: X.A #cat: obbligatoria', 'Finale acceso. #chi: narratore #beat: F.X.01 #cat: variante'), 'A, B'), FORMS_BEATS());
  assert.match(details(tagged, 'TAG.forma'), /«F\.X\.01» non è una variante di beats\.json/);
});

test('riga condizionale e tempi: la soglia inferiore di una banda con le forme più corte, il tetto con le più lunghe', () => {
  const json = inkOf(FORMS, 'A, B');
  const t1 = (secondi) => check(run(json, FORMS_BEATS(secondi)), 'T1.minimo');
  // T1 minimo, 17:00–21:00 (1.020–1.260 s). A 180 parole al minuto una parola vale un terzo di secondo.
  // Verso A si leggono da 16 a 22 parole (5,33–7,33 s), verso B da 21 a 27 (7–9 s).
  // 1.013 s di gioco: con le forme lunghe A farebbe 1.020,33 (17:00, dentro); con le corte 1.018,33: fuori.
  assert.equal(t1(1013).ok, false);
  assert.equal(t1(1013).value, 'A 16:58–17:00 · B 17:00–17:02');
  // 1.015 s: anche con le forme corte A arriva a 1.020,33.
  assert.equal(t1(1015).ok, true);
  assert.equal(t1(1015).value, 'A 17:00–17:02 · B 17:02–17:04');
  // Il tetto: 1.252 s. Con le forme lunghe B fa 1.261: fuori, anche se con le corte farebbe 1.259.
  assert.equal(t1(1252).ok, false);
  assert.equal(t1(1252).value, 'A 20:57–20:59 · B 20:59–21:01');
  assert.equal(t1(1251).ok, true);
  // T2, Atto I sul completo, 4:30–6:00 (270–360 s). Si leggono almeno 19 parole verso A (6,33 s),
  // 24 verso B (8 s), 17 verso C (5,67 s); al più 28, 33 e 31.
  const t2 = (secondi) => check(run(json, FORMS_BEATS(secondi)), 'T2.atto1');
  // 263 s: con le forme corte A fa 269,33 e C 268,67: sotto i 4:30. Con le lunghe sarebbero tutti dentro.
  assert.equal(t2(263).ok, false);
  assert.equal(t2(263).value, '4:29–4:32 · 4:31–4:34 · 4:29–4:33');
  assert.equal(t2(265).ok, true);
  // Il tetto di T2: 350 s. Con le forme lunghe B fa 361: fuori; con le corte farebbe 358.
  assert.equal(t2(350).ok, false);
  assert.equal(t2(349).ok, true);
  // I tetti che sono solo massimi (T1 completo) usano le forme più lunghe: B, 33 parole, 11 s.
  assert.equal(check(run(json, FORMS_BEATS(1000)), 'T1.completo').value, '16:51');
});

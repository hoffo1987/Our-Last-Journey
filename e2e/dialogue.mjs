// Prove della finestra di dialogo nel browser vero (Chromium headless, Playwright).
// Uso: node e2e/dialogue.mjs [cartella]   (predefinita: docs/gate2/evidence/storia)
// Sul banco e2e/dialogue_harness.html girano la storia vera (src/story) e la finestra vera
// (src/ui/dialogue.js) con il copione di prova di test/fixtures/story/buona, compilato qui.
//  A. Solo tastiera: velocità del testo, primo input che completa e secondo che avanza, tasto
//     tenuto premuto, Invio / Spazio / Z, scelte con le frecce, scelta spenta, aria-live, focus.
//  B. Solo mouse: lo stesso percorso con i clic, fino a un altro finale.
//  C. Meno movimento: dall'impostazione e dalla preferenza del sistema.
//  D. Fine della storia e giri di sole ispezioni (test/fixtures/story/finestra/giro.ink, scelta.ink e la
//     fixture buona): l'ultima battuta si chiude con una sola conferma, e la finestra non si apre
//     mai vuota né con una battuta già letta.
//  E. Il tasto tenuto premuto sul gesto che chiude la finestra non agisce sul mondo; dopo «Torna
//     alla scelta» le scelte compaiono senza la battuta già letta; una scelta arrivata senza
//     battuta che chiude la finestra è un congedo (senza_riga.ink); la regione aria-live esiste
//     nell'albero di accessibilità prima che arrivi la prima battuta.
// Scrive due schermate e e2e-dialogue.json. Non misura la resa con un lettore di schermo vero:
// controlla gli attributi ARIA e il contenuto della regione aria-live.

import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { startServer } from '../tools/serve.mjs';
import { compileInk } from '../tools/story/compile.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');

const outDir = process.argv[2] ?? 'docs/gate2/evidence/storia';
mkdirSync(outDir, { recursive: true });

const fixture = fileURLToPath(new URL('../test/fixtures/story/buona/prova.ink', import.meta.url));
const compiled = compileInk(fixture);
if (!compiled.ok) {
  console.error(`Il copione di prova non compila:\n${compiled.problems.join('\n')}`);
  process.exit(1);
}
const story = JSON.parse(compiled.json);
const compiledLoop = compileInk(fileURLToPath(new URL('../test/fixtures/story/finestra/giro.ink', import.meta.url)));
const compiledChoice = compileInk(fileURLToPath(new URL('../test/fixtures/story/finestra/scelta.ink', import.meta.url)));
const compiledBare = compileInk(fileURLToPath(new URL('../test/fixtures/story/finestra/senza_riga.ink', import.meta.url)));
if (!compiledBare.ok) {
  console.error('La fixture senza_riga.ink non compila:', compiledBare.problems);
  process.exit(1);
}
if (!compiledChoice.ok) {
  console.error('La fixture scelta.ink non compila:', compiledChoice.problems);
  process.exit(1);
}
if (!compiledLoop.ok) {
  console.error(`Il copione di prova del giro non compila:\n${compiledLoop.problems.join('\n')}`);
  process.exit(1);
}

const server = await startServer(0);
const base = `http://127.0.0.1:${server.address().port}/e2e/dialogue_harness.html`;
const browser = await chromium.launch();
const checks = [];
const numbers = {};
const check = (name, ok, detail = '') => { checks.push({ name, ok: !!ok, detail: String(detail) }); };

async function open(settings, contextOptions = {}, json = story) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, ...contextOptions });
  const page = await context.newPage();
  const problems = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') problems.push(`console.${m.type()}: ${m.text()}`); });
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  page.on('requestfailed', (r) => problems.push(`requestfailed: ${r.url()} ${r.failure()?.errorText}`));
  page.on('response', (r) => { if (r.status() >= 400) problems.push(`HTTP ${r.status()}: ${r.url()}`); });
  await page.goto(base);
  await page.waitForFunction(() => !!window.__DLG__);
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(([j, s]) => window.__DLG__.start(j, s), [json, settings]);
  const st = () => page.evaluate(() => window.__DLG__.state());
  const settled = () => page.waitForFunction(() => !window.__DLG__.state().typing);
  return { context, page, problems, st, settled };
}

/** Misura quanto ci mette la battuta corrente a comparire tutta (ms dal primo fotogramma). */
function typingTime(page) {
  return page.evaluate(() => new Promise((resolve) => {
    const t0 = performance.now();
    const poll = () => (window.__DLG__.state().typing ? requestAnimationFrame(poll) : resolve(performance.now() - t0));
    poll();
  }));
}

// ---------------------------------------------------------------------------------------------
// A. Solo tastiera
// ---------------------------------------------------------------------------------------------
{
  const { context, page, problems, st, settled } = await open({ textSpeed: 'normale', reduceMotion: false });
  const LINE1 = 'Questa è la prima riga di prova.';

  // La battuta è appena partita: il testo si sta scrivendo.
  let s = await st();
  check('A: la prima battuta si apre con il nome di chi parla', s.open && s.speaker === 'Lyra' && s.text === LINE1, JSON.stringify({ speaker: s.speaker, text: s.text }));
  check('A: a velocità «normale» il testo non compare tutto subito', s.typing && s.shown.length < LINE1.length, `${s.shown.length}/${LINE1.length} caratteri`);
  const aria = await page.evaluate(() => {
    const box = document.querySelector('.dialogo');
    const live = document.querySelector('.dialogo-voce');
    return {
      label: box.getAttribute('aria-label'),
      live: live.getAttribute('aria-live'),
      atomic: live.getAttribute('aria-atomic'),
      liveText: live.textContent,
      textHidden: box.querySelector('.dialogo-testo').getAttribute('aria-hidden'),
      nameHidden: box.querySelector('.dialogo-nome').getAttribute('aria-hidden'),
      layoutText: box.querySelector('.dialogo-testo').textContent,
    };
  });
  check('A: la regione aria-live (polite, atomic) riceve subito nome e battuta interi', aria.live === 'polite' && aria.atomic === 'true' && aria.liveText === `Lyra: ${LINE1}`, JSON.stringify(aria));
  check('A: il testo che si scrive è nascosto ai lettori di schermo (non letto lettera per lettera)', aria.textHidden === 'true' && aria.nameHidden === 'true');
  check('A: la battuta occupa da subito tutto il suo spazio (le righe non si spostano scrivendo)', aria.layoutText === LINE1);
  check('A: il focus entra nella finestra, sul pulsante «Avanti»', s.focus === 'Avanti' && s.focusInDialogue, s.focus);

  // Velocità «normale»: tempo per scrivere tutta la battuta.
  numbers.normale_ms = Math.round(await typingTime(page));
  numbers.normale_attesi_ms = Math.round((LINE1.length / 48) * 1000);
  check('A: «normale» scrive a circa 48 caratteri al secondo', Math.abs(numbers.normale_ms - numbers.normale_attesi_ms) <= numbers.normale_attesi_ms * 0.4 + 60, `${numbers.normale_ms} ms misurati, ${numbers.normale_attesi_ms} attesi per ${LINE1.length} caratteri`);

  // Secondo input: avanti. Poi sulla nuova battuta: primo input completa, secondo avanza.
  await page.keyboard.press('Enter');
  s = await st();
  check('A: a testo completo, Invio va alla battuta successiva', s.speaker === 'Kaelen' && s.text === 'La seconda riga risponde alla prima.' && s.advances === 1, JSON.stringify({ speaker: s.speaker, advances: s.advances }));
  check('A: la nuova battuta riparte da capo', s.typing && s.shown.length < s.text.length, `${s.shown.length}/${s.text.length}`);
  await page.keyboard.press('Enter');
  s = await st();
  check('A: il primo input completa il testo senza avanzare', !s.typing && s.shown === s.text && s.speaker === 'Kaelen' && s.advances === 1, JSON.stringify({ typing: s.typing, advances: s.advances }));

  // Tasto tenuto premuto: nessun avanzamento per ripetizione.
  await page.evaluate(() => window.__DLG__.settings({ textSpeed: 'lenta' }));
  await page.keyboard.down('Enter'); // va avanti → il comando battle("E1") mette la storia in attesa
  s = await st();
  check('A: quando la storia aspetta un comando del gioco la finestra si chiude', !s.open && s.story === 'waiting' && s.pending?.name === 'battle' && s.pending.args[0] === 'E1', JSON.stringify({ open: s.open, story: s.story, pending: s.pending }));
  check('A: alla chiusura il focus torna dove era prima del dialogo', s.focus === 'mondo', s.focus);
  await page.keyboard.up('Enter');
  await page.evaluate(() => window.__DLG__.resolve('vittoria'));
  s = await st();
  check('A: la battuta di titolo del Frammento non ha nome e ha lo stile del titolo', s.open && s.speaker === '' && s.text === 'Una scheggia di prova' && await page.evaluate(() => document.querySelector('.dialogo').classList.contains('titolo-atto') && document.querySelector('.dialogo-nome').hidden), s.text);
  const liveTitle = await page.evaluate(() => document.querySelector('.dialogo-voce').textContent);
  check('A: senza nome, la regione aria-live porta solo la battuta', liveTitle === 'Una scheggia di prova', liveTitle);

  // Invio tenuto premuto sulla battuta che si scrive: completa una volta, poi niente.
  await page.keyboard.down('Enter');
  for (let i = 0; i < 6; i++) await page.keyboard.down('Enter'); // ripetizioni automatiche
  s = await st();
  check('A: Invio tenuto premuto completa il testo e non avanza', !s.typing && s.text === 'Una scheggia di prova' && s.advances === 2, JSON.stringify({ typing: s.typing, text: s.text, advances: s.advances }));
  await page.keyboard.up('Enter');

  // Z (azione «conferma» senza clic del browser) e velocità «lenta».
  await page.keyboard.press('KeyZ');
  s = await st();
  check('A: Z avanza come Invio', s.text === 'Il testo del Frammento sta in questa riga.' && s.advances === 3, s.text);
  numbers.lenta_ms = Math.round(await typingTime(page));
  numbers.lenta_attesi_ms = Math.round((s.text.length / 24) * 1000);
  check('A: «lenta» scrive a circa 24 caratteri al secondo', Math.abs(numbers.lenta_ms - numbers.lenta_attesi_ms) <= numbers.lenta_attesi_ms * 0.4 + 60, `${numbers.lenta_ms} ms misurati, ${numbers.lenta_attesi_ms} attesi per ${s.text.length} caratteri`);
  for (let i = 0; i < 6; i++) await page.keyboard.down('KeyZ');
  await page.keyboard.up('KeyZ');
  s = await st();
  check('A: Z tenuto premuto avanza una volta sola (la storia aspetta il Frammento)', !s.open && s.pending?.name === 'fragment' && s.advances === 4, JSON.stringify({ pending: s.pending?.name, advances: s.advances }));
  check('A: le etichette del Frammento arrivano con il comando, non come battute', s.pending.labels?.incastona === 'Incastona: il testo brucia.' && s.pending.labels?.custodisci === 'Custodisci: resta nel Cantario.', JSON.stringify(s.pending.labels));

  // Velocità «istantanea».
  await page.evaluate(() => { window.__DLG__.settings({ textSpeed: 'istantanea' }); window.__DLG__.resolve('kept'); });
  s = await st();
  check('A: «istantanea» mostra la battuta tutta al primo fotogramma', s.open && !s.typing && s.shown === 'L\'ho tenuto nel Cantario.', JSON.stringify({ typing: s.typing, shown: s.shown }));

  // Spazio: sul pulsante il browser fa clic al rilascio; un solo passo per pressione.
  await page.keyboard.press('Space');
  s = await st();
  check('A: Spazio avanza di una battuta sola', s.text === 'Qui si può guardare intorno.' && s.advances === 5, JSON.stringify({ text: s.text, advances: s.advances }));
  check('A: le ispezioni nel mondo non compaiono come scelte di dialogo', s.choices === null && s.worldOnly === true && await page.locator('.dialogo-scelta').count() === 0, JSON.stringify({ choices: s.choices, worldOnly: s.worldOnly }));
  await page.keyboard.press('Space');
  s = await st();
  check('A: con sole ispezioni aperte, la conferma congeda la finestra senza far avanzare la storia', !s.open && s.story === 'choice' && s.advances === 5 && s.focus === 'mondo', JSON.stringify({ open: s.open, story: s.story, advances: s.advances, focus: s.focus }));
  await page.keyboard.press('Enter');
  await page.keyboard.press('KeyZ');
  s = await st();
  check('A: a finestra chiusa i tasti di conferma non toccano la storia', !s.open && s.story === 'choice' && s.advances === 5);

  // Fino alla prima scelta di dialogo.
  await page.evaluate(() => { window.__DLG__.settings({ textSpeed: 'lenta' }); window.__DLG__.interact('uscita'); });
  await page.evaluate(() => window.__DLG__.resolve('fatto'));
  await settled();
  await page.keyboard.press('Enter');
  s = await st();
  check('A: la battuta prima della scelta si scrive e le scelte aspettano', s.text === 'Ci sediamo un momento.' && s.typing && s.choices === null && await page.locator('.dialogo-scelta').count() === 0, JSON.stringify({ text: s.text, typing: s.typing }));
  await page.keyboard.down('Enter'); // completa: compaiono le scelte e la prima prende il focus
  for (let i = 0; i < 6; i++) await page.keyboard.down('Enter'); // lo stesso tasto, ancora premuto
  s = await st();
  check('A: a testo completo compaiono le scelte, la prima ha il focus', s.choices?.length === 2 && s.choices[0].text === 'Resta' && s.choices[1].text === 'Alzati' && s.focus === 'Resta', JSON.stringify({ choices: s.choices, focus: s.focus }));
  check('A: il tasto che ha completato il testo, tenuto premuto, non attiva la scelta che ha ricevuto il focus', s.chosen === 0 && s.story === 'choice', `scelte prese: ${s.chosen}`);
  await page.keyboard.up('Enter');
  s = await st();
  check('A: nemmeno il rilascio del tasto attiva la scelta', s.chosen === 0 && s.choices?.length === 2);
  const group = await page.evaluate(() => {
    const g = document.querySelector('.dialogo-scelte');
    return { role: g.getAttribute('role'), label: g.getAttribute('aria-label'), next: document.querySelector('.dialogo-avanti').hidden, tab: [...g.querySelectorAll('button')].map((b) => b.tabIndex) };
  });
  check('A: le scelte sono un gruppo con nome, con un solo elemento raggiungibile con Tab; «Avanti» sparisce', group.role === 'group' && group.label === 'Scelte' && group.next === true && group.tab.join() === '0,-1', JSON.stringify(group));

  await page.keyboard.press('ArrowDown');
  const f1 = (await st()).focus;
  await page.keyboard.press('ArrowDown');
  const f2 = (await st()).focus;
  await page.keyboard.press('ArrowUp');
  const f3 = (await st()).focus;
  await page.keyboard.press('KeyS');
  const f4 = (await st()).focus;
  await page.keyboard.press('KeyW');
  const f5 = (await st()).focus;
  check('A: frecce (e W/S) spostano il focus fra le scelte, con ritorno a capo', [f1, f2, f3, f4, f5].join() === 'Alzati,Resta,Alzati,Resta,Alzati', [f1, f2, f3, f4, f5].join(' → '));
  await page.screenshot({ path: `${outDir}/dialogo-tastiera.png` });
  numbers.schermata_tastiera = `${outDir}/dialogo-tastiera.png`;

  await page.keyboard.press('Enter'); // prende «Alzati»
  s = await st();
  check('A: Invio prende la scelta col focus, una volta', s.chosen === 1 && s.text === 'Si sale.' && s.speaker === 'NOVE' && s.choices === null && s.focus === 'Avanti', JSON.stringify({ chosen: s.chosen, text: s.text, focus: s.focus }));

  // Fino all'altare: quattro scelte, l'ultima spenta (il patto non c'è).
  await settled();
  await page.keyboard.press('KeyZ');
  await page.evaluate(() => window.__DLG__.resolve('vittoria'));
  await settled();
  await page.keyboard.press('KeyZ');
  await page.evaluate(() => { window.__DLG__.settings({ textSpeed: 'istantanea' }); window.__DLG__.resolve('vittoria'); });
  s = await st();
  check('A: le scelte dell\'altare dipendono da una domanda al gioco: arrivano al passo dopo la battuta', s.text === 'Adesso bisogna scegliere.' && s.choices === null && s.story === 'ready', JSON.stringify({ text: s.text, story: s.story }));
  await page.keyboard.press('KeyZ');
  s = await st();
  check('A: all\'altare le scelte sono quattro e l\'ultima è spenta', s.text === 'Adesso bisogna scegliere.' && s.choices?.map((c) => `${c.text}${c.disabled ? '*' : ''}`).join('|') === 'Accendere|Spezzare|Raccontare: manca qualcosa*', JSON.stringify(s.choices));
  const off = await page.evaluate(() => {
    const b = [...document.querySelectorAll('.dialogo-scelta')].at(-1);
    return { aria: b.getAttribute('aria-disabled'), disabled: b.disabled, text: b.textContent, color: getComputedStyle(b).color };
  });
  check('A: la scelta spenta è annunciata come non disponibile ma resta leggibile (aria-disabled, non disabled)', off.aria === 'true' && off.disabled === false && off.text === 'Raccontare: manca qualcosa (non disponibile)', JSON.stringify(off));
  await page.keyboard.press('ArrowUp'); // dalla prima all'ultima
  const onOff = await st();
  await page.keyboard.press('Enter');
  await page.keyboard.press('KeyZ');
  await page.keyboard.press('Space');
  s = await st();
  check('A: sulla scelta spenta Invio, Z e Spazio non fanno niente', onOff.focus.startsWith('Raccontare: manca qualcosa') && s.chosen === 1 && s.story === 'choice' && s.choices?.length === 3, JSON.stringify({ focus: onOff.focus, chosen: s.chosen }));
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('KeyZ'); // «Accendere»
  s = await st();
  check('A: Z prende la scelta col focus; l\'avviso del sistema ha le sue due scelte', s.chosen === 2 && s.text === 'Questa scelta cancella i testi di prova.' && s.speaker === '' && s.choices?.map((c) => c.text).join('|') === 'Continua|Torna alla scelta' && s.focus === 'Continua', JSON.stringify({ chosen: s.chosen, text: s.text, choices: s.choices, focus: s.focus }));
  for (let i = 0; i < 6; i++) await page.keyboard.down('KeyZ'); // nuova pressione, poi ripetizioni
  await page.keyboard.up('KeyZ');
  s = await st();
  check('A: Z tenuto premuto prende una scelta sola', s.chosen === 3 && s.text === 'Si accende tutto e si dimentica.', JSON.stringify({ chosen: s.chosen, text: s.text }));
  await page.keyboard.press('Space');
  s = await st();
  const ev = await page.evaluate(() => window.__DLG__.events().map((e) => e.type));
  check('A: alla fine della storia la finestra si chiude e il finale è dichiarato', !s.open && s.story === 'done' && s.ending === 'A' && ev.includes('story:end') && s.focus === 'mondo', JSON.stringify({ open: s.open, story: s.story, ending: s.ending, focus: s.focus }));
  check('A: nessun errore in console né richiesta fallita', problems.length === 0, problems.join(' | '));
  await context.close();
}

// ---------------------------------------------------------------------------------------------
// B. Solo mouse
// ---------------------------------------------------------------------------------------------
{
  const { context, page, problems, st, settled } = await open({ textSpeed: 'lenta', reduceMotion: false });
  const next = page.locator('.dialogo-avanti');
  let s = await st();
  check('B: la battuta si sta scrivendo', s.typing && s.speaker === 'Lyra');
  await page.waitForFunction(() => window.__DLG__.state().shown.length >= 12);
  await page.screenshot({ path: `${outDir}/dialogo-mouse.png` });
  numbers.schermata_mouse = `${outDir}/dialogo-mouse.png`;
  s = await st();
  check('B: la schermata è presa a metà battuta (velocità «lenta»)', s.typing && s.shown.length < s.text.length, `${s.shown.length}/${s.text.length} caratteri`);
  await next.click();
  s = await st();
  check('B: il primo clic su «Avanti» completa il testo', !s.typing && s.speaker === 'Lyra' && s.advances === 0);
  await next.click();
  s = await st();
  check('B: il secondo clic avanza', s.speaker === 'Kaelen' && s.typing && s.advances === 1);
  await page.locator('.dialogo-testo').click();
  s = await st();
  check('B: un clic sul testo vale come conferma (completa)', !s.typing && s.speaker === 'Kaelen' && s.advances === 1);
  await page.locator('.dialogo-testo').click();
  s = await st();
  check('B: e il clic successivo avanza (la storia aspetta la battaglia)', !s.open && s.pending?.name === 'battle' && s.advances === 2);

  await page.evaluate(() => { window.__DLG__.settings({ textSpeed: 'istantanea' }); window.__DLG__.resolve('vittoria'); });
  await next.click(); // titolo del Frammento
  await next.click(); // testo del Frammento → attesa
  await page.evaluate(() => window.__DLG__.resolve('nove'));
  s = await st();
  check('B: l\'esito del comando decide la variante (Frammento incastonato su NOVE)', s.text === 'Il testo è bruciato.' && s.speaker === 'NOVE', s.text);
  await next.click();
  await next.click(); // congedo: restano le ispezioni
  s = await st();
  check('B: con sole ispezioni il clic congeda la finestra', !s.open && s.story === 'choice');
  await page.evaluate(() => window.__DLG__.interact('parapetto'));
  s = await st();
  check('B: l\'ispezione riapre il dialogo', s.open && s.text === 'Sul parapetto c\'è un secondo Frammento.');
  await next.click();
  await page.evaluate(() => { window.__DLG__.resolve('kept'); window.__DLG__.interact('uscita'); });
  await page.evaluate(() => { window.__DLG__.settings({ textSpeed: 'lenta' }); window.__DLG__.resolve('fatto'); });
  await next.click();
  await next.click(); // «Ci sediamo un momento.» comincia a scriversi
  s = await st();
  check('B: scelte in attesa mentre il testo si scrive', s.text === 'Ci sediamo un momento.' && s.typing && s.choices === null);
  await page.locator('.dialogo-testo').dblclick();
  s = await st();
  check('B: il (doppio) clic che completa il testo mostra le scelte e non ne prende nessuna', s.choices?.length === 2 && s.chosen === 0);
  await page.locator('.dialogo-testo').click();
  await page.locator('.dialogo-nome').click({ force: true }).catch(() => {});
  s = await st();
  check('B: con le scelte aperte un clic fuori dalle scelte non avanza e non sceglie', s.choices?.length === 2 && s.chosen === 0 && s.story === 'choice');
  await page.locator('.dialogo-scelta', { hasText: 'Resta' }).hover();
  // L'evidenza arriva con una transizione di 180 ms: si aspetta che finisca.
  await page.waitForFunction(() => getComputedStyle(document.querySelector('.dialogo-scelta')).borderTopColor === 'rgba(220, 185, 78, 0.55)', null, { timeout: 3000 }).catch(() => {});
  const hover = await page.evaluate(() => getComputedStyle(document.querySelector('.dialogo-scelta')).borderTopColor);
  check('B: la scelta sotto il puntatore si evidenzia', hover === 'rgba(220, 185, 78, 0.55)', hover);
  await page.locator('.dialogo-scelta', { hasText: 'Resta' }).click();
  s = await st();
  check('B: il clic prende la scelta', s.chosen === 1 && s.text === 'Resto volentieri ad ascoltare.' && s.speaker === 'Lyra', s.text);

  await page.evaluate(() => window.__DLG__.settings({ textSpeed: 'istantanea' }));
  await next.click(); // → variante V.02 (F1 non custodito)
  s = await st();
  check('B: la variante segue lo stato del Frammento', s.text === 'Me l\'hai letto tu, sul Ponte.' && s.speaker === 'Kaelen', s.text);
  await next.click();
  await next.click();
  await next.click(); // «Si sale.» → battaglia
  await page.evaluate(() => window.__DLG__.resolve('vittoria'));
  await next.click();
  await page.evaluate(() => window.__DLG__.resolve('vittoria'));
  await next.click();
  s = await st();
  check('B: col patto e il Frammento, la terza scelta è accesa', s.choices?.map((c) => `${c.text}${c.disabled ? '*' : ''}`).join('|') === 'Accendere|Spezzare|Raccontare', JSON.stringify(s.choices));
  await page.locator('.dialogo-scelta', { hasText: 'Accendere' }).click();
  await page.locator('.dialogo-scelta', { hasText: 'Torna alla scelta' }).click();
  s = await st();
  check('B: dall\'avviso si torna alla scelta', s.choices?.length === 3 && s.chosen === 3, JSON.stringify({ choices: s.choices?.length, chosen: s.chosen }));
  await page.locator('.dialogo-scelta', { hasText: 'Spezzare' }).dblclick();
  s = await st();
  check('B: un doppio clic sulla scelta la prende una volta sola e non salta la battuta', s.chosen === 4 && s.open && s.text === 'Resta il buio e resta la memoria.' && s.advances === 13, JSON.stringify({ chosen: s.chosen, text: s.text, advances: s.advances }));
  await next.click();
  s = await st();
  check('B: finale B raggiunto col solo mouse', !s.open && s.story === 'done' && s.ending === 'B');
  check('B: nessun errore in console né richiesta fallita', problems.length === 0, problems.join(' | '));
  await context.close();
}

// ---------------------------------------------------------------------------------------------
// C. Meno movimento e scelta spenta col mouse
// ---------------------------------------------------------------------------------------------
{
  const { context, page, problems, st } = await open({ textSpeed: 'lenta', reduceMotion: true });
  let s = await st();
  check('C: con «Meno movimento» il testo compare intero anche a velocità «lenta»', s.open && !s.typing && s.shown === s.text, JSON.stringify({ typing: s.typing }));
  await page.keyboard.press('Enter');
  s = await st();
  check('C: e il primo input avanza subito', s.speaker === 'Kaelen' && !s.typing && s.advances === 1);
  const dur = await page.evaluate(() => getComputedStyle(document.querySelector('.dialogo-avanti')).transitionDuration);
  check('C: le transizioni dei pulsanti sono azzerate', dur.split(',').every((d) => parseFloat(d) <= 0.001), dur);
  await page.evaluate(() => window.__DLG__.settings({ reduceMotion: false }));
  await page.keyboard.press('Enter');
  await page.evaluate(() => window.__DLG__.resolve('vittoria'));
  s = await st();
  check('C: tolta l\'impostazione, il testo torna a scriversi', s.typing);
  check('C: nessun errore in console né richiesta fallita', problems.length === 0, problems.join(' | '));
  await context.close();
}
{
  const { context, page, problems, st } = await open({ textSpeed: 'lenta', reduceMotion: false }, { reducedMotion: 'reduce' });
  let s = await st();
  check('C: con la preferenza del sistema (prefers-reduced-motion) il testo compare intero', s.open && !s.typing && s.shown === s.text);
  // Scelta spenta col mouse: si arriva all'altare senza patto.
  const next = page.locator('.dialogo-avanti');
  await next.click();
  await next.click();
  await page.evaluate(() => window.__DLG__.resolve('vittoria'));
  await next.click();
  await next.click();
  await page.evaluate(() => window.__DLG__.resolve('kept'));
  await next.click();
  await next.click(); // congedo
  await page.evaluate(() => { window.__DLG__.interact('uscita'); window.__DLG__.resolve('fatto'); });
  await next.click();
  await page.locator('.dialogo-scelta', { hasText: 'Alzati' }).click();
  await next.click();
  await page.evaluate(() => window.__DLG__.resolve('vittoria'));
  await next.click();
  await page.evaluate(() => window.__DLG__.resolve('vittoria'));
  await next.click();
  s = await st();
  const before = s.chosen;
  await page.locator('.dialogo-scelta', { hasText: 'manca qualcosa' }).click({ force: true });
  s = await st();
  check('C: il clic sulla scelta spenta non fa niente', s.chosen === before && s.choices?.length === 3 && s.story === 'choice', JSON.stringify({ chosen: s.chosen, story: s.story }));
  check('C: nessun errore in console né richiesta fallita', problems.length === 0, problems.join(' | '));
  await context.close();
}

// ---------------------------------------------------------------------------------------------
// D. Fine della storia e giri di sole ispezioni
// ---------------------------------------------------------------------------------------------
/** Che cosa c'è davvero sullo schermo, oltre allo stato che la finestra dichiara. */
const panel = (page) => page.evaluate(() => {
  const box = document.querySelector('.dialogo');
  const s = window.__DLG__.state();
  return {
    hidden: box.hidden,
    height: Math.round(box.getBoundingClientRect().height),
    text: box.querySelector('.dialogo-testo').textContent,
    live: document.querySelector('.dialogo-voce').textContent,
    open: s.open, story: s.story, pending: s.pending?.name ?? null, line: s.text, advances: s.advances, focusIn: s.focusInDialogue, focus: s.focus,
    dismissed: window.__DLG__.events().filter((e) => e.type === 'banco:congedo').length,
    ended: window.__DLG__.events().filter((e) => e.type === 'story:end').length,
  };
});
const closed = (p) => p.hidden && !p.open && p.height === 0 && p.text === '' && p.live === '' && !p.focusIn;
{
  // D1. La storia comincia su un giro di sole ispezioni.
  const { context, page, problems } = await open({ textSpeed: 'istantanea', reduceMotion: false }, {}, JSON.parse(compiledLoop.json));
  let p = await panel(page);
  check('D: all\'avvio su un giro di sole ispezioni la finestra resta chiusa', closed(p) && p.story === 'choice', JSON.stringify(p));
  await page.keyboard.press('Enter');
  p = await panel(page);
  check('D: e la conferma del giocatore non serve a chiudere niente', closed(p) && p.dismissed === 0 && p.advances === 0, JSON.stringify(p));
  await page.evaluate(() => window.__DLG__.interact('campana'));
  p = await panel(page);
  check('D: un\'ispezione avvia una battaglia: finestra chiusa, storia in attesa', closed(p) && p.pending === 'battle', JSON.stringify(p));
  await page.evaluate(() => window.__DLG__.resolve('vittoria'));
  p = await panel(page);
  check('D: dopo la battaglia si torna al giro e la finestra non si riapre vuota', closed(p) && p.story === 'choice' && p.focus === 'mondo', JSON.stringify(p));

  // D2. Una battuta confermata, poi solo il mondo: la finestra si chiude con quella conferma.
  await page.evaluate(() => window.__DLG__.interact('porta'));
  p = await panel(page);
  check('D: l\'ispezione apre la sua battuta', p.open && p.line === 'La porta è chiusa.' && p.story === 'ready', JSON.stringify(p));
  await page.keyboard.press('Enter');
  p = await panel(page);
  check('D: confermata la battuta, se restano solo ispezioni la finestra si chiude da sola (una pressione)', closed(p) && p.story === 'choice' && p.dismissed === 1 && p.focus === 'mondo', JSON.stringify(p));

  // D3. La fine scritta come vogliono le convenzioni: ultima battuta, regia, ending(), -> END.
  await page.evaluate(() => window.__DLG__.interact('uscita'));
  await page.keyboard.press('Enter');
  p = await panel(page);
  check('D: story:end arriva insieme all\'ultima battuta, che resta da leggere', p.open && p.line === 'Ultima riga di prova.' && p.story === 'done' && p.ended === 1 && p.live === 'Lyra: Ultima riga di prova.', JSON.stringify(p));
  await page.keyboard.press('Enter');
  p = await panel(page);
  check('D: una sola conferma chiude l\'ultima battuta', closed(p) && p.dismissed === 2 && p.focus === 'mondo', JSON.stringify(p));
  check('D (giro): nessun errore in console né richiesta fallita', problems.length === 0, problems.join(' | '));
  await context.close();
}
{
  // D4. La fixture buona: un Frammento trovato con un'ispezione riporta al giro (§6 + §7 delle convenzioni).
  const { context, page, problems } = await open({ textSpeed: 'istantanea', reduceMotion: false });
  const next = page.locator('.dialogo-avanti');
  await next.click();
  await next.click();
  await page.evaluate(() => window.__DLG__.resolve('vittoria'));
  await next.click();
  await next.click();
  await page.evaluate(() => window.__DLG__.resolve('kept'));
  await next.click();
  await next.click(); // congedo: restano le ispezioni
  await page.evaluate(() => window.__DLG__.interact('parapetto'));
  let p = await panel(page);
  check('D: l\'ispezione del parapetto mostra la battuta del Frammento', p.open && p.line === 'Sul parapetto c\'è un secondo Frammento.', JSON.stringify(p));
  await page.keyboard.press('Enter');
  p = await panel(page);
  check('D: la storia aspetta la scelta sul Frammento, finestra chiusa', closed(p) && p.pending === 'fragment', JSON.stringify(p));
  await page.evaluate(() => window.__DLG__.resolve('kept'));
  p = await panel(page);
  check('D: dopo l\'esito si torna al giro: la finestra non si riapre con la battuta già letta', closed(p) && p.story === 'choice' && p.focus === 'mondo', JSON.stringify(p));
  const before = p.dismissed;
  await page.keyboard.press('Enter');
  p = await panel(page);
  check('D: la prima conferma nel mondo non è spesa per chiudere un pannello', closed(p) && p.dismissed === before, JSON.stringify(p));
  await page.screenshot({ path: `${outDir}/dialogo-giro.png` });
  numbers.schermata_giro = `${outDir}/dialogo-giro.png`;
  await page.evaluate(() => window.__DLG__.interact('uscita'));
  p = await panel(page);
  check('D: e il giro continua a funzionare (uscita → sequenza in attesa)', p.pending === 'sequence', JSON.stringify(p));
  check('D (fixture buona): nessun errore in console né richiesta fallita', problems.length === 0, problems.join(' | '));
  await context.close();
}
// D5. Una battuta arrivata con le sue scelte: prendere la scelta è averla letta. Se la scelta porta
// a un giro di sole ispezioni o alla fine, senza un'altra battuta, la finestra si chiude con quel
// gesto: non resta aperta con la domanda già letta, e il focus torna al mondo.
for (const [how, pick] of [
  ['tastiera', async (page, n) => { for (let i = 0; i < n; i++) await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); }],
  ['mouse', async (page, n) => { await page.locator('.dialogo-scelta').nth(n).click(); }],
]) {
  for (const [target, n, story] of [['un giro di sole ispezioni', 0, 'choice'], ['la fine della storia', 1, 'done']]) {
    const { context, page, problems } = await open({ textSpeed: 'istantanea', reduceMotion: false }, {}, JSON.parse(compiledChoice.json));
    let p = await panel(page);
    const s = await page.evaluate(() => window.__DLG__.state());
    check(`D5 (${how}): la battuta arriva con le sue due scelte`, p.open && p.line === 'Vuoi guardarti intorno?' && s.choices?.length === 2 && p.focusIn, JSON.stringify({ ...p, choices: s.choices }));
    await pick(page, n);
    p = await panel(page);
    check(`D5 (${how}): presa la scelta che porta a ${target}, la finestra si chiude da sola e il focus torna al mondo`,
      closed(p) && p.story === story && p.dismissed === 1 && p.focus === 'mondo' && p.ended === (story === 'done' ? 1 : 0), JSON.stringify(p));
    await page.keyboard.press('Enter');
    p = await panel(page);
    check(`D5 (${how}): la conferma successiva non è spesa per chiudere un pannello (${target})`, closed(p) && p.dismissed === 1 && p.advances === 0, JSON.stringify(p));
    if (story === 'choice') {
      await page.evaluate(() => window.__DLG__.interact('porta'));
      p = await panel(page);
      check(`D5 (${how}): e il giro funziona: l'ispezione apre la sua battuta, non quella vecchia`, p.open && p.line === 'La porta è chiusa.' && p.live === 'Lyra: La porta è chiusa.', JSON.stringify(p));
    }
    check(`D5 (${how}, ${target}): nessun errore in console né richiesta fallita`, problems.length === 0, problems.join(' | '));
    await context.close();
  }
}

// ---------------------------------------------------------------------------------------------
// E. Tasto tenuto alla chiusura, «Torna alla scelta», congedo da una scelta senza battuta, aria-live
// ---------------------------------------------------------------------------------------------
/** Conta i clic che arrivano al pulsante del mondo (quello a cui torna il focus). */
const watchWorld = (page) => page.evaluate(() => {
  window.__mondoClicks = 0;
  document.getElementById('mondo').addEventListener('click', () => { window.__mondoClicks += 1; });
});
const worldClicks = (page) => page.evaluate(() => window.__mondoClicks);
/** Tiene premuto un tasto: la pressione e quattro ripetizioni automatiche, poi il rilascio. */
async function hold(page, key) {
  await page.keyboard.down(key);
  for (let i = 0; i < 4; i++) await page.keyboard.down(key);
  const held = await worldClicks(page);
  await page.keyboard.up(key);
  return held;
}
// E1. Il gesto che chiude la finestra, fatto con un tasto tenuto premuto: il focus torna al
// pulsante del mondo, e le ripetizioni del tasto non devono attivarlo.
for (const key of ['Enter', 'NumpadEnter', 'Space', 'KeyZ']) {
  // La scelta D5, verso il giro e verso la fine.
  for (const [target, arrows] of [['un giro di sole ispezioni', 0], ['la fine', 1]]) {
    const { context, page, problems } = await open({ textSpeed: 'istantanea', reduceMotion: false }, {}, JSON.parse(compiledChoice.json));
    await watchWorld(page);
    for (let i = 0; i < arrows; i++) await page.keyboard.press('ArrowDown');
    const held = await hold(page, key);
    const p = await panel(page);
    check(`E (${key} tenuto): la scelta che porta a ${target} chiude la finestra, una volta sola`, closed(p) && p.focus === 'mondo' && p.dismissed === 1, JSON.stringify(p));
    check(`E (${key} tenuto): le ripetizioni non attivano il pulsante del mondo che ha ricevuto il focus (${target})`, held === 0 && await worldClicks(page) === 0, `${held} clic col tasto premuto, ${await worldClicks(page)} dopo il rilascio`);
    await page.keyboard.press(key);
    check(`E (${key}): rilasciato il tasto, una pressione nuova sul mondo vale di nuovo (${target})`, await worldClicks(page) === (key === 'KeyZ' ? 0 : 1), `${await worldClicks(page)} clic`);
    check(`E (${key} tenuto, ${target}): nessun errore in console né richiesta fallita`, problems.length === 0, problems.join(' | '));
    await context.close();
  }
  // «Avanti» seguito da sole ispezioni, e l'ultima battuta della storia.
  const { context, page, problems } = await open({ textSpeed: 'istantanea', reduceMotion: false }, {}, JSON.parse(compiledLoop.json));
  await watchWorld(page);
  await page.evaluate(() => window.__DLG__.interact('porta'));
  let held = await hold(page, key);
  let p = await panel(page);
  check(`E (${key} tenuto): «Avanti» con sole ispezioni dopo chiude la finestra e non tocca il mondo`, closed(p) && p.focus === 'mondo' && p.dismissed === 1 && held === 0 && await worldClicks(page) === 0, JSON.stringify({ ...p, held, clic: await worldClicks(page) }));
  await page.evaluate(() => window.__DLG__.interact('uscita'));
  await page.keyboard.press(key); // penultima → ultima
  held = await hold(page, key);
  p = await panel(page);
  check(`E (${key} tenuto): l'ultima battuta si chiude e le ripetizioni non toccano il mondo`, closed(p) && p.story === 'done' && p.focus === 'mondo' && p.dismissed === 2 && held === 0 && await worldClicks(page) === 0, JSON.stringify({ ...p, held, clic: await worldClicks(page) }));
  check(`E (${key} tenuto, giro): nessun errore in console né richiesta fallita`, problems.length === 0, problems.join(' | '));
  await context.close();
}
{
  // E2. «Torna alla scelta» (fixture buona, altare): le scelte tornano senza una battuta nuova.
  const { context, page, problems, st } = await open({ textSpeed: 'istantanea', reduceMotion: false });
  await page.keyboard.press('Enter'); await page.keyboard.press('Enter');
  await page.evaluate(() => window.__DLG__.resolve('vittoria'));
  await page.keyboard.press('Enter'); await page.keyboard.press('Enter');
  await page.evaluate(() => window.__DLG__.resolve('kept'));
  await page.keyboard.press('Enter'); await page.keyboard.press('Enter');
  await page.evaluate(() => { window.__DLG__.interact('uscita'); window.__DLG__.resolve('fatto'); });
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await page.evaluate(() => window.__DLG__.resolve('vittoria'));
  await page.keyboard.press('Enter');
  await page.evaluate(() => window.__DLG__.resolve('vittoria'));
  await page.keyboard.press('Enter');
  let s = await st();
  check('E: all\'altare la domanda arriva con le sue scelte', s.text === 'Adesso bisogna scegliere.' && s.choices?.length === 3, JSON.stringify({ text: s.text, choices: s.choices?.map((c) => c.text) }));
  await page.keyboard.press('Enter'); // Accendere → avviso
  s = await st();
  check('E: «Accendere» porta all\'avviso con le sue due scelte', s.text === 'Questa scelta cancella i testi di prova.' && s.choices?.map((c) => c.text).join('|') === 'Continua|Torna alla scelta', JSON.stringify({ text: s.text, choices: s.choices?.map((c) => c.text) }));
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); // Torna alla scelta
  s = await st();
  const p = await panel(page);
  check('E: dopo «Torna alla scelta» tornano le tre scelte dell\'altare', s.open && s.choices?.map((c) => c.text).join('|') === 'Accendere|Spezzare|Raccontare: manca qualcosa' && s.focus === 'Accendere', JSON.stringify({ choices: s.choices?.map((c) => c.text), focus: s.focus }));
  check('E: e l\'avviso già letto non è più sullo schermo sopra di loro, né nella regione aria-live', s.text === null && p.text === '' && p.live === '' && !p.hidden
    && await page.evaluate(() => document.querySelector('.dialogo-nome').hidden && document.querySelector('.dialogo').dataset.cat === ''), JSON.stringify(p));
  await page.screenshot({ path: `${outDir}/dialogo-torna-alla-scelta.png` });
  numbers.schermata_torna = `${outDir}/dialogo-torna-alla-scelta.png`;
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); // Spezzare → finale B
  s = await st();
  check('E: e da lì la scelta funziona (finale B, ultima battuta)', s.text === 'Resta il buio e resta la memoria.' && s.ending === 'B', JSON.stringify({ text: s.text, ending: s.ending }));
  check('E (torna alla scelta): nessun errore in console né richiesta fallita', problems.length === 0, problems.join(' | '));
  await context.close();
}
// E3. Scelte arrivate senza battuta: prenderne una che porta alla fine o a sole ispezioni chiude
// la finestra, ed è un congedo (onDismiss) come dopo una battuta.
for (const [target, arrows, story] of [['un giro di sole ispezioni', 0, 'choice'], ['la fine della storia', 1, 'done']]) {
  const { context, page, problems, st } = await open({ textSpeed: 'istantanea', reduceMotion: false }, {}, JSON.parse(compiledBare.json));
  const s = await st();
  let p = await panel(page);
  check(`E: scelte senza battuta: la finestra si apre con le sole scelte (${target})`, s.open && s.text === null && s.choices?.length === 2 && p.text === '' && p.dismissed === 0, JSON.stringify({ ...p, choices: s.choices }));
  for (let i = 0; i < arrows; i++) await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  p = await panel(page);
  check(`E: presa la scelta che porta a ${target}, la finestra si chiude e la scena riceve il congedo, una volta`, closed(p) && p.story === story && p.dismissed === 1 && p.focus === 'mondo' && p.ended === (story === 'done' ? 1 : 0), JSON.stringify(p));
  check(`E (senza battuta, ${target}): nessun errore in console né richiesta fallita`, problems.length === 0, problems.join(' | '));
  await context.close();
}
{
  // E5. Il caso opposto a «Torna alla scelta»: le scelte arrivano dopo «Avanti», senza una battuta
  // nuova, perché la loro condizione interroga il gioco. Sono le scelte di quella battuta, che resta.
  const asked = compileInk(fileURLToPath(new URL('../test/fixtures/story/finestra/domanda.ink', import.meta.url)));
  if (!asked.ok) { console.error('La fixture domanda.ink non compila:', asked.problems); process.exit(1); }
  const { context, page, problems, st } = await open({ textSpeed: 'istantanea', reduceMotion: false }, {}, JSON.parse(asked.json));
  let s = await st();
  check('E: la battuta arriva da sola: le scelte aspettano la risposta del gioco', s.text === 'Che cosa fai adesso?' && s.choices === null && s.story === 'ready', JSON.stringify({ text: s.text, choices: s.choices, story: s.story }));
  await page.keyboard.press('Enter');
  s = await st();
  const p = await panel(page);
  check('E: dopo «Avanti» arrivano le sue scelte, e la battuta resta sullo schermo sopra di loro', s.open && s.text === 'Che cosa fai adesso?' && p.text === 'Che cosa fai adesso?' && s.choices?.map((c) => c.text).join('|') === 'Resto qui|Vado via' && s.focus === 'Resto qui', JSON.stringify({ text: p.text, choices: s.choices?.map((c) => c.text), focus: s.focus }));
  await page.keyboard.press('Enter');
  const end = await panel(page);
  check('E: presa la scelta, la storia finisce e la finestra si congeda', closed(end) && end.story === 'done' && end.dismissed === 1, JSON.stringify(end));
  check('E (scelte dopo «Avanti»): nessun errore in console né richiesta fallita', problems.length === 0, problems.join(' | '));
  await context.close();
}
{
  // E4. La regione aria-live c'è, vuota, prima della prima battuta: quando la battuta arriva è un
  // aggiornamento di una regione che il lettore di schermo conosce già, non una regione che
  // compare piena. Si guarda l'albero di accessibilità di Chromium (CDP), non solo il DOM.
  const { context, page, problems } = await open({ textSpeed: 'istantanea', reduceMotion: false }, {}, JSON.parse(compiledLoop.json));
  const client = await context.newCDPSession(page);
  await client.send('Accessibility.enable');
  const liveRegions = async () => {
    const { nodes } = await client.send('Accessibility.getFullAXTree');
    const byId = new Map(nodes.map((n) => [n.nodeId, n]));
    const textOf = (n) => (n.childIds ?? []).map((id) => byId.get(id)).filter(Boolean).map((c) => (c.role?.value === 'StaticText' ? c.name?.value ?? '' : textOf(c))).join('');
    return nodes.filter((n) => !n.ignored && (n.properties ?? []).some((q) => q.name === 'live' && q.value.value === 'polite') && n.role?.value === 'status')
      .map((n) => ({ role: n.role.value, text: textOf(n) }));
  };
  await page.evaluate(() => {
    const live = document.querySelector('.dialogo-voce');
    window.__voce = [];
    new MutationObserver(() => {
      if (live.textContent) window.__voce.push({ text: live.textContent, inPannello: !!live.closest('.dialogo'), nascosta: !!live.closest('[hidden]'), pannelloChiuso: document.querySelector('.dialogo').hidden });
    }).observe(live, { childList: true, characterData: true, subtree: true });
  });
  let p = await panel(page);
  const before = await liveRegions();
  check('E: a finestra chiusa la regione aria-live della finestra è già nell\'albero di accessibilità, vuota', closed(p) && before.length === 1 && before[0].text === '', JSON.stringify(before));
  await page.evaluate(() => window.__DLG__.interact('porta'));
  const after = await liveRegions();
  p = await panel(page);
  check('E: la prima battuta è scritta in quella stessa regione (un aggiornamento, non una regione nuova)', p.open && after.length === 1 && after[0].text === 'Lyra: La porta è chiusa.', JSON.stringify(after));
  const writes = await page.evaluate(() => window.__voce);
  check('E: la regione non sta nel pannello e non è mai dentro un elemento nascosto', writes.length === 1 && !writes[0].inPannello && !writes[0].nascosta, JSON.stringify(writes));
  await page.keyboard.press('Enter');
  const shut = await liveRegions();
  check('E: chiusa la finestra la regione resta nell\'albero, di nuovo vuota', shut.length === 1 && shut[0].text === '', JSON.stringify(shut));
  // La stessa battuta due volte di fila: la regione si vuota e si riscrive, così è annunciata di nuovo.
  await page.evaluate(() => window.__DLG__.interact('porta'));
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  check('E: riaperta sulla stessa battuta, la regione la riceve di nuovo', (await liveRegions())[0]?.text === 'Lyra: La porta è chiusa.' && (await page.evaluate(() => window.__voce.length)) === 2, JSON.stringify(await page.evaluate(() => window.__voce)));
  check('E (aria-live): nessun errore in console né richiesta fallita', problems.length === 0, problems.join(' | '));
  await context.close();
}

await browser.close();
server.close();

let fail = 0;
for (const c of checks) {
  if (!c.ok) fail++;
  console.log(`${c.ok ? 'PASS' : 'FAIL'}  ${c.name}${c.detail ? `  (${c.detail})` : ''}`);
}
writeFileSync(`${outDir}/e2e-dialogue.json`, `${JSON.stringify({ ok: fail === 0, controlli: checks, numeri: numbers }, null, 2)}\n`);
console.log(`${checks.length - fail}/${checks.length} controlli superati`);
process.exit(fail ? 1 : 0);

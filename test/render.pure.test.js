// Parti pure del renderer (src/render/): animazioni degli sprite, inquadrature, LUT, limite dei
// lampi (TARGET P5). Niente WebGL: il disegno vero lo prova e2e/render.mjs nel browser.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { direzioneDi, durata, fotogramma, risolviAnim, risolviConSinonimi } from '../src/render/anim.js';
import { altezzaVisibile, dolce, interpola, pixelPerTexel, posaDa, posizioneCamera } from '../src/render/inquadratura.js';
import { LATO_LUT, RICETTE, grada, mescolaTabelle, testoCube } from '../src/render/lut.js';
import { LAMPO_SPRITE_LIEVE, creaBilancio, creaCaso, creaLampiDiColpo, creaLimitatore, ondaScossa, rampa, variazioniBruscheAlSecondo } from '../src/render/lampi.js';
import { creaRenderMuto } from '../src/render/muto.js';

const atlante = (nome) => JSON.parse(readFileSync(new URL(`../assets/sprites/${nome}.json`, import.meta.url), 'utf8'));

test('direzioneDi: z positivo è verso la telecamera (sud)', () => {
  assert.equal(direzioneDi(1, 0), 'e');
  assert.equal(direzioneDi(-1, 0.5), 'w');
  assert.equal(direzioneDi(0.2, 1), 's');
  assert.equal(direzioneDi(0, -1), 'n');
});

test('risolviAnim: gli eroi hanno quattro direzioni, i nemici si specchiano', () => {
  const kaelen = atlante('kaelen');
  assert.deepEqual(risolviAnim(kaelen, 'walk', 'w'), { nome: 'walk_w', specchio: false });
  assert.deepEqual(risolviAnim(kaelen, 'hurt', 'n'), { nome: 'hurt', specchio: false });
  const sordina = atlante('sordina');
  assert.deepEqual(risolviAnim(sordina, 'idle', 'w'), { nome: 'idle', specchio: true });
  assert.deepEqual(risolviAnim(sordina, 'idle', 'e'), { nome: 'idle', specchio: false });
  assert.equal(risolviAnim(sordina, 'vola', 'e'), null);
});

test('risolviAnim: NOVE attacca solo di fianco e usa l’ultimo fianco guardato', () => {
  const nove = atlante('nove');
  assert.equal(risolviAnim(nove, 'attack', 'n', 'w').nome, 'attack_w');
  assert.equal(risolviAnim(nove, 'attack', 's', 'e').nome, 'attack_e');
  assert.equal(risolviAnim(nove, 'sfiato', 's').nome, 'sfiato_s');
});

test('risolviConSinonimi: la battaglia chiede gli stessi nomi a eroi e nemici', () => {
  const campanaro = atlante('campanaro');
  assert.equal(risolviConSinonimi(campanaro, 'attack', 'w').nome, 'attacco');
  assert.equal(risolviConSinonimi(campanaro, 'hurt', 'w').nome, 'colpito');
  assert.equal(risolviConSinonimi(campanaro, 'down', 'w').nome, 'sconfitta');
  assert.equal(risolviConSinonimi(campanaro, 'walk', 'w').nome, 'idle'); // i nemici non hanno il passo
  const lyra = atlante('lyra');
  assert.equal(risolviConSinonimi(lyra, 'colpito', 'e').nome, 'hurt');
  assert.equal(risolviConSinonimi(lyra, 'infranto', 'e'), null);
});

test('ogni animazione di ogni atlante sta dentro la sua immagine dichiarata', () => {
  for (const nome of ['kaelen', 'lyra', 'nove', 'campanaro', 'sordina', 'sordina_prima', 'sordina_grave']) {
    const a = atlante(nome);
    for (const dir of ['n', 'w', 's', 'e']) {
      for (const richiesta of ['idle', 'walk', 'attack', 'hurt', 'down']) {
        assert.ok(risolviConSinonimi(a, richiesta, dir), `${nome}: manca ${richiesta} verso ${dir}`);
      }
    }
  }
});

test('fotogramma: ciclo e fermo sull’ultimo', () => {
  const ciclo = { frames: 4, fps: 4, loop: true };
  assert.equal(fotogramma(ciclo, 0).indice, 0);
  assert.equal(fotogramma(ciclo, 1.3).indice, 1);
  assert.equal(fotogramma(ciclo, 1.3).finita, false);
  const colpo = { frames: 6, fps: 12, loop: false };
  assert.equal(durata(colpo), 0.5);
  assert.deepEqual(fotogramma(colpo, 0.49), { indice: 5, finita: false });
  assert.deepEqual(fotogramma(colpo, 0.5), { indice: 5, finita: true });
  const out = { indice: 0, finita: false };
  assert.equal(fotogramma(colpo, 9, out), out, 'riusa l’oggetto dato');
});

test('posizioneCamera: distanza dal bersaglio rispettata, inclinazione verso il basso', () => {
  const posa = posaDa({ bersaglio: [2, 1, -1], distanza: 20, inclinazione: 30, imbardata: 0, fov: 20 });
  const p = posizioneCamera(posa);
  assert.ok(Math.abs(Math.hypot(p[0] - 2, p[1] - 1, p[2] + 1) - 20) < 1e-9);
  assert.ok(Math.abs(p[1] - 11) < 1e-9, 'sin 30° × 20 m sopra il bersaglio');
  assert.equal(p[0], 2);
  const girata = posizioneCamera(posaDa({ bersaglio: [0, 0, 0], distanza: 10, inclinazione: 0, imbardata: 90, fov: 20 }));
  assert.ok(Math.abs(girata[0] - 10) < 1e-9 && Math.abs(girata[2]) < 1e-9);
});

test('interpola: parte e arriva esattamente, con entrata e uscita dolci', () => {
  const da = posaDa({ bersaglio: [0, 0, 0], distanza: 10, inclinazione: 10, fov: 20 });
  const a = posaDa({ bersaglio: [4, 2, 0], distanza: 30, inclinazione: 20, fov: 24 });
  const out = new Float64Array(8);
  assert.deepEqual(Array.from(interpola(da, a, 0, out)), Array.from(da));
  assert.deepEqual(Array.from(interpola(da, a, 1, out)), Array.from(a));
  assert.equal(interpola(da, a, 0.5, out)[3], 20);
  assert.ok(dolce(0.1) < 0.1 && dolce(0.9) > 0.9);
});

test('le inquadrature del Ponte tengono gli sprite fra 2 e 4 pixel di schermo per pixel a 720p', async () => {
  const { PONTE } = await import('../src/data/world/ponte.js');
  for (const nome of ['esplorazione', 'battaglia']) {
    const posa = posaDa(PONTE.camere[nome]);
    const k = pixelPerTexel(posa, 720);
    assert.ok(k >= 2 && k <= 4, `${nome}: ${k.toFixed(2)} px per pixel di sprite`);
    assert.ok(PONTE.camere[nome].fov <= 25, 'campo stretto: prospettiva da diorama');
  }
  assert.ok(altezzaVisibile(posaDa(PONTE.camere.battaglia)) > 6);
});

test('LUT: l’asse dei grigi resta ordinato e dentro [0, 1]', () => {
  for (const nome of Object.keys(RICETTE)) {
    let prima = -1;
    for (let i = 0; i <= 32; i++) {
      const v = i / 32;
      const c = grada(nome, v, v, v);
      for (const x of c) assert.ok(x >= 0 && x <= 1);
      const y = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
      assert.ok(y > prima, `${nome}: luminanza non crescente a ${v}`);
      prima = y;
    }
  }
  assert.throws(() => grada('atto9', 0, 0, 0), /LUT sconosciuta/);
});

test('LUT: le ricette hanno il carattere dichiarato', () => {
  const ombra1 = grada('atto1', 0.15, 0.15, 0.15);
  assert.ok(ombra1[2] > ombra1[0], 'atto I: ombre verso l’indaco');
  const luce1 = grada('atto1', 0.85, 0.85, 0.85);
  assert.ok(luce1[0] > luce1[2], 'atto I: luci verso l’ambra');
  const ombra3 = grada('atto3', 0.15, 0.15, 0.15);
  assert.ok(ombra3[0] > ombra3[1], 'atto III: ombre verso il cremisi');
});

test('LUT: i file .cube consegnati sono quelli che il codice genera', () => {
  for (const nome of Object.keys(RICETTE)) {
    const file = readFileSync(new URL(`../assets/textures/lut/${nome}.cube`, import.meta.url), 'utf8');
    assert.equal(file, testoCube(nome), `${nome}.cube non è aggiornato: node src/render/lut_build.mjs`);
    assert.equal(file.split('\n').filter((r) => /^[\d.]+ [\d.]+ [\d.]+$/.test(r)).length, LATO_LUT ** 3);
  }
});

test('mescolaTabelle: estremi esatti, nessuna allocazione', () => {
  const a = new Uint8Array([0, 100, 200, 255]);
  const b = new Uint8Array([255, 100, 0, 255]);
  const dest = new Uint8Array(4);
  assert.equal(mescolaTabelle(a, b, 0, dest), dest);
  assert.deepEqual(Array.from(dest), [0, 100, 200, 255]);
  assert.deepEqual(Array.from(mescolaTabelle(a, b, 1, dest)), [255, 100, 0, 255]);
  assert.deepEqual(Array.from(mescolaTabelle(a, b, 0.5, dest)), [127, 100, 100, 255]);
  assert.throws(() => mescolaTabelle(a, new Uint8Array(3), 0.5, dest));
});

test('P5: il limitatore non concede mai più di tre lampi in un secondo', () => {
  const lim = creaLimitatore({ max: 3, finestraMs: 1000 });
  const concessi = [];
  for (let t = 0; t < 10_000; t += 50) if (lim.consenti(t)) concessi.push(t);
  for (let i = 0; i < concessi.length; i++) {
    const inFinestra = concessi.filter((t) => t >= concessi[i] && t < concessi[i] + 1000).length;
    assert.ok(inFinestra <= 3, `${inFinestra} lampi nel secondo che parte a ${concessi[i]} ms`);
  }
  assert.ok(concessi.length >= 28, 'ma tre al secondo li concede');
  lim.azzera();
  assert.equal(lim.consenti(0), true);
});

test('P5: rampa e conteggio delle variazioni brusche', () => {
  assert.equal(rampa(0, 1, 2, 0.1), 0.2);
  assert.equal(rampa(0.95, 1, 2, 0.1), 1);
  assert.equal(rampa(1, 0, 0.5, 0.1), 0.95);
  // Un lampo ogni 15 frame a 60 fps = 4 lampi al secondo, ognuno un salto in su (la discesa è dolce).
  const serie = [];
  for (let k = 0; k < 120; k++) serie.push(0.2 + (k % 15 === 0 ? 0.5 : Math.max(0, 0.5 - (k % 15) * 0.05)));
  assert.equal(variazioniBruscheAlSecondo(serie, 60, 0.1), 4);
  assert.equal(variazioniBruscheAlSecondo(serie.map(() => 0.3), 60, 0.1), 0);
});

test('P5: il bilancio non lascia mai più di `max` transizioni in una finestra, comunque arrivino le richieste', () => {
  const caso = creaCaso(7);
  for (const max of [2, 4]) {
    const b = creaBilancio({ max, finestraMs: 1000 });
    const concesse = [];
    let t = 0;
    for (let k = 0; k < 400; k++) {
      t += caso() * 300;
      const scarti = caso() < 0.5 ? [0, 280] : [120, 1750];
      if (b.prenota(t, scarti)) for (const s of scarti) concesse.push(t + s);
      assert.ok(b.picco() <= max);
    }
    assert.ok(concesse.length > 40, 'qualcosa lo concede');
    for (const a of concesse) {
      const n = concesse.filter((x) => x >= a && x < a + 1000).length;
      assert.ok(n <= max, `${n} transizioni nel secondo che parte a ${a.toFixed(0)} ms (max ${max})`);
    }
  }
});

test('P5: il bilancio rifiuta in blocco, cambia tetto e registra le variazioni imposte', () => {
  const b = creaBilancio({ max: 4, finestraMs: 1000 });
  assert.equal(b.prenota(0, [0, 280]), true);
  assert.equal(b.prenota(100, [0, 280]), true);
  assert.equal(b.prenota(200, [0, 280]), false, 'la terza coppia nel secondo non entra');
  assert.equal(b.picco(), 4);
  assert.equal(b.prenota(1300, [0, 280]), true, 'passata la finestra torna il posto');
  b.max = 2;
  assert.equal(b.prenota(1400, [0]), false);
  b.registra(1400, [0]);
  assert.equal(b.picco(), 3, 'una variazione imposta si registra anche oltre il tetto');
  b.azzera();
  assert.equal(b.picco(), 0);
  assert.equal(b.prenota(1500, [0, 1, 2]), false, 'più transizioni del tetto in una richiesta sola');
});

test('P5: la scossa è un solo andare e tornare', () => {
  assert.equal(ondaScossa(0, 0.2), 0);
  assert.equal(ondaScossa(0.2, 0.2), 0);
  assert.equal(ondaScossa(0.5, 0.2), 0);
  let segni = 0; let prima = 0; let massimo = 0;
  for (let t = 0.002; t < 0.2; t += 0.002) {
    const v = ondaScossa(t, 0.2);
    assert.ok(v >= 0, 'non cambia mai verso');
    const d = Math.sign(v - prima);
    if (d !== 0 && d !== segni) { segni = d; if (d < 0) massimo++; }
    prima = v;
  }
  assert.equal(massimo, 1, 'un solo massimo');
});

test('il caso con seme è ripetibile e sta in [0, 1)', () => {
  const a = creaCaso(42); const b = creaCaso(42);
  const va = Array.from({ length: 50 }, () => a());
  assert.deepEqual(va, Array.from({ length: 50 }, () => b()));
  assert.ok(va.every((v) => v >= 0 && v < 1));
  a.seme(42);
  assert.equal(a(), va[0]);
});

test('renderer muto: stessa interfaccia, promesse che si risolvono', async () => {
  const r = creaRenderMuto('prova');
  await r.loadArea('ponte');
  await r.setCamera('battaglia', { ms: 0 });
  const a = r.spawnActor('kaelen', 'kaelen', { x: 1, z: 2, facing: 'e' });
  await a.walkTo(3, 0);
  assert.deepEqual(a.position(), [3, 0, 0]);
  assert.equal(r.actor('kaelen'), a);
  await r.battle.enter({ eroi: ['kaelen'], nemici: [] });
  await r.fx('infranto', { su: 'kaelen' });
  await r.battle.exit();
  a.remove();
  assert.equal(r.actor('kaelen'), null);
  assert.equal(r.stato().muto, true);
});

test('P5, lampi dei colpi: stanno nel bilancio comune agli impulsi; i colpi insieme sono un lampo; con gli Infranti in mezzo non si sommano', () => {
  const IMPULSO = [0, 280];
  // Scenario H della verifica: quattro nemici colpiti insieme, 6 volte al secondo per 2,5 s.
  {
    const bilancio = creaBilancio({ max: 4, finestraMs: 1100 });
    const lampi = creaLampiDiColpo({ bilancio });
    const partiti = [];
    let fusi = 0, negati = 0;
    for (let k = 0; k < 15; k++) {
      const t = 100 + (k * 1000) / 6;
      for (let bersaglio = 0; bersaglio < 4; bersaglio++) {
        const e = lampi.chiedi(t, IMPULSO);
        if (e === 1) partiti.push(t); else if (e === 2) fusi++; else negati++;
      }
    }
    for (const a of partiti) assert.ok(partiti.filter((b) => b >= a && b < a + 1000).length <= 2, `finestra da ${a}`);
    assert.ok(partiti.length >= 4 && partiti.length <= 6, `${partiti.length} lampi in 2,5 s`);
    assert.equal(fusi, partiti.length * 3, 'gli altri tre bersagli dello stesso colpo si fondono nel lampo partito');
    assert.equal(negati, (15 - partiti.length) * 4);
  }
  // Scenario J della verifica del Gate 1b: quattro nemici a 5 colpi al secondo sfasati di 110 ms, e due
  // Infranti dal motore in mezzo. L'impulso dell'Infranto e la sua scossa prenotano nello STESSO bilancio:
  // contando insieme i lampi dei colpi e gli impulsi, in nessuna finestra di un secondo ne partono più di due.
  {
    const bilancio = creaBilancio({ max: 4, finestraMs: 1100 });
    const lampi = creaLampiDiColpo({ bilancio });
    const richieste = [];
    for (let j = 0; j < 4; j++) for (let k = 0; k < 15; k++) richieste.push({ t: 100 + j * 110 + k * 200, tipo: 'colpo' });
    richieste.push({ t: 600, tipo: 'infranto' }, { t: 1700, tipo: 'infranto' });
    richieste.sort((a, b) => a.t - b.t || (a.tipo === 'infranto' ? -1 : 1));
    const lampiPartiti = [];
    let colpiPieni = 0, impulsi = 0;
    for (const r of richieste) {
      if (r.tipo === 'infranto') {
        if (bilancio.prenota(r.t, IMPULSO)) { lampi.impulso(r.t); lampiPartiti.push(r.t); impulsi++; }
      } else if (lampi.chiedi(r.t, IMPULSO) === 1) { lampiPartiti.push(r.t); colpiPieni++; }
    }
    for (const a of lampiPartiti) {
      const n = lampiPartiti.filter((b) => b >= a && b < a + 1000).length;
      assert.ok(n <= 2, `${n} lampi (colpi e impulsi insieme) nel secondo che parte a ${a} ms`);
    }
    assert.ok(bilancio.picco() <= 4, 'il bilancio non supera mai il suo tetto');
    assert.ok(colpiPieni >= 4, `i colpi non spariscono: ${colpiPieni} pieni`);
    assert.ok(colpiPieni + impulsi <= 9, `${colpiPieni + impulsi} lampi in 3,4 s`);
  }
  // La fusione vale entro 100 ms dall'inizio del lampo (di un colpo o di un impulso segnato), non oltre.
  const l = creaLampiDiColpo({ bilancio: creaBilancio({ max: 6, finestraMs: 1000 }), fusioneMs: 100 });
  assert.deepEqual([0, 60, 100, 101, 150, 202, 303, 400, 1000].map((t) => l.chiedi(t, [0, 50])), [1, 2, 2, 1, 2, 1, 0, 0, 1]);
  l.impulso(1500);
  assert.equal(l.chiedi(1590, [0, 50]), 2, 'il colpo che arriva con un impulso della regia è lo stesso lampo');
  l.azzera();
  assert.equal(l.chiedi(1595, [0, 50]), 1);
  // «Meno lampi»: la luce della figura è una rampa che resta sotto 0,10 di luminanza (emissiva = lampo × 2,6).
  assert.ok(LAMPO_SPRITE_LIEVE.picco * 2.6 < 0.1);
  let v = 0, passi = 0;
  while (v < LAMPO_SPRITE_LIEVE.picco) { const prima = v; v = rampa(v, LAMPO_SPRITE_LIEVE.picco, LAMPO_SPRITE_LIEVE.salitaAlSecondo, 1 / 60); assert.ok((v - prima) * 2.6 < 0.01); passi++; }
  assert.ok(passi >= 10, 'la salita dura almeno un sesto di secondo');
});

test('P5, lampi dei colpi: il renderer decide una volta, nel bilancio della regia, per sbiancarsi, posa e anello (statico)', () => {
  const indice = readFileSync(new URL('../src/render/index.js', import.meta.url), 'utf8');
  const effetti = readFileSync(new URL('../src/render/fx.js', import.meta.url), 'utf8');
  assert.equal((indice.match(/\.flash\(/g) ?? []).length, 1, 'un solo punto del renderer sbianca le figure');
  assert.match(indice, /const lampo = fx\.lampoDiColpo\(\);[\s\S]{0,120}a\.flash\(1, !!ctx\.settings\.reduceFlash\)/);
  assert.match(indice, /if \(conPosa && lampo > 0 && a\.richiesta !== 'hurt' && !infranti\.has\(a\.id\)\)/, 'la posa parte solo con il lampo; chi è Infranto resta a terra');
  assert.match(indice, /fx\.avvia\('colpo', punto, \{ \.\.\.opts, lampo \}\)/, "l'anello segue la stessa decisione");
  // In fx.js i colpi non hanno un limitatore loro: prenotano nel bilancio degli impulsi.
  assert.doesNotMatch(effetti, /colpo: creaLimitatore/);
  assert.match(effetti, /creaLampiDiColpo\(\{ bilancio \}\)/);
  assert.match(effetti, /const pieno = \(o\.lampo \?\? lampoDiColpo\(\)\) > 0;/);
});

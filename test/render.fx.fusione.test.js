// Il colpo che il motore emette insieme a un Infranto ('infranto' e poi 'damage' sullo stesso nemico, nello
// stesso passo) è, per un pixel, lo stesso lampo dell'impulso dell'Infranto: in fx.js l'impulso segna
// l'inizio del lampo (lampiColpo.impulso) e il colpo che segue si fonde (lampoDiColpo() → 2): la figura
// sbianca e l'anello è pieno, senza costare transizioni nel bilancio. Senza il segno il colpo chiede un
// lampo nuovo, e a ridosso dell'Infranto il bilancio lo nega (0): niente sbiancarsi, anello ridotto.
// Questo test carica il vero src/render/fx.js (three.js dal vendor, come nell'import map di index.html).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

const three = new URL('../vendor/three/build/three.module.js', import.meta.url).href;
register(`data:text/javascript,${encodeURIComponent(`
export async function resolve(spec, ctx, next) {
  if (spec === 'three') return { url: ${JSON.stringify(three)}, shortCircuit: true };
  return next(spec, ctx);
}`)}`, import.meta.url);

const THREE = await import('three');
const { creaFx } = await import('../src/render/fx.js');

function nuovoFx(reduceFlash = false) {
  const regia = {
    uColoreLampo: { value: new THREE.Color() }, uLampo: { value: 0 }, uBuio: { value: 0 },
    uDesat: { value: 0 }, uVignetta: { value: 0 }, uSagome: { value: 0 },
  };
  const fx = creaFx({
    aria: new THREE.Group(), luci: new THREE.Group(), regia, passoRegia: { enabled: false },
    impostazioni: () => ({ reduceFlash, reduceMotion: false }),
  });
  fx.seme(7);
  fx.aggiorna(2); // l'orologio parte lontano dallo zero: nessuna finestra del bilancio aperta
  return fx;
}

for (const meno of [false, true]) {
  test(`fx: il colpo che arriva con l'Infranto si fonde con il suo lampo (Meno lampi: ${meno})`, () => {
    const fx = nuovoFx(meno);
    fx.avvia('infranto', [0, 0, 0]);
    assert.equal(fx.lampoDiColpo(), 2, 'stesso passo dell\'Infranto: è lo stesso lampo');
    // Oltre la finestra di fusione (100 ms) il colpo non è più lo stesso lampo.
    fx.aggiorna(0.2);
    assert.notEqual(fx.lampoDiColpo(), 2, 'a 200 ms dall\'Infranto il colpo è un lampo a sé');
  });
}

test('fx: senza Infranto il primo colpo è un lampo nuovo, il secondo entro 100 ms si fonde', () => {
  const fx = nuovoFx();
  assert.equal(fx.lampoDiColpo(), 1);
  fx.aggiorna(0.05);
  assert.equal(fx.lampoDiColpo(), 2);
});

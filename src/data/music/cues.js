// Brani ed effetti della vertical slice: quali file del manifesto suona ogni id.
// I punti di loop vengono da loops.js, generato dalla pipeline (tools/audio/build.py) contando i
// campioni dei file consegnati.

import { LOOPS } from './loops.js';

/**
 * id del cue → { stems: [{ asset, layer?, on? }], loop, gainDb? }
 * Uno stem senza `layer` suona sempre; uno con `layer` si accende con music:layer (A4: tutti gli
 * stem di un cue partono allo stesso istante e restano sullo stesso orologio).
 */
export const CUES = Object.freeze({
  titolo: { stems: [{ asset: 'musica-titolo' }], loop: LOOPS['musica-titolo'] },
  ponte: { stems: [{ asset: 'musica-ponte' }], loop: LOOPS['musica-ponte'] },
  battaglia: { stems: [{ asset: 'musica-battaglia' }], loop: LOOPS['musica-battaglia'] },
});

/** id dell'effetto → { assets: [id nel manifesto, …varianti], gain?, minGapMs? } */
export const SFX = Object.freeze({
  'ui-sposta': { assets: ['sfx-ui-sposta'], minGapMs: 25 },
  'ui-conferma': { assets: ['sfx-ui-conferma'] },
  'ui-annulla': { assets: ['sfx-ui-annulla'] },
  colpo: { assets: ['sfx-colpo'] },
  'colpo-critico': { assets: ['sfx-colpo-critico'] },
  'risonanza-incrinata': { assets: ['sfx-risonanza-incrinata'] },
  infranto: { assets: ['sfx-infranto'] },
  contrattacco: { assets: ['sfx-contrattacco'] },
  barriera: { assets: ['sfx-barriera'] },
  ritardo: { assets: ['sfx-ritardo'] },
  anticipo: { assets: ['sfx-anticipo'] },
  sfiato: { assets: ['sfx-sfiato'] },
  servo: { assets: ['sfx-servo'] },
  cadenza: { assets: ['sfx-cadenza'] },
  ko: { assets: ['sfx-ko'] },
  'campana-ponte': { assets: ['sfx-campana-ponte'], minGapMs: 200 },
  'passi-pietra': { assets: ['sfx-passi-pietra-1', 'sfx-passi-pietra-2', 'sfx-passi-pietra-3', 'sfx-passi-pietra-4'], minGapMs: 120 },
});

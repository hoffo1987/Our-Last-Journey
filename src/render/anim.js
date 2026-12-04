// Animazioni degli sprite: scelta della riga dell'atlante e del fotogramma. Funzioni pure sugli
// atlanti di assets/sprites/*.json, provate in Node (test/render.anim.test.js).

export const DIREZIONI = Object.freeze(['n', 'w', 's', 'e']);

/** Direzione cardinale di uno spostamento (dx, dz): z > 0 è verso la telecamera, cioè «s». */
export function direzioneDi(dx, dz) {
  if (Math.abs(dx) >= Math.abs(dz)) return dx >= 0 ? 'e' : 'w';
  return dz >= 0 ? 's' : 'n';
}

/**
 * Risolve un'animazione richiesta («walk», «attack», «colpito»…) nell'atlante.
 * Restituisce { nome, specchio }: `specchio` vale per gli atlanti a una sola direzione (i nemici,
 * disegnati rivolti a est), che si ribaltano per guardare a ovest.
 * Ordine: nome esatto; nome_direzione; per chi non ha la direzione (NOVE attacca solo di fianco)
 * il fianco più vicino; infine null.
 */
export function risolviAnim(atlante, richiesta, dir = 's', fianco = 'e') {
  const a = atlante.anims;
  const direzionale = 'idle_s' in a;
  if (richiesta in a) return { nome: richiesta, specchio: !direzionale && dir === 'w' };
  const conDir = `${richiesta}_${dir}`;
  if (conDir in a) return { nome: conDir, specchio: false };
  const diFianco = `${richiesta}_${dir === 'w' || dir === 'e' ? dir : fianco}`;
  if (diFianco in a) return { nome: diFianco, specchio: false };
  return null;
}

/** Sinonimi fra il lessico degli eroi e quello dei nemici: la battaglia chiede sempre gli stessi nomi. */
const SINONIMI = Object.freeze({
  attack: 'attacco', attacco: 'attack',
  hurt: 'colpito', colpito: 'hurt',
  down: 'sconfitta', sconfitta: 'down',
});

export function risolviConSinonimi(atlante, richiesta, dir, fianco) {
  return risolviAnim(atlante, richiesta, dir, fianco)
    ?? (richiesta in SINONIMI ? risolviAnim(atlante, SINONIMI[richiesta], dir, fianco) : null)
    ?? (richiesta === 'walk' ? risolviAnim(atlante, 'idle', dir, fianco) : null);
}

/**
 * Fotogramma al tempo t (secondi dall'inizio): { indice, finita }.
 * Le animazioni non cicliche si fermano sull'ultimo fotogramma.
 */
export function fotogramma(def, t, out = { indice: 0, finita: false }) {
  const k = Math.floor(Math.max(0, t) * def.fps);
  if (def.loop) {
    out.indice = k % def.frames;
    out.finita = false;
  } else {
    out.indice = Math.min(def.frames - 1, k);
    out.finita = k >= def.frames;
  }
  return out;
}

/** Durata in secondi di un'animazione non ciclica. */
export function durata(def) {
  return def.frames / def.fps;
}

/** Animazioni che, finite, restano sull'ultimo fotogramma invece di tornare a «idle». */
export const TENUTE = Object.freeze(new Set(['down', 'sconfitta', 'carica']));

// Geometria di servizio del diorama: quadri ancorati per le figure piatte, fusione delle scatole
// e delle funi in poche mesh (meno chiamate di disegno, meno lavoro per frame), texture generate.

import * as THREE from 'three';

/**
 * Quadro per una figura in pixel: l'ancora (in pixel dell'immagine, dall'angolo in alto a
 * sinistra) coincide con l'origine della mesh; il bordo inferiore del pixel d'ancora tocca y = 0.
 * Le texture sono ImageBitmap non capovolte (flipY = false): v = 0 è il bordo alto.
 */
export function creaQuadro(largPx, altPx, ancora, pxPerMetro) {
  const x0 = -ancora[0] / pxPerMetro;
  const x1 = (largPx - ancora[0]) / pxPerMetro;
  const y1 = (ancora[1] + 1) / pxPerMetro;
  const y0 = -(altPx - ancora[1] - 1) / pxPerMetro;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y1, 0], 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0.35, 0.94, 0, 0.35, 0.94, 0, 0.35, 0.94, 0, 0.35, 0.94], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
}

/** Texture da ImageBitmap del caricatore, in pixel netti (sprite) o con mipmap (suolo ripetuto). */
export function creaTexture(bitmap, { ripeti = false, netta = true } = {}) {
  const t = new THREE.Texture(bitmap);
  t.flipY = false;
  t.premultiplyAlpha = false;
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = netta ? THREE.NearestFilter : THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = !netta;
  if (ripeti) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.needsUpdate = true;
  return t;
}

/** Macchia morbida (alfa che sfuma dal centro): ombre a terra, aloni delle lanterne. */
export function creaMacchia(lato = 64) {
  const dati = new Uint8Array(lato * lato * 4);
  const c = (lato - 1) / 2;
  for (let y = 0; y < lato; y++) for (let x = 0; x < lato; x++) {
    const r = Math.min(1, Math.hypot(x - c, y - c) / c);
    const a = (1 - r) * (1 - r) * (3 - 2 * (1 - r));
    const i = (y * lato + x) * 4;
    dati[i] = dati[i + 1] = dati[i + 2] = 255;
    dati[i + 3] = Math.round(a * 255);
  }
  const t = new THREE.DataTexture(dati, lato, lato, THREE.RGBAFormat);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

/**
 * Fonde geometrie non indicizzate in una sola. Le uv si ricalcolano dalle coordinate del mondo
 * (una ripetizione ogni `passo` metri, sul piano della faccia), così la stessa texture riveste
 * senza cuciture tutte le scatole di un materiale.
 */
function fondi(geometrie, passo = 4) {
  let n = 0;
  for (const g of geometrie) n += g.getAttribute('position').count;
  const pos = new Float32Array(n * 3);
  const nor = new Float32Array(n * 3);
  const uv = new Float32Array(n * 2);
  let o = 0;
  for (const g of geometrie) {
    pos.set(g.getAttribute('position').array, o);
    nor.set(g.getAttribute('normal').array, o);
    o += g.getAttribute('position').count * 3;
    g.dispose();
  }
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3];
    const y = pos[i * 3 + 1];
    const z = pos[i * 3 + 2];
    const ax = Math.abs(nor[i * 3]);
    const ay = Math.abs(nor[i * 3 + 1]);
    const az = Math.abs(nor[i * 3 + 2]);
    if (ay >= ax && ay >= az) { uv[i * 2] = x / passo; uv[i * 2 + 1] = z / passo; }
    else if (ax >= az) { uv[i * 2] = z / passo; uv[i * 2 + 1] = -y / passo; }
    else { uv[i * 2] = x / passo; uv[i * 2 + 1] = -y / passo; }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return out;
}

/** Guglie di quarzo { mat, x, z, base, altezza, raggio }: prisma esagonale con la punta. */
export function fondiGuglie(guglie) {
  const perMat = new Map();
  const m = new THREE.Matrix4();
  for (const q of guglie) {
    const fusto = new THREE.CylinderGeometry(q.raggio * 0.72, q.raggio, q.altezza * 0.78, 6, 1).toNonIndexed();
    fusto.applyMatrix4(m.makeTranslation(q.x, q.base + q.altezza * 0.39, q.z));
    const punta = new THREE.ConeGeometry(q.raggio * 0.72, q.altezza * 0.22, 6, 1).toNonIndexed();
    punta.applyMatrix4(m.makeTranslation(q.x, q.base + q.altezza * 0.89, q.z));
    if (!perMat.has(q.mat)) perMat.set(q.mat, []);
    perMat.get(q.mat).push(fusto, punta);
  }
  const out = new Map();
  for (const [mat, lista] of perMat) out.set(mat, fondi(lista));
  return out;
}

/** Scatole { mat, c: [x, y, z], d: [w, h, p] } → una geometria per materiale. */
export function fondiScatole(scatole) {
  const perMat = new Map();
  const m = new THREE.Matrix4();
  for (const s of scatole) {
    const g = new THREE.BoxGeometry(Math.abs(s.d[0]), Math.abs(s.d[1]), Math.abs(s.d[2])).toNonIndexed();
    g.applyMatrix4(m.makeTranslation(s.c[0], s.c[1], s.c[2]));
    if (!perMat.has(s.mat)) perMat.set(s.mat, []);
    perMat.get(s.mat).push(g);
  }
  const out = new Map();
  for (const [mat, lista] of perMat) out.set(mat, fondi(lista));
  return out;
}

/** Funi { mat, raggio, punti } → una geometria per materiale (tubi a cinque facce). */
export function fondiFuni(funi) {
  const perMat = new Map();
  for (const f of funi) {
    const punti = f.punti.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
    const curva = punti.length === 2 ? new THREE.LineCurve3(punti[0], punti[1]) : new THREE.CatmullRomCurve3(punti);
    const g = new THREE.TubeGeometry(curva, Math.max(1, (punti.length - 1) * 3), f.raggio, 5, false).toNonIndexed();
    if (!perMat.has(f.mat)) perMat.set(f.mat, []);
    perMat.get(f.mat).push(g);
  }
  const out = new Map();
  for (const [mat, lista] of perMat) out.set(mat, fondi(lista));
  return out;
}

/** Piano orizzontale con la texture ripetuta ogni `metri` (uv dalle coordinate del mondo). */
export function creaSuolo(x, z, y, metri) {
  const g = new THREE.BufferGeometry();
  const [x0, x1] = x;
  const [z0, z1] = z;
  g.setAttribute('position', new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z0], 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([x0 / metri[0], z1 / metri[1], x1 / metri[0], z1 / metri[1], x1 / metri[0], z0 / metri[1], x0 / metri[0], z0 / metri[1]], 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
}

/** Piano verticale rivolto alla telecamera (z fisso), texture ripetuta in x, alta `metri[1]`. */
export function creaParapetto(x, z, metri) {
  const g = new THREE.BufferGeometry();
  const [x0, x1] = x;
  const h = metri[1];
  g.setAttribute('position', new THREE.Float32BufferAttribute([x0, 0, z, x1, 0, z, x1, h, z, x0, h, z], 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0.3, 0.95, 0, 0.3, 0.95, 0, 0.3, 0.95, 0, 0.3, 0.95], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([x0 / metri[0], 1, x1 / metri[0], 1, x1 / metri[0], 0, x0 / metri[0], 0], 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
}

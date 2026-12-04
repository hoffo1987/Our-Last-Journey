// Caricatore degli asset dal manifesto generato dalla pipeline (tools/assets/).
// Il manifesto elenca ogni file con gruppo di caricamento, peso e provenienza; il caricatore
// usa solo id, tipo, url e gruppo. I gruppi tengono basso il download fino al titolo (P4: ≤ 8 MB):
// "avvio" serve al titolo, gli altri si caricano mentre si gioca.
//
// Tutto ciò che dipende dal browser è iniettato (fetch, decodifica audio e immagini, FontFace),
// così il modulo si prova in Node.

export function createLoader({
  fetchImpl = globalThis.fetch?.bind(globalThis),
  decodeAudio = null, // (ArrayBuffer) => Promise<AudioBuffer>
  decodeImage = defaultDecodeImage,
  loadFont = defaultLoadFont,
  baseUrl = '',
  bus = null,
} = {}) {
  const cache = new Map(); // id -> asset decodificato
  const inflight = new Map(); // id -> Promise
  let bytes = 0;

  async function fetchOk(url) {
    const res = await fetchImpl(baseUrl + url);
    if (!res.ok) throw new Error(`HTTP ${res.status} per ${url}`);
    return res;
  }

  async function loadOne(entry) {
    const res = await fetchOk(entry.url);
    switch (entry.type) {
      case 'json': {
        const text = await res.text();
        bytes += text.length;
        return JSON.parse(text);
      }
      case 'text': {
        const text = await res.text();
        bytes += text.length;
        return text;
      }
      case 'image': {
        const blob = await res.blob();
        bytes += blob.size;
        return decodeImage(blob, entry);
      }
      case 'audio': {
        const buf = await res.arrayBuffer();
        bytes += buf.byteLength;
        if (!decodeAudio) throw new Error(`Nessun decodificatore audio per ${entry.id}`);
        return decodeAudio(buf);
      }
      case 'font': {
        const buf = await res.arrayBuffer();
        bytes += buf.byteLength;
        return loadFont(buf, entry);
      }
      case 'binary': {
        const buf = await res.arrayBuffer();
        bytes += buf.byteLength;
        return buf;
      }
      default:
        throw new Error(`Tipo di asset sconosciuto "${entry.type}" per ${entry.id}`);
    }
  }

  function get(id) {
    if (!cache.has(id)) throw new Error(`Asset non caricato: ${id}`);
    return cache.get(id);
  }

  function has(id) {
    return cache.has(id);
  }

  function load(entry) {
    if (cache.has(entry.id)) return Promise.resolve(cache.get(entry.id));
    if (inflight.has(entry.id)) return inflight.get(entry.id);
    const p = loadOne(entry).then((asset) => {
      cache.set(entry.id, asset);
      inflight.delete(entry.id);
      return asset;
    }, (err) => {
      inflight.delete(entry.id);
      throw new Error(`Caricamento fallito: ${entry.id} (${entry.url}): ${err.message}`);
    });
    inflight.set(entry.id, p);
    return p;
  }

  /**
   * Carica tutti gli asset di un gruppo. `onProgress(done, total)` a ogni file.
   * Un file che fallisce fa fallire il gruppo (P1: zero 404), ma solo dopo che gli altri sono finiti,
   * così l'errore riporta tutti i file mancanti in una volta.
   */
  async function loadGroup(manifest, group, onProgress) {
    const entries = manifest.assets.filter((a) => a.group === group);
    let done = 0;
    const failures = [];
    await Promise.all(entries.map((e) => load(e).catch((err) => { failures.push(err.message); }).finally(() => {
      done++;
      onProgress?.(done, entries.length);
      bus?.emit('loader:progress', { group, done, total: entries.length });
    })));
    if (failures.length) throw new Error(`Gruppo "${group}": ${failures.length} file non caricati.\n${failures.join('\n')}`);
    bus?.emit('loader:group', { group, count: entries.length, bytes });
    return entries.map((e) => e.id);
  }

  async function loadManifest(url = 'assets/manifest.json') {
    const res = await fetchOk(url);
    const manifest = await res.json();
    if (!manifest || !Array.isArray(manifest.assets)) throw new Error('Manifesto degli asset non valido');
    const ids = new Set();
    for (const a of manifest.assets) {
      if (!a.id || !a.url || !a.type || !a.group) throw new Error(`Voce di manifesto incompleta: ${JSON.stringify(a)}`);
      if (ids.has(a.id)) throw new Error(`Id duplicato nel manifesto: ${a.id}`);
      ids.add(a.id);
    }
    return manifest;
  }

  return { loadManifest, loadGroup, load, get, has, get bytesLoaded() { return bytes; } };
}

async function defaultDecodeImage(blob) {
  if (typeof createImageBitmap === 'function') return createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  throw new Error('createImageBitmap non disponibile');
}

async function defaultLoadFont(buf, entry) {
  if (typeof FontFace !== 'function') throw new Error('FontFace non disponibile');
  const face = new FontFace(entry.family, buf, entry.descriptors ?? {});
  await face.load();
  globalThis.document?.fonts?.add(face);
  return face;
}

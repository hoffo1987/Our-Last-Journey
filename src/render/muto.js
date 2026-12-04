// Renderer muto: la stessa interfaccia di CONTRATTI §3, senza disegno. Lo usa l'installer quando
// WebGL non è disponibile (CONTRATTI §0.1: un modulo che manca non blocca il gioco), e i test in
// Node di chi chiama il renderer.

export function creaRenderMuto(motivo = 'WebGL non disponibile') {
  const fatto = () => Promise.resolve();
  const attori = new Map();
  const attore = (id) => {
    const a = {
      id, x: 0, z: 0, facing: 's', anim: 'idle', altezza: 1.5,
      place(x, z) { a.x = x; a.z = z; return a; },
      walkTo(x, z) { a.x = x; a.z = z; return fatto(); },
      face(dir) { a.facing = dir; return a; },
      play(anim) { a.anim = anim; return fatto(); },
      remove() { attori.delete(id); },
      position(out = [0, 0, 0]) { out[0] = a.x; out[1] = 0; out[2] = a.z; return out; },
      dropFrom(_da, x, z) { a.x = x; a.z = z; return fatto(); },
      flash() {}, silhouette() {}, fadeOut() {},
    };
    return a;
  };
  return {
    muto: true,
    motivo,
    loadArea: fatto,
    setCamera: fatto,
    follow() {},
    actor: (id) => attori.get(id) ?? null,
    spawnActor(id, _spriteId, { x = 0, z = 0, facing = 's' } = {}) {
      const a = attore(id);
      a.place(x, z).face(facing);
      attori.set(id, a);
      return a;
    },
    battle: { auto: true, enter: fatto, add: fatto, exit: fatto, zona: () => null },
    fx: fatto,
    setLut() {},
    area: () => null,
    stato: () => ({ muto: true, motivo }),
  };
}

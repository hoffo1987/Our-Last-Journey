// Attori del diorama: sprite in pixel su figure dritte, con ombra a macchia (CONTRATTI §3: actor).
// Ogni attore ha la propria copia leggera della texture (stessa immagine sulla GPU, ritaglio
// proprio) e il suo materiale. L'aggiornamento per frame non alloca.

import * as THREE from 'three';
import { creaQuadro, creaTexture } from './geometria.js';
import { LAMPO_SPRITE_LIEVE, rampa } from './lampi.js';
import { TENUTE, direzioneDi, fotogramma, risolviConSinonimi } from './anim.js';

const VELOCITA_PASSO = 3.4; // metri al secondo
// Quota di colore proprio degli sprite: restano leggibili anche lontano dalle lanterne, e la
// luce della scena li tinge soltanto.
const LUCE_PROPRIA = 0.42;
const GRAVITA = 26; // la caduta di NOVE: più pesante del vero, si legge meglio

/**
 * @param opzioni.figure   gruppo delle figure ritagliate
 * @param opzioni.aria     gruppo per le ombre
 * @param opzioni.macchia  texture dell'ombra
 * @param opzioni.allaRimozione  (id) => void, chiamata quando un attore viene tolto
 */
export function creaAttori({ figure, aria, macchia, allaRimozione = null }) {
  const attori = new Map(); // id → attore
  const lista = []; // stessa cosa, per il ciclo di frame
  const risorse = new Map(); // spriteId → { atlante, base, quadro }
  const geoOmbra = new THREE.PlaneGeometry(1, 1);
  geoOmbra.rotateX(-Math.PI / 2);
  const fot = { indice: 0, finita: false };

  /** Registra uno sprite: atlante (JSON) e immagine (ImageBitmap). */
  function registra(spriteId, atlante, bitmap) {
    if (risorse.has(spriteId)) return;
    const base = creaTexture(bitmap, { netta: true });
    risorse.set(spriteId, {
      atlante, base,
      quadro: creaQuadro(atlante.frameW, atlante.frameH, atlante.anchor, atlante.pxPerMetro),
      larghezza: bitmap.width, altezza: bitmap.height,
    });
  }

  function imposta(a, richiesta, daCapo = true) {
    const r = risolviConSinonimi(a.atlante, richiesta, a.dir, a.fianco);
    if (!r) return false;
    if (!daCapo && a.animNome === r.nome && a.specchio === r.specchio) return true;
    a.animNome = r.nome;
    a.animDef = a.atlante.anims[r.nome];
    a.animRichiesta = richiesta;
    a.specchio = r.specchio;
    a.animT = 0;
    a.animConclusa = false;
    a.tenuta = TENUTE.has(richiesta) || TENUTE.has(r.nome) || TENUTE.has(r.nome.slice(0, r.nome.lastIndexOf('_')));
    return true;
  }

  function chiudi(a, campo) {
    const f = a[campo];
    if (f) { a[campo] = null; f(); }
  }

  function spawn(id, spriteId, { x = 0, z = 0, facing = 's' } = {}) {
    if (attori.has(id)) throw new Error(`Attore già presente: ${id}`);
    const r = risorse.get(spriteId);
    if (!r) throw new Error(`Sprite non caricato: ${spriteId}`);
    const tex = r.base.clone();
    tex.repeat.set(r.atlante.frameW / r.larghezza, r.atlante.frameH / r.altezza);
    tex.needsUpdate = true;
    const materiale = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, forceSinglePass: true, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: LUCE_PROPRIA });
    const mesh = new THREE.Mesh(r.quadro, materiale);
    const larg = Math.min(1.6, (r.atlante.frameW / r.atlante.pxPerMetro) * 0.42);
    const ombra = new THREE.Mesh(geoOmbra, new THREE.MeshBasicMaterial({ map: macchia, color: 0x05060f, transparent: true, opacity: 0.55, depthWrite: false }));
    ombra.scale.set(larg * 1.5, 1, larg * 0.62);
    ombra.renderOrder = 1;
    const a = {
      id, spriteId, atlante: r.atlante, mesh, ombra, tex, materiale, larghezzaOmbra: larg,
      x, z, y: 0, dir: facing, fianco: facing === 'w' ? 'w' : 'e',
      animNome: '', animDef: null, animRichiesta: '', animT: 0, specchio: false, fineAnim: null, animConclusa: false, tenuta: false,
      versoX: 0, versoZ: 0, velocita: 0, fineCammino: null,
      vy: 0, vx: 0, vz: 0, inCaduta: false, fineCaduta: null,
      lampo: 0, lampoLieve: false, sagoma: 0, sagomaBersaglio: 0, dissolvenza: 0, opacita: 1, fineDissolvenza: null,
      api: null,
    };
    imposta(a, 'idle');
    figure.add(mesh);
    aria.add(ombra);
    attori.set(id, a);
    lista.push(a);
    a.api = creaApi(a);
    posa(a, 0, 1);
    return a.api;
  }

  function rimuovi(a) {
    if (attori.get(a.id) !== a) return; // già tolto (o un altro attore ha preso il suo id)
    chiudi(a, 'fineAnim'); chiudi(a, 'fineCammino'); chiudi(a, 'fineCaduta'); chiudi(a, 'fineDissolvenza');
    attori.delete(a.id);
    lista.splice(lista.indexOf(a), 1);
    figure.remove(a.mesh);
    aria.remove(a.ombra);
    a.tex.dispose();
    a.materiale.dispose();
    a.ombra.material.dispose();
    allaRimozione?.(a.id);
  }

  function creaApi(a) {
    return {
      id: a.id,
      /** Posa immediata sul tavolato. */
      place(x, z) {
        a.x = x; a.z = z; a.y = 0; a.inCaduta = false;
        chiudi(a, 'fineCammino');
        return this;
      },
      /** Cammina fino a (x, z); la promessa si risolve all'arrivo (o se un altro ordine la interrompe). */
      walkTo(x, z, { velocita = VELOCITA_PASSO } = {}) {
        chiudi(a, 'fineCammino');
        a.versoX = x; a.versoZ = z; a.velocita = velocita;
        if (Math.hypot(x - a.x, z - a.z) < 0.01) return Promise.resolve();
        return new Promise((ok) => { a.fineCammino = ok; });
      },
      /** Si volta: 'n' | 's' | 'e' | 'w'. */
      face(dir) {
        if (!'nswe'.includes(dir) || dir.length !== 1) throw new Error(`Direzione non valida: ${dir}`);
        a.dir = dir;
        if (dir === 'e' || dir === 'w') a.fianco = dir;
        imposta(a, a.animRichiesta || 'idle', false);
        return this;
      },
      /**
       * Avvia un'animazione dell'atlante («attack», «hurt», «carica»…; i nomi degli eroi e dei
       * nemici sono sinonimi). Per le animazioni cicliche la promessa si risolve subito; per le
       * altre alla fine, e l'attore torna a «idle» (tranne «down», «sconfitta», «carica», tenute).
       */
      play(anim) {
        chiudi(a, 'fineAnim');
        if (!imposta(a, anim)) return Promise.reject(new Error(`L'attore «${a.id}» (${a.spriteId}) non ha l'animazione «${anim}»`));
        if (a.animDef.loop) return Promise.resolve();
        return new Promise((ok) => { a.fineAnim = ok; });
      },
      remove() { rimuovi(a); },

      // — Estensioni usate dalla regia —
      /** Posizione corrente: scrive [x, y, z] in `out`. */
      position(out = [0, 0, 0]) { out[0] = a.x; out[1] = a.y; out[2] = a.z; return out; },
      get facing() { return a.dir; },
      get anim() { return a.animNome; },
      /** Il nome con cui l'animazione in corso è stata chiesta (prima dei sinonimi): «hurt», «idle»… */
      get richiesta() { return a.animRichiesta; },
      /** Altezza in metri della figura (per mirare effetti e primi piani). */
      get altezza() { return (a.atlante.anchor[1] + 1) / a.atlante.pxPerMetro; },
      /** Cade da (x, y, z) fino al tavolato in (ax, az): la promessa si risolve all'impatto. */
      dropFrom(da, ax, az) {
        chiudi(a, 'fineCaduta'); chiudi(a, 'fineCammino');
        a.x = da[0]; a.y = da[1]; a.z = da[2];
        const durata = Math.sqrt((2 * da[1]) / GRAVITA);
        a.vx = (ax - da[0]) / durata; a.vz = (az - da[2]) / durata; a.vy = 0;
        a.versoX = ax; a.versoZ = az;
        a.inCaduta = true;
        return new Promise((ok) => { a.fineCaduta = ok; });
      },
      /** Sbianca lo sprite per un istante (colpo ricevuto). `forza` in [0, 1]. */
      /**
       * Con `lieve` (impostazione «Meno lampi») la luce sale e cala a rampa fino a un picco basso: niente bianco.
       * Chi chiama passa prima dal bilancio comune dei lampi (creaLampiDiColpo in lampi.js): vedi colpo() in index.js.
       */
      flash(forza = 1, lieve = false) {
        if (lieve) { a.lampoLieve = true; return; }
        a.lampo = Math.max(a.lampo, forza);
      },
      /** Vero mentre la figura sta sbiancando (o salendo nella rampa lieve). */
      get lampeggia() { return a.lampo > 0 || a.lampoLieve; },
      /** Sagoma nera (eroe cancellato dall'Eclissi) o ritorno alla figura. */
      silhouette(on) { a.sagomaBersaglio = on ? 1 : 0; },
      /** Dissolve la figura in `ms` e poi la nasconde (nemico sconfitto). La promessa si risolve a figura sparita. */
      fadeOut(ms = 450) {
        if (attori.get(a.id) !== a) return Promise.resolve(); // già tolto
        chiudi(a, 'fineDissolvenza');
        a.dissolvenza = 1 / Math.max(0.001, ms / 1000);
        a.materiale.transparent = true;
        if (a.opacita === 0) return Promise.resolve();
        return new Promise((ok) => { a.fineDissolvenza = ok; });
      },
      /** Sprite dell'attore e se si vede ancora (falso mentre si dissolve o dopo). */
      get sprite() { return a.spriteId; },
      get visibile() { return a.mesh.visible && a.dissolvenza === 0; },
    };
  }

  /** Aggiorna fotogramma, posizione e orientamento di un attore. */
  function posa(a, imbardata, stiramento) {
    fotogramma(a.animDef, a.animT, fot);
    const r = risorse.get(a.spriteId);
    a.tex.offset.set((fot.indice * a.atlante.frameW) / r.larghezza, (a.animDef.row * a.atlante.frameH) / r.altezza);
    a.mesh.position.set(a.x, a.y, a.z);
    a.mesh.rotation.y = imbardata;
    a.mesh.scale.set(a.specchio ? -1 : 1, stiramento, 1);
    // L'ombra resta a terra; si stringe e schiarisce quando la figura è in aria.
    const quota = 1 / (1 + a.y * 0.35);
    a.ombra.position.set(a.x, 0.03, a.z + 0.04);
    a.ombra.scale.set(a.larghezzaOmbra * 1.5 * quota, 1, a.larghezzaOmbra * 0.62 * quota);
    a.ombra.material.opacity = 0.55 * quota * a.opacita;
    return fot.finita;
  }

  function aggiorna(dt, imbardata, stiramento) {
    for (let i = 0; i < lista.length; i++) {
      const a = lista[i];
      // Caduta.
      if (a.inCaduta) {
        a.vy -= GRAVITA * dt;
        a.x += a.vx * dt; a.z += a.vz * dt; a.y += a.vy * dt;
        if (a.y <= 0) {
          a.y = 0; a.x = a.versoX; a.z = a.versoZ; a.inCaduta = false;
          chiudi(a, 'fineCaduta');
        }
      } else if (a.fineCammino) {
        // Cammino.
        const dx = a.versoX - a.x;
        const dz = a.versoZ - a.z;
        const d = Math.hypot(dx, dz);
        const passo = a.velocita * dt;
        if (d <= passo) {
          a.x = a.versoX; a.z = a.versoZ;
          imposta(a, 'idle');
          chiudi(a, 'fineCammino');
        } else {
          a.x += (dx / d) * passo; a.z += (dz / d) * passo;
          const dir = direzioneDi(dx, dz);
          if (dir !== a.dir || a.animRichiesta !== 'walk') {
            a.dir = dir;
            if (dir === 'e' || dir === 'w') a.fianco = dir;
            imposta(a, 'walk', false);
          }
        }
      }
      a.animT += dt;
      const finita = posa(a, imbardata, stiramento);
      if (finita && !a.animConclusa) {
        if (a.animRichiesta === 'carica' && 'caricata' in a.atlante.anims) imposta(a, 'caricata');
        else if (!a.tenuta) imposta(a, 'idle');
        else a.animConclusa = true; // fermo sull'ultimo fotogramma
        chiudi(a, 'fineAnim');
      }
      // Lampo del colpo, sagoma dell'Eclissi, dissolvenza.
      if (a.lampoLieve) {
        a.lampo = rampa(a.lampo, LAMPO_SPRITE_LIEVE.picco, LAMPO_SPRITE_LIEVE.salitaAlSecondo, dt);
        if (a.lampo >= LAMPO_SPRITE_LIEVE.picco) a.lampoLieve = false;
      } else if (a.lampo > 0) {
        a.lampo = a.lampo <= LAMPO_SPRITE_LIEVE.picco ? rampa(a.lampo, 0, LAMPO_SPRITE_LIEVE.caloAlSecondo, dt) : Math.max(0, a.lampo - dt * 7);
      }
      if (a.sagoma !== a.sagomaBersaglio) a.sagoma += Math.sign(a.sagomaBersaglio - a.sagoma) * Math.min(Math.abs(a.sagomaBersaglio - a.sagoma), dt * 1.6);
      a.materiale.emissiveIntensity = (LUCE_PROPRIA + a.lampo * 2.6) * (1 - a.sagoma);
      a.materiale.color.setScalar(1 - a.sagoma * 0.97);
      if (a.dissolvenza > 0 && a.opacita > 0) {
        a.opacita = Math.max(0, a.opacita - a.dissolvenza * dt);
        a.materiale.opacity = a.opacita;
        if (a.opacita === 0) { a.mesh.visible = false; a.ombra.visible = false; chiudi(a, 'fineDissolvenza'); }
      }
    }
  }

  return {
    registra,
    haSprite: (spriteId) => risorse.has(spriteId),
    spawn,
    get: (id) => attori.get(id)?.api ?? null,
    ids: () => lista.map((a) => a.id),
    get numero() { return lista.length; },
    aggiorna,
    rimuoviTutti() { for (const a of [...lista]) rimuovi(a); },
    libera() {
      for (const a of [...lista]) rimuovi(a);
      for (const r of risorse.values()) { r.base.dispose(); r.quadro.dispose(); }
      risorse.clear();
      geoOmbra.dispose();
    },
  };
}

// Costruisce il diorama di un luogo dai suoi dati (src/data/world/): suolo, parapetti, strutture,
// funi, campane, lampioni con le loro luci, cielo. Tre gruppi, che il passo di profondità di
// campo tratta in modo diverso (src/render/post.js):
//   mondo   geometria piena, con luce;
//   figure  tutto ciò che è ritagliato dall'alfa (parapetti, campane, lampioni, attori): ogni mesh
//           porta in userData.profondita il materiale con cui scrive la profondità;
//   aria    cielo, nuvole, ombre a macchia, aloni, particelle: fuori dalla profondità.

import * as THREE from 'three';
import { creaCielo } from './cielo.js';
import { creaMacchia, creaParapetto, creaQuadro, creaSuolo, creaTexture, fondiFuni, fondiGuglie, fondiScatole } from './geometria.js';

/** Materiale di profondità per una figura ritagliata (stessa texture, stessa soglia d'alfa). */
export function materialeProfondita(map) {
  return new THREE.MeshDepthMaterial({ map, alphaTest: 0.5, depthPacking: THREE.RGBADepthPacking, blending: THREE.NoBlending, side: THREE.DoubleSide });
}

/**
 * @param area  dati del luogo
 * @param meta  metadati delle texture (assets/textures/<luogo>.json)
 * @param immagini  Map id-del-manifesto → ImageBitmap
 */
export function creaDiorama(area, meta, immagini) {
  const mondo = new THREE.Group(); mondo.name = 'mondo';
  const figure = new THREE.Group(); figure.name = 'figure';
  const aria = new THREE.Group(); aria.name = 'aria';
  // Le luci stanno in un gruppo sempre visibile: se sparissero nel passo di profondità, three.js
  // ricalcolerebbe i programmi dei materiali a ogni frame.
  const luci = new THREE.Group(); luci.name = 'luci';
  const daLiberare = [];
  const ppm = meta.pxPerMetro;
  const T = meta.texture;

  const texture = {};
  for (const [nome, t] of Object.entries(T)) {
    const bitmap = immagini.get(t.image);
    if (!bitmap) throw new Error(`Texture non caricata: ${t.image}`);
    texture[nome] = creaTexture(bitmap, { ripeti: t.wrap !== 'clamp', netta: t.wrap === 'clamp' || t.wrap === 'repeat-x' });
    if (t.wrap === 'repeat') texture[nome].anisotropy = 4;
    daLiberare.push(texture[nome]);
  }
  const macchia = creaMacchia();
  daLiberare.push(macchia);

  const statica = (mesh, gruppo) => {
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    gruppo.add(mesh);
    daLiberare.push(mesh.geometry, mesh.material);
    return mesh;
  };

  // Suolo.
  for (const s of area.suolo) {
    statica(new THREE.Mesh(creaSuolo(s.x, s.z, s.y, T[s.tex].metri), new THREE.MeshLambertMaterial({ map: texture[s.tex] })), mondo);
  }
  // Parapetti (ritagliati dall'alfa: stanno fra le figure).
  for (const p of area.parapetti) {
    const m = statica(new THREE.Mesh(creaParapetto(p.x, p.z, T[p.tex].metri),
      new THREE.MeshLambertMaterial({ map: texture[p.tex], alphaTest: 0.5, side: THREE.DoubleSide })), figure);
    m.userData.profondita = materialeProfondita(texture[p.tex]);
    daLiberare.push(m.userData.profondita);
  }
  // Strutture e funi: una mesh per materiale.
  const materiale = (nome) => {
    const d = area.materiali[nome];
    if (!d) throw new Error(`Materiale sconosciuto nel luogo «${area.id}»: ${nome}`);
    if (d.senzaLuce) return new THREE.MeshBasicMaterial({ color: d.colore });
    return new THREE.MeshLambertMaterial({ color: d.colore, map: d.tex ? texture[d.tex] : null, flatShading: !!d.sfaccettato });
  };
  for (const [nome, geo] of fondiScatole(area.scatole)) statica(new THREE.Mesh(geo, materiale(nome)), mondo);
  for (const [nome, geo] of fondiFuni(area.funi)) statica(new THREE.Mesh(geo, materiale(nome)), mondo);
  for (const [nome, geo] of fondiGuglie(area.guglie ?? [])) statica(new THREE.Mesh(geo, materiale(nome)), mondo);

  // Figure piatte: stanno dritte e ruotano attorno alla verticale verso la telecamera.
  const dritte = [];
  const figura = (nomeTex, x, y, z, mat) => {
    const m = new THREE.Mesh(quadro(nomeTex), mat);
    m.position.set(x, y, z);
    m.userData.profondita = profondita(nomeTex);
    figure.add(m);
    dritte.push(m);
    return m;
  };
  const quadri = new Map();
  const quadro = (nomeTex) => {
    if (!quadri.has(nomeTex)) {
      const t = T[nomeTex];
      const g = creaQuadro(t.px[0], t.px[1], t.ancora ?? [Math.floor(t.px[0] / 2), t.px[1] - 1], ppm);
      quadri.set(nomeTex, g);
      daLiberare.push(g);
    }
    return quadri.get(nomeTex);
  };
  const profonde = new Map();
  const profondita = (nomeTex) => {
    if (!profonde.has(nomeTex)) {
      profonde.set(nomeTex, materialeProfondita(texture[nomeTex]));
      daLiberare.push(profonde.get(nomeTex));
    }
    return profonde.get(nomeTex);
  };

  // Campane: appese all'anello, dondolano attorno ad esso.
  const matCampana = new THREE.MeshLambertMaterial({ map: texture.campana, alphaTest: 0.5, side: THREE.DoubleSide });
  daLiberare.push(matCampana);
  const campane = (area.campane ?? []).map((c) => ({ dati: c, mesh: figura('campana', c.x, c.y, c.z, matCampana) }));

  // Lampioni: la figura, i vetri accesi (maschera additiva, più forte di 1: la raccoglie il bloom),
  // un alone morbido e una luce puntiforme calda.
  const luce = area.luceLanterna;
  const matLampione = new THREE.MeshBasicMaterial({ map: texture.lanterna, alphaTest: 0.5, side: THREE.DoubleSide, color: 0xb9b9c4 });
  const matVetri = new THREE.MeshBasicMaterial({ map: texture.lanterna_luce, transparent: true, alphaTest: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, color: new THREE.Color(luce.colore).multiplyScalar(2.6), fog: false });
  const matAlone = new THREE.MeshBasicMaterial({ map: macchia, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: new THREE.Color(luce.colore).multiplyScalar(0.5), fog: false });
  const geoAlone = new THREE.PlaneGeometry(2.0, 2.0);
  daLiberare.push(matLampione, matVetri, matAlone, geoAlone);
  const lanterne = (area.lanterne ?? []).map((l) => {
    const palo = figura('lanterna', l.x, 0, l.z, matLampione);
    const vetri = new THREE.Mesh(quadro('lanterna'), matVetri);
    vetri.position.set(0, 0, 0.02);
    vetri.renderOrder = 2;
    palo.add(vetri);
    const alone = new THREE.Mesh(geoAlone, matAlone);
    alone.position.set(l.x, l.yLuce, l.z + 0.05);
    alone.renderOrder = 3;
    aria.add(alone);
    dritte.push(alone);
    const punto = new THREE.PointLight(luce.colore, luce.intensita, luce.distanza, luce.decadimento);
    punto.position.set(l.x, l.yLuce, l.z + 0.5);
    luci.add(punto);
    return { dati: l, palo, vetri, alone, punto };
  });

  // Luci d'ambiente: il cielo dall'alto, il riverbero caldo dal basso, il sole radente.
  const emisfero = new THREE.HemisphereLight(area.luci.cielo.alto, area.luci.cielo.basso, area.luci.cielo.intensita);
  luci.add(emisfero);
  const sole = new THREE.DirectionalLight(area.luci.sole.colore, area.luci.sole.intensita);
  sole.position.set(area.cielo.direzioneSole[0], area.cielo.direzioneSole[1] + 0.35, area.cielo.direzioneSole[2]).multiplyScalar(50);
  luci.add(sole);

  const cielo = creaCielo(area.cielo);
  aria.add(cielo.gruppo);

  const nebbia = new THREE.Fog(area.cielo.nebbia.colore, area.cielo.nebbia.vicino, area.cielo.nebbia.lontano);
  let forzaLanterne = 1;

  return {
    area, mondo, figure, aria, luci, nebbia, texture, macchia, lanterne, campane,
    /** Animazioni del luogo: nuvole, dondolio delle campane, respiro delle lanterne, figure verso la telecamera. */
    aggiorna(t, imbardata, stiramento) {
      cielo.aggiorna(t);
      for (let i = 0; i < dritte.length; i++) {
        dritte[i].rotation.y = imbardata;
        dritte[i].scale.y = stiramento;
      }
      for (let i = 0; i < campane.length; i++) {
        const c = campane[i];
        c.mesh.rotation.z = Math.sin(t * 0.9 + c.dati.fase) * 0.07 + Math.sin(t * 0.37 + c.dati.fase * 2.1) * 0.03;
      }
      for (let i = 0; i < lanterne.length; i++) {
        const tremolio = 1 + 0.05 * Math.sin(t * 7.3 + i * 1.7) + 0.03 * Math.sin(t * 13.1 + i * 0.6);
        lanterne[i].punto.intensity = luce.intensita * forzaLanterne * tremolio;
      }
    },
    /** 0 = spente, 1 = normali: il titolo dopo un finale cambia la luce del ponte. */
    accendiLanterne(k) {
      forzaLanterne = k;
      for (const l of lanterne) {
        l.vetri.visible = k > 0;
        l.alone.visible = k > 0;
      }
      matAlone.color.set(luce.colore).multiplyScalar(0.5 * Math.min(1.5, k));
    },
    libera() {
      cielo.libera();
      for (const r of daLiberare) r.dispose();
    },
  };
}

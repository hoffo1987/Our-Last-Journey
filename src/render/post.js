// Catena di post-produzione del diorama (CONTRATTI §3):
//   scena → profondità di campo (BokehPass) → bloom (UnrealBloomPass) → regia (Eclissi, lampi,
//   buio della Cadenza) → uscita sRGB (OutputPass) → LUT dell'atto (LUTPass).
// La regia è un passo nostro e si spegne quando non ha niente da fare.

import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { LUTPass } from 'three/addons/postprocessing/LUTPass.js';

/**
 * BokehPass per il diorama. Due differenze dall'originale:
 *  1. la profondità si scrive in due tempi: la geometria piena con il materiale unico del passo,
 *     poi le figure ritagliate, ciascuna col proprio materiale di profondità (stessa texture e
 *     stessa soglia d'alfa). Senza questo, attorno a ogni sprite resterebbe un rettangolo a fuoco;
 *  2. attorno al piano a fuoco c'è una fascia nitida (`fascia`, in metri): tutta la zona dove
 *     stanno gli attori resta leggibile, e sfocano solo il fondo e il primo piano (tilt-shift).
 */
class BokehDiorama extends BokehPass {
  constructor(scena, camera, gruppi, parametri) {
    super(scena, camera, parametri);
    this.gruppi = gruppi;
    /** Mesh ritagliate: ognuna ha userData.profondita. La lista è tenuta dal renderer. */
    this.ritagliate = [];
    this._colori = [];
    const originale = 'float factor = ( focus + viewZ );';
    const sorgente = this.materialBokeh.fragmentShader;
    if (!sorgente.includes(originale)) throw new Error('BokehShader di three.js è cambiato: la fascia nitida non si può innestare');
    this.materialBokeh.fragmentShader = sorgente
      .replace('uniform float focus;', 'uniform float focus;\n\t\tuniform float fascia;')
      .replace(originale, 'float scarto = focus + viewZ;\n\t\t\tfloat factor = sign( scarto ) * max( abs( scarto ) - fascia, 0.0 );');
    this.uniforms.fascia = { value: parametri.fascia ?? 2 };
    this.materialBokeh.needsUpdate = true;
  }

  render(renderer, writeBuffer, readBuffer) {
    const { mondo, figure, aria } = this.gruppi;
    renderer.getClearColor(this._oldClearColor);
    const alfa = renderer.getClearAlpha();
    const autoClear = renderer.autoClear;
    renderer.autoClear = false;
    renderer.setClearColor(0xffffff);
    renderer.setClearAlpha(1.0);
    renderer.setRenderTarget(this._renderTargetDepth);
    renderer.clear();

    // Primo tempo: la geometria piena.
    figure.visible = false;
    aria.visible = false;
    this.scene.overrideMaterial = this._materialDepth;
    renderer.render(this.scene, this.camera);
    this.scene.overrideMaterial = null;

    // Secondo tempo: le figure ritagliate, con la loro alfa.
    const lista = this.ritagliate;
    const colori = this._colori;
    for (let i = 0; i < lista.length; i++) {
      colori[i] = lista[i].material;
      lista[i].material = lista[i].userData.profondita;
    }
    mondo.visible = false;
    figure.visible = true;
    renderer.render(this.scene, this.camera);
    for (let i = 0; i < lista.length; i++) lista[i].material = colori[i];
    mondo.visible = true;
    aria.visible = true;

    this.uniforms.tColor.value = readBuffer.texture;
    this.uniforms.nearClip.value = this.camera.near;
    this.uniforms.farClip.value = this.camera.far;
    if (this.renderToScreen) {
      renderer.setRenderTarget(null);
      this._fsQuad.render(renderer);
    } else {
      renderer.setRenderTarget(writeBuffer);
      renderer.clear();
      this._fsQuad.render(renderer);
    }
    renderer.setClearColor(this._oldClearColor);
    renderer.setClearAlpha(alfa);
    renderer.autoClear = autoClear;
  }
}

/** Regia a tutto schermo: Eclissi (desaturazione, vignetta, sagome), buio, lampo. */
const SHADER_REGIA = {
  name: 'RegiaSolaris',
  uniforms: {
    tDiffuse: { value: null },
    uDesat: { value: 0 },
    uVignetta: { value: 0 },
    uSagome: { value: 0 },
    uBuio: { value: 0 },
    uLampo: { value: 0 },
    uColoreLampo: { value: new THREE.Color(1, 1, 1) },
    uAspetto: { value: 16 / 9 },
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform float uDesat;
    uniform float uVignetta;
    uniform float uSagome;
    uniform float uBuio;
    uniform float uLampo;
    uniform vec3 uColoreLampo;
    uniform float uAspetto;
    varying vec2 vUv;
    void main() {
      vec4 px = texture2D(tDiffuse, vUv);
      vec3 c = px.rgb;
      float y = dot(c, vec3(0.2126, 0.7152, 0.0722));
      // Eclissi, primo e secondo stadio: il colore se ne va.
      c = mix(c, vec3(y), uDesat);
      // Terzo stadio: restano le sagome. Tre toni piatti, senza dettaglio dentro le forme.
      float t1 = smoothstep(0.035, 0.055, y);
      float t2 = smoothstep(0.30, 0.34, y);
      vec3 sagoma = mix(vec3(0.004, 0.005, 0.012), vec3(0.085, 0.09, 0.12), t1);
      sagoma = mix(sagoma, vec3(0.46, 0.47, 0.52), t2);
      c = mix(c, sagoma, uSagome);
      // Vignetta: il mondo si chiude dai bordi.
      vec2 d = (vUv - 0.5) * vec2(uAspetto, 1.0) / (0.5 * uAspetto);
      float bordo = smoothstep(0.35, 1.25, length(d));
      c *= 1.0 - uVignetta * bordo;
      // Buio di scena (Cadenza): tutto arretra, le luci forti restano.
      c *= 1.0 - uBuio * 0.72 * (1.0 - smoothstep(0.6, 1.4, y));
      // Lampo.
      c = mix(c, uColoreLampo, uLampo * 0.55) + uColoreLampo * uLampo * 0.3;
      gl_FragColor = vec4(c, px.a);
    }
  `,
};

/**
 * Crea la catena. `gruppi` = { mondo, figure, aria } della scena.
 * Restituisce { composer, bokeh, bloom, regia (uniformi), lut, dimensiona(w, h, rapporto) }.
 */
export function creaPost(renderer, scena, camera, gruppi) {
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scena, camera));
  const bokeh = new BokehDiorama(scena, camera, gruppi, { focus: 20, aperture: 0.0016, maxblur: 0.011, fascia: 2.6 });
  composer.addPass(bokeh);
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.55, 0.92);
  composer.addPass(bloom);
  const regia = new ShaderPass(SHADER_REGIA);
  regia.enabled = false;
  composer.addPass(regia);
  composer.addPass(new OutputPass());
  const lut = new LUTPass({ intensity: 1 });
  lut.enabled = false; // finché non c'è una tabella
  composer.addPass(lut);
  return {
    composer, bokeh, bloom, lut,
    regia: regia.uniforms,
    passoRegia: regia,
    dimensiona(larghezza, altezza, rapporto) {
      composer.setPixelRatio(rapporto);
      composer.setSize(larghezza, altezza);
      regia.uniforms.uAspetto.value = larghezza / altezza;
    },
  };
}

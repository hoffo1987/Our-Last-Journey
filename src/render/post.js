// Catena di post-produzione del diorama (CONTRATTI §3):
//   scena (con la sua texture di profondità) → profondità di campo (BokehPass) → bloom (UnrealBloomPass) → regia (Eclissi, lampi,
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
 *  1. la profondità non si ridisegna: è la texture di profondità del bersaglio su cui RenderPass ha
 *     appena disegnato la scena. Le figure ritagliate ci scrivono già con la loro alfa (alphaTest),
 *     quindi attorno a uno sprite non resta un rettangolo a fuoco; particelle e ombre non ci
 *     scrivono e prendono la sfocatura di ciò che hanno dietro. Così la scena si attraversa una
 *     volta per frame invece di tre;
 *  2. attorno al piano a fuoco c'è una fascia nitida (`fascia`, in metri): tutta la zona dove
 *     stanno gli attori resta leggibile, e sfocano solo il fondo e il primo piano (tilt-shift).
 */
class BokehDiorama extends BokehPass {
  constructor(scena, camera, parametri) {
    super(scena, camera, parametri);
    // Il bersaglio e il materiale di profondità dell'originale non servono.
    this._renderTargetDepth.dispose();
    this._materialDepth.dispose();
    const originale = 'float factor = ( focus + viewZ );';
    const sorgente = this.materialBokeh.fragmentShader;
    if (!sorgente.includes(originale) || !sorgente.includes('DEPTH_PACKING == 1')) throw new Error('BokehShader di three.js è cambiato: la fascia nitida non si può innestare');
    this.materialBokeh.fragmentShader = sorgente
      .replace('uniform float focus;', 'uniform float focus;\n\t\tuniform float fascia;')
      .replace(originale, 'float scarto = focus + viewZ;\n\t\t\tfloat factor = sign( scarto ) * max( abs( scarto ) - fascia, 0.0 );');
    this.materialBokeh.defines.DEPTH_PACKING = 0; // la texture di profondità non è impacchettata in RGBA
    this.uniforms.fascia = { value: parametri.fascia ?? 2 };
    this.materialBokeh.needsUpdate = true;
  }

  render(renderer, writeBuffer, readBuffer) {
    this.uniforms.tColor.value = readBuffer.texture;
    this.uniforms.tDepth.value = readBuffer.depthTexture;
    this.uniforms.nearClip.value = this.camera.near;
    this.uniforms.farClip.value = this.camera.far;
    if (this.renderToScreen) {
      renderer.setRenderTarget(null);
      this._fsQuad.render(renderer);
    } else {
      const autoClear = renderer.autoClear;
      renderer.autoClear = false;
      renderer.setRenderTarget(writeBuffer);
      renderer.clear();
      this._fsQuad.render(renderer);
      renderer.autoClear = autoClear;
    }
  }

  setSize(larghezza, altezza) {
    this.materialBokeh.uniforms.aspect.value = larghezza / altezza;
  }

  dispose() {
    this.materialBokeh.dispose();
    this._fsQuad.dispose();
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
 * Crea la catena. Restituisce { composer, bokeh, bloom, regia (uniformi), lut, dimensiona(w, h, rapporto) }.
 */
export function creaPost(renderer, scena, camera) {
  // I due bersagli del compositore portano una texture di profondità: la legge la profondità di campo.
  const bersaglio = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(1, 1) });
  const composer = new EffectComposer(renderer, bersaglio);
  composer.addPass(new RenderPass(scena, camera));
  const bokeh = new BokehDiorama(scena, camera, { focus: 20, aperture: 0.0016, maxblur: 0.011, fascia: 2.6 });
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

// Cielo al vespro e mare di nuvole: shader nostri, nessuna texture.
//  - la volta: gradiente dallo zenit indaco all'orizzonte rosa, il bagliore del sole basso, le
//    prime stelle, banchi di nubi alte che scorrono piano;
//  - il mare di nuvole: un piano sotto il ponte con rumore frattale in lento movimento, che
//    sfuma nel colore dell'orizzonte;
//  - le velature: un secondo piano più alto e più rado, che scorre più in fretta. La parallasse
//    fra i due piani e il ponte nasce dalla prospettiva, quando la telecamera si muove.
// I colori arrivano dai dati del luogo (src/data/world/). Un solo uniforme cambia per frame: il tempo.

import * as THREE from 'three';

const RUMORE = /* glsl */`
  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float rumore(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
               mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float frattale(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * rumore(p);
      p = p * 2.03 + vec2(17.1, 9.2);
      a *= 0.5;
    }
    return v;
  }
`;

const VERTICE_VOLTA = /* glsl */`
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    // La volta segue la telecamera: solo la rotazione della vista, niente traslazione.
    vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
    gl_Position = p.xyww; // sempre sul piano lontano
  }
`;

const FRAMMENTO_VOLTA = /* glsl */`
  uniform vec3 uZenit;
  uniform vec3 uAlto;
  uniform vec3 uMedio;
  uniform vec3 uOrizzonte;
  uniform vec3 uBagliore;
  uniform vec3 uSole;
  uniform float uTempo;
  varying vec3 vDir;
  ${RUMORE}
  void main() {
    vec3 d = normalize(vDir);
    float h = d.y;
    float versoSole = max(dot(normalize(vec3(d.x, 0.0, d.z)), normalize(vec3(uSole.x, 0.0, uSole.z))), 0.0);

    // Gradiente verticale: l'orizzonte è più caldo e più alto dalla parte del sole.
    vec3 c = mix(uOrizzonte, uMedio, smoothstep(-0.01, 0.035 + 0.05 * versoSole, h));
    c = mix(c, uAlto, smoothstep(0.05, 0.19, h));
    c = mix(c, uZenit, smoothstep(0.16, 0.55, h));
    c = mix(c, uOrizzonte * 0.55, smoothstep(0.0, -0.25, h)); // sotto l'orizzonte, dietro le nuvole

    // Il bagliore del sole che è appena sceso: una fascia calda bassa, senza disco.
    float fascia = exp(-pow(max(h, 0.0) / 0.05, 1.4)) * pow(versoSole, 5.0);
    c += uBagliore * fascia * 0.6;
    float alone = pow(max(dot(d, normalize(uSole)), 0.0), 220.0);
    c += mix(uOrizzonte, uBagliore, 0.6) * alone * 0.55;

    // Banchi di nubi alte, stirati lungo l'orizzonte, col ventre acceso dal basso.
    vec2 q = vec2(atan(d.x, -d.z) * 3.2, h * 34.0);
    float banchi = frattale(q + vec2(uTempo * 0.004, 0.0));
    float maschera = smoothstep(0.015, 0.06, h) * (1.0 - smoothstep(0.16, 0.34, h));
    float nube = smoothstep(0.52, 0.74, banchi) * maschera;
    vec3 coloreNube = mix(uMedio * 0.75, uOrizzonte * 1.05 + uBagliore * 0.25 * versoSole, smoothstep(0.55, 0.9, banchi));
    c = mix(c, coloreNube, nube * 0.7);

    // Le prime stelle, solo in alto: punti su una griglia, con un tremolio lento.
    vec2 g = vec2(atan(d.x, -d.z), asin(clamp(h, -1.0, 1.0))) * 90.0;
    vec2 cella = floor(g);
    float seme = hash21(cella);
    vec2 centro = cella + 0.5 + (vec2(hash21(cella + 3.1), hash21(cella + 7.7)) - 0.5) * 0.6;
    float punto = smoothstep(0.075, 0.02, length(g - centro));
    float tremolio = 0.7 + 0.3 * sin(uTempo * (0.6 + seme * 1.2) + seme * 40.0);
    c += vec3(0.85, 0.9, 1.0) * punto * step(0.955, seme) * tremolio * smoothstep(0.1, 0.3, h) * 0.9;

    gl_FragColor = vec4(c, 1.0);
  }
`;

const VERTICE_PIANO = /* glsl */`
  varying vec3 vMondo;
  void main() {
    vec4 m = modelMatrix * vec4(position, 1.0);
    vMondo = m.xyz;
    gl_Position = projectionMatrix * viewMatrix * m;
  }
`;

const FRAMMENTO_MARE = /* glsl */`
  uniform vec3 uFondo;
  uniform vec3 uCresta;
  uniform vec3 uOrizzonte;
  uniform vec3 uBagliore;
  uniform vec3 uSole;
  uniform float uTempo;
  varying vec3 vMondo;
  ${RUMORE}
  void main() {
    vec2 p = vMondo.xz * 0.022;
    vec2 vento = vec2(uTempo * 0.006, uTempo * 0.0025);
    float grande = frattale(p + vento);
    float fine = frattale(p * 3.1 - vento * 2.3 + grande * 0.8);
    float n = grande * 0.72 + fine * 0.28;
    // Luce radente del sole: le creste rivolte al sole si accendono.
    vec2 s = normalize(uSole.xz);
    float pendenza = frattale(p + vento + s * 0.06) - grande;
    float accesa = smoothstep(0.0, 0.05, -pendenza) * smoothstep(0.42, 0.7, n);
    vec3 c = mix(uFondo, uCresta, smoothstep(0.30, 0.74, n));
    c += uBagliore * accesa * 0.28;
    c += uOrizzonte * smoothstep(0.62, 0.9, n) * 0.22;
    // Con la distanza il mare sfuma nell'orizzonte: nessuna riga fra nuvole e cielo.
    float lontano = smoothstep(90.0, 430.0, length(vMondo.xz - cameraPosition.xz));
    float versoSole = max(dot(normalize(vMondo.xz - cameraPosition.xz), s), 0.0);
    vec3 fuga = mix(uOrizzonte * 0.82, uOrizzonte + uBagliore * 0.35, pow(versoSole, 4.0));
    c = mix(c, fuga, lontano);
    gl_FragColor = vec4(c, 1.0);
  }
`;

const FRAMMENTO_VELATURE = /* glsl */`
  uniform vec3 uCresta;
  uniform vec3 uOrizzonte;
  uniform float uTempo;
  varying vec3 vMondo;
  ${RUMORE}
  void main() {
    vec2 p = vMondo.xz * 0.035;
    float n = frattale(p + vec2(uTempo * 0.014, uTempo * 0.005));
    float a = smoothstep(0.56, 0.82, n);
    float d = length(vMondo.xz - cameraPosition.xz);
    // Rade vicino al ponte (non devono coprire i piloni) e sciolte in lontananza.
    a *= smoothstep(14.0, 40.0, d) * (1.0 - smoothstep(150.0, 320.0, d));
    vec3 c = mix(uCresta, uOrizzonte, 0.35 + 0.4 * n);
    gl_FragColor = vec4(c, a * 0.55);
  }
`;

const colore = (hex) => new THREE.Color(hex);

/**
 * Costruisce volta, mare e velature dai dati `cielo` del luogo.
 * Restituisce { gruppo, aggiorna(tempoSecondi), libera() }.
 */
export function creaCielo(dati) {
  const tempo = { value: 0 };
  const sole = new THREE.Vector3(...dati.direzioneSole).normalize();
  const gruppo = new THREE.Group();
  gruppo.name = 'cielo';

  const volta = new THREE.Mesh(
    new THREE.SphereGeometry(1, 32, 16),
    new THREE.ShaderMaterial({
      uniforms: {
        uZenit: { value: colore(dati.zenit) }, uAlto: { value: colore(dati.alto) }, uMedio: { value: colore(dati.medio) },
        uOrizzonte: { value: colore(dati.orizzonte) }, uBagliore: { value: colore(dati.bagliore) },
        uSole: { value: sole }, uTempo: tempo,
      },
      vertexShader: VERTICE_VOLTA, fragmentShader: FRAMMENTO_VOLTA,
      side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    }),
  );
  volta.frustumCulled = false;
  volta.renderOrder = -10;
  gruppo.add(volta);

  const piano = new THREE.PlaneGeometry(1400, 1400);
  piano.rotateX(-Math.PI / 2);
  const mare = new THREE.Mesh(piano, new THREE.ShaderMaterial({
    uniforms: {
      uFondo: { value: colore(dati.alto) }, uCresta: { value: colore(dati.medio).lerp(colore(dati.orizzonte), 0.35) },
      uOrizzonte: { value: colore(dati.orizzonte) }, uBagliore: { value: colore(dati.bagliore) },
      uSole: { value: sole }, uTempo: tempo,
    },
    vertexShader: VERTICE_PIANO, fragmentShader: FRAMMENTO_MARE, fog: false,
  }));
  mare.position.y = dati.nuvoleY;
  mare.renderOrder = -9;
  gruppo.add(mare);

  const velature = new THREE.Mesh(piano, new THREE.ShaderMaterial({
    uniforms: {
      uCresta: { value: colore(dati.medio).lerp(colore(dati.orizzonte), 0.5) }, uOrizzonte: { value: colore(dati.orizzonte) }, uTempo: tempo,
    },
    vertexShader: VERTICE_PIANO, fragmentShader: FRAMMENTO_VELATURE, transparent: true, depthWrite: false, fog: false,
  }));
  velature.position.y = dati.velatureY;
  velature.renderOrder = -8;
  gruppo.add(velature);

  return {
    gruppo,
    aggiorna(t) { tempo.value = t; },
    libera() {
      piano.dispose();
      volta.geometry.dispose();
      for (const m of [volta, mare, velature]) m.material.dispose();
    },
  };
}

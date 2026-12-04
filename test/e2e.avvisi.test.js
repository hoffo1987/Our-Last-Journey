// I tre bot e2e che aprono il gioco (smoke, render, audio) ignorano lo stesso avviso del driver GL di
// Chromium headless («GPU stall due to ReadPixels») e nient'altro: senza il filtro, e2e/audio.mjs falliva
// su P1 per un messaggio che non viene dal gioco.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const leggi = (f) => readFileSync(new URL(`../e2e/${f}`, import.meta.url), 'utf8');
const filtro = (src) => /const AVVISO_DRIVER = (\/.*\/);/.exec(src)?.[1] ?? null;

test('e2e: smoke, render e audio filtrano lo stesso avviso del driver GL, e solo quello', () => {
  const [smoke, render, audio] = ['smoke.mjs', 'render.mjs', 'audio.mjs'].map(leggi);
  assert.ok(filtro(smoke), 'smoke.mjs ha il filtro');
  assert.equal(filtro(render), filtro(smoke));
  assert.equal(filtro(audio), filtro(smoke), 'audio.mjs usa lo stesso filtro');
  const re = new RegExp(filtro(audio).slice(1, -1));
  assert.ok(re.test('[.WebGL-0x2a8c00f0b900]GL Driver Message (OpenGL, Performance, GL_CLOSE_PATH_NV, High): GPU stall due to ReadPixels'));
  assert.ok(re.test('[.WebGL-0x2a8c00f0b900]GL Driver Message (OpenGL, Performance, GL_CLOSE_PATH_NV, High): GPU stall due to ReadPixels (this message will no longer repeat)'));
  assert.ok(!re.test('[.WebGL-0x2a8c00f0b900]GL Driver Message (OpenGL, Error, x, High): GL_INVALID_OPERATION'));
  assert.ok(!re.test('The AudioContext was not allowed to start'));
  // Il filtro vale solo per gli avvisi (warning), mai per gli errori; gli ignorati si contano.
  assert.match(audio, /m\.type\(\) === 'warning' && AVVISO_DRIVER\.test\(m\.text\(\)\)\) \{ avvisiDriver\+\+; return; \}/);
});

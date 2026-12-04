// Genera le LUT .cube degli atti in assets/textures/lut/ dalle ricette di lut.js.
// Uso: node src/render/lut_build.mjs   (deterministico: due esecuzioni danno gli stessi byte)

import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { RICETTE, testoCube } from './lut.js';

const dir = fileURLToPath(new URL('../../assets/textures/lut/', import.meta.url));
mkdirSync(dir, { recursive: true });
for (const nome of Object.keys(RICETTE)) {
  const testo = testoCube(nome);
  writeFileSync(`${dir}${nome}.cube`, testo);
  console.log(`${nome}.cube  ${testo.length} byte`);
}

// Registro delle scene e dei moduli che si agganciano al contesto all'avvio.
// Fase 1 del Gate 2: il titolo. La fase 2 aggiunge qui la scena «gioco» (esplorazione e storia
// dell'Atto I), la «battaglia» collegata al motore, e gli installer di renderer e audio.

import { createTitleScene } from './title.js';
import { install as installAudio } from '../audio/index.js';
import { install as installRender } from '../render/index.js';
import { install as installStory } from '../story/index.js';

export const SCENES = {
  titolo: createTitleScene,
};

/** Funzioni (ctx) => void | Promise, eseguite in ordine prima della prima scena. */
export const INSTALLERS = [installAudio, installRender, installStory];

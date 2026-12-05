// Registro delle scene e dei moduli che si agganciano al contesto all'avvio.
// Il titolo; «gioco» (esplorazione del Ponte e storia dell'Atto I); «battaglia» (lo scontro, dal
// motore di src/combat). Gli installer collegano audio, renderer e storia prima della prima scena.

import { createTitleScene } from './title.js';
import { createGameScene } from './gioco.js';
import { createBattleScene } from './battaglia.js';
import { install as installAudio } from '../audio/index.js';
import { install as installRender } from '../render/index.js';
import { install as installStory } from '../story/index.js';

export const SCENES = {
  titolo: createTitleScene,
  gioco: createGameScene,
  battaglia: createBattleScene,
};

/** Funzioni (ctx) => void | Promise, eseguite in ordine prima della prima scena. */
export const INSTALLERS = [installAudio, installRender, installStory];

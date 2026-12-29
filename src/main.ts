import { createInitialState } from './game/state';
import { step } from './game/step';
import { createKeyboard } from './input/keyboard';
import { createMouse } from './input/mouse';
import { startLoop } from './loop';
import { createRenderer } from './render/render';
import { browserStorage, loadProgress, saveProgress } from './storage/progressStore';

const canvas = document.getElementById('game');
if (!(canvas instanceof HTMLCanvasElement)) throw new Error('Canvas #game not found');

const storage = browserStorage();
const state = createInitialState(Date.now(), loadProgress(storage));
let savedRevision = state.progressRevision;
const keyboard = createKeyboard(window);
const mouse = createMouse(canvas);
const renderer = createRenderer(canvas);

startLoop(
  () => {
    step(state, { ...keyboard.consume(), aim: mouse.aim(), pointerDown: mouse.isDown() });
    // The simulation never touches storage; it bumps a revision and we save here.
    if (state.progressRevision !== savedRevision) {
      saveProgress(storage, state.progress);
      savedRevision = state.progressRevision;
    }
  },
  () => renderer.draw(state),
);

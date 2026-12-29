import { createInitialState } from './game/state';
import { step } from './game/step';
import { createKeyboard } from './input/keyboard';
import { createMouse } from './input/mouse';
import { startLoop } from './loop';
import { createRenderer, type Renderer } from './render/render';
import { browserStorage, loadProgress, saveProgress } from './storage/progressStore';

const canvas = document.getElementById('game');
const uiCanvas = document.getElementById('ui');
if (!(canvas instanceof HTMLCanvasElement) || !(uiCanvas instanceof HTMLCanvasElement)) {
  throw new Error('Canvases #game and #ui not found');
}

const gameCanvas: HTMLCanvasElement = canvas;
const storage = browserStorage();
const state = createInitialState(Date.now(), loadProgress(storage));
let savedRevision = state.progressRevision;

function startGame(renderer: Renderer): void {
  const keyboard = createKeyboard(window);
  const mouse = createMouse(gameCanvas);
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
}

/** Replaces the canvas with a short explanation instead of leaving a blank or broken screen. */
function showGraphicsError(error: unknown): void {
  console.error('Graphics could not start:', error);
  const message = document.createElement('p');
  message.className = 'graphics-error';
  message.textContent =
    'The graphics could not start. Try reloading the page, or a current Chrome, Firefox or Edge (WebGL or WebGPU is needed).';
  (gameCanvas.parentElement ?? gameCanvas).replaceWith(message);
}

// Textures load first; the game starts only once it can be drawn.
createRenderer(gameCanvas, uiCanvas).then(startGame, showGraphicsError);

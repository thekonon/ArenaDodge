import { createInitialState } from './game/state';
import { step } from './game/step';
import { createKeyboard } from './input/keyboard';
import { createMouse } from './input/mouse';
import { startLoop } from './loop';
import { createRenderer } from './render/render';

const canvas = document.getElementById('game');
if (!(canvas instanceof HTMLCanvasElement)) throw new Error('Canvas #game not found');

const state = createInitialState(Date.now());
const keyboard = createKeyboard(window);
const mouse = createMouse(canvas);
const renderer = createRenderer(canvas);

startLoop(
  () => step(state, { ...keyboard.consume(), aim: mouse.aim() }),
  () => renderer.draw(state),
);

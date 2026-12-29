import { createInitialState } from './game/state';
import { step } from './game/step';
import type { GameState } from './game/types';
import { NO_INPUT } from './game/types';
import { createKeyboard } from './input/keyboard';
import { createMouse } from './input/mouse';
import { canLeave, createLeaveButton } from './lobby/leaveButton';
import { createLobby } from './lobby/lobby';
import { startLoop } from './loop';
import { createNetClient, serverUrl } from './net/client';
import { createRenderer, type Renderer } from './render/render';
import { browserStorage, loadProgress, saveProgress } from './storage/progressStore';

const canvas = document.getElementById('game');
const uiCanvas = document.getElementById('ui');
const stageEl = document.getElementById('stage');
if (!(canvas instanceof HTMLCanvasElement) || !(uiCanvas instanceof HTMLCanvasElement) || !stageEl) {
  throw new Error('Canvases #game and #ui not found');
}

const gameCanvas: HTMLCanvasElement = canvas;
const stage: HTMLElement = stageEl;
const storage = browserStorage();
/** Solo play: the game runs here in the browser with the browser's own saved progress. */
const solo = createInitialState(Date.now(), loadProgress(storage));
let savedRevision = solo.progressRevision;

/** Group play: the server runs the game; we send inputs and draw its latest snapshot. */
type Mode =
  | { kind: 'solo' }
  | { kind: 'joining' }
  | { kind: 'group'; you: number; view: GameState | null }
  /** Leave was sent; waiting for the server's reply (a lost connection also ends this). */
  | { kind: 'leaving'; you: number; view: GameState | null };
let mode: Mode = { kind: 'solo' };

function startGame(renderer: Renderer): void {
  const keyboard = createKeyboard(window);
  const mouse = createMouse(gameCanvas);

  const lobby = createLobby(stage, gameCanvas, storage, {
    solo: () => {
      if (mode.kind === 'solo' && solo.phase === 'start') step(solo, { ...NO_INPUT, action: true });
    },
    create: (player, group) => {
      mode = { kind: 'joining' };
      net.create(player, group);
    },
    join: (player, groupId) => {
      mode = { kind: 'joining' };
      net.join(player, groupId);
    },
  });

  const leaveButton = createLeaveButton(stage, gameCanvas, () => {
    if (mode.kind !== 'group') return;
    // One leave per click: the button is hidden and the mode changes until the server replies.
    mode = { kind: 'leaving', you: mode.you, view: mode.view };
    net.leave();
  });

  const backToLobby = (message: string) => {
    mode = { kind: 'solo' };
    lobby.setMessage(message);
  };

  const net = createNetClient(serverUrl(location), {
    status(connected) {
      if (connected) return;
      lobby.setGroups(null);
      if (mode.kind !== 'solo') backToLobby('Lost the connection to the game server.');
    },
    lobby: (groups) => lobby.setGroups(groups),
    joined(_groupName, you) {
      mode = { kind: 'group', you, view: null };
      lobby.setMessage(null);
    },
    left: () => backToLobby(''),
    error(message) {
      if (mode.kind === 'joining') mode = { kind: 'solo' };
      lobby.setMessage(message);
    },
    snapshot(you, state) {
      if (mode.kind === 'group') mode = { kind: 'group', you, view: { ...state, rng: 0 } };
    },
  });

  // A hidden or unfocused tab sends one all-keys-off input, so your character doesn't keep running.
  let sendingInput = true;
  const stopInput = () => {
    if (mode.kind === 'group') net.sendInput(NO_INPUT);
    sendingInput = false;
  };
  window.addEventListener('blur', stopInput);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopInput();
  });
  window.addEventListener('focus', () => (sendingInput = true));

  startLoop(
    () => {
      const input = { ...keyboard.consume(), aim: mouse.aim(), pointerDown: mouse.isDown() };
      if (mode.kind === 'group') {
        if (sendingInput && !document.hidden) net.sendInput(input);
      } else if (mode.kind === 'solo') {
        step(solo, input);
        // The simulation never touches storage; it bumps a revision and we save here.
        if (solo.progressRevision !== savedRevision) {
          saveProgress(storage, solo.progress);
          savedRevision = solo.progressRevision;
        }
      }
      const inGroup = mode.kind === 'group' || mode.kind === 'leaving';
      lobby.setVisible(!inGroup && solo.phase === 'start');
      leaveButton.setVisible(mode.kind === 'group' && canLeave(true, mode.view, mode.you));
    },
    () => {
      if ((mode.kind === 'group' || mode.kind === 'leaving') && mode.view) renderer.draw(mode.view, mode.you);
      else renderer.draw(solo);
    },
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

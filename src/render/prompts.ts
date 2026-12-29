/** The on-screen wording that names keys, and its touch-mode version. */
export interface Prompts {
  start: string;
  help: string;
  nextRun: string;
  whenReady: string;
  reset: string;
  confirmReset: string;
  cannonLayout: string;
  closeLayout: string;
  leave: string;
}

const KEYS: Prompts = {
  start: 'Press Space to start',
  help: 'Move: WASD or arrow keys  ·  Aim: mouse  ·  Shoot: hold Space',
  nextRun: 'Press Space to start next run',
  whenReady: 'Press Space when ready',
  reset: 'R: reset progress',
  confirmReset: 'Press R again to confirm reset',
  cannonLayout: 'C: cannon layout',
  closeLayout: 'Drag a cannon to move it  ·  C / Esc: close',
  leave: 'Leave group (L)',
};

const TOUCH: Prompts = {
  start: 'Tap Play solo to start',
  help: 'Left thumb: move  ·  Right thumb: aim and fire',
  nextRun: 'Tap here to start next run',
  whenReady: 'Tap here when ready',
  reset: 'Tap to reset progress',
  confirmReset: 'Tap again to confirm reset',
  cannonLayout: 'Tap: cannon layout',
  closeLayout: 'Drag a cannon to move it  ·  Tap outside to close',
  leave: 'Leave group',
};

export const prompts = (touch: boolean): Prompts => (touch ? TOUCH : KEYS);

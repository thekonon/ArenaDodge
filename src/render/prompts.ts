/** The on-screen wording that names keys, and its touch-mode version. */
export interface Prompts {
  start: string;
  help: string;
  nextRun: string;
  whenReady: string;
  /** The pause shop's prompt (solo), and its ready prompt (group). */
  resume: string;
  resumeReady: string;
  reset: string;
  confirmReset: string;
  cannonLayout: string;
  closeLayout: string;
  leave: string;
}

const KEYS: Prompts = {
  start: 'Press Space to start',
  help: 'Move: WASD or arrow keys  ·  Aim: mouse  ·  Shoot: hold Space  ·  Grenade: 1  ·  Laser: 2  ·  Pause and shop: P',
  nextRun: 'Press Space to start next run',
  whenReady: 'Press Space when ready',
  resume: 'Press P or Space to resume',
  resumeReady: 'Press P or Space when ready',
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
  resume: 'Tap here to resume',
  resumeReady: 'Tap here when ready',
  reset: 'Tap to reset progress',
  confirmReset: 'Tap again to confirm reset',
  cannonLayout: 'Tap: cannon layout',
  closeLayout: 'Drag a cannon to move it  ·  Tap outside to close',
  leave: 'Leave group',
};

const TOUCH_AUTO_FIRE: Prompts = { ...TOUCH, help: 'Left thumb: move  ·  Auto-fire on: right thumb to aim yourself' };

/** The wording for keys or touch; with touch auto-fire on, the help line says so. */
export const prompts = (touch: boolean, autoFire = false): Prompts => (touch ? (autoFire ? TOUCH_AUTO_FIRE : TOUCH) : KEYS);

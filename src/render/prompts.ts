/** The on-screen wording that names keys, and its touch-mode version. */
export interface Prompts {
  start: string;
  help: string;
  /** The same for an adventure, and how to play it again. */
  adventureHelp: string;
  /** In an adventure: how to open the inventory (after what you picked up), and to take back a turret. */
  openInventory: string;
  takeTurret: string;
  /** Next to a shop. */
  openShop: string;
  playAgain: string;
  nextRun: string;
  whenReady: string;
  /** The pause shop's prompt (solo), and its ready prompt (group). */
  resume: string;
  resumeReady: string;
  /** The same for a member who is out or watching: the others decide when it goes on. */
  resumeWaiting: string;
  reset: string;
  confirmReset: string;
  cannonLayout: string;
  closeLayout: string;
  /** The shop's map line (after "Map: Divide · 3 × 3 screens · "), and the hint under the map popup. */
  changeMap: string;
  closeMaps: string;
  /** The group shop's teleport setting (after "Teleport: off · "). */
  switchTeleport: string;
  leave: string;
  /** Hints under a turret or wall being placed, and the title over the wall placement view. */
  placeTurret: string;
  placeWall: string;
  placeWallTitle: string;
}

const KEYS: Prompts = {
  start: 'Press Space to start',
  help: 'Move: WASD or arrows  ·  Aim: mouse  ·  Shoot: hold Space  ·  Grenade: 1  ·  Laser: 2  ·  Turret: 3  ·  Pause and shop: P',
  adventureHelp: 'Move: WASD or arrows  ·  Aim: mouse  ·  Shoot: hold Space  ·  Inventory: B  ·  Menu: P or Esc',
  openInventory: 'B: inventory',
  takeTurret: '3: take back the turret',
  openShop: 'E: shop',
  playAgain: 'Press Space to play again',
  nextRun: 'Press Space to start next run',
  whenReady: 'Press Space when ready',
  resume: 'Press P or Space to resume',
  resumeReady: 'Press P or Space when ready',
  resumeWaiting: 'Waiting for the players in the run',
  reset: 'R: reset progress',
  confirmReset: 'Press R again to confirm reset',
  cannonLayout: 'C: cannon layout',
  closeLayout: 'Drag a cannon to move it  ·  C / Esc: close',
  changeMap: 'M: change map',
  closeMaps: '1–5: choose  ·  M / Esc: close',
  switchTeleport: 'T: switch',
  leave: 'Leave group (L)',
  placeTurret: 'Click to place the turret  ·  3 / Esc: cancel',
  placeWall: 'Click to place  ·  R / right-click: rotate  ·  Esc: cancel and refund',
  placeWallTitle: 'PLACE YOUR WALL',
};

const TOUCH: Prompts = {
  start: 'Tap Play solo to start',
  help: 'Left thumb: move  ·  Right thumb: aim and fire',
  adventureHelp: 'Left thumb: move  ·  Right thumb: aim and fire',
  openInventory: 'Bag: inventory',
  takeTurret: '',
  openShop: 'Tap Shop to buy something',
  playAgain: 'Tap to play again',
  nextRun: 'Tap here to start next run',
  whenReady: 'Tap here when ready',
  resume: 'Tap here to resume',
  resumeReady: 'Tap here when ready',
  resumeWaiting: 'Waiting for the players in the run',
  reset: 'Tap to reset progress',
  confirmReset: 'Tap again to confirm reset',
  cannonLayout: 'Tap: cannon layout',
  closeLayout: 'Drag a cannon to move it  ·  Tap outside to close',
  changeMap: 'Tap to change map',
  closeMaps: 'Tap a map to choose it  ·  Tap outside to close',
  switchTeleport: 'Tap to switch',
  leave: 'Leave group',
  placeTurret: '',
  placeWall: 'Drag it, then lift your finger to place it',
  placeWallTitle: 'PLACE YOUR WALL',
};

const TOUCH_AUTO_FIRE: Prompts = { ...TOUCH, help: 'Left thumb: move  ·  Auto-fire on: right thumb to aim yourself' };

/** The wording for keys or touch; with touch auto-fire on, the help line says so. */
export const prompts = (touch: boolean, autoFire = false): Prompts => (touch ? (autoFire ? TOUCH_AUTO_FIRE : TOUCH) : KEYS);

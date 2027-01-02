import type { Control } from '../adventure/room';

/** The on-screen wording that names keys, and its touch-mode version. */
export interface Prompts {
  /** What an adventure's signs call its controls. */
  controls: Record<Control, string>;
  start: string;
  help: string;
  /** The same for an adventure, and how to play it again. */
  adventureHelp: string;
  /** In an adventure: how to open the inventory (after what you picked up), and to take back a turret. */
  openInventory: string;
  /** After a letter that you picked up. */
  readLetter: string;
  takeTurret: string;
  /** At a cracked wall, with dynamite. */
  lightDynamite: string;
  /** Under the open map. */
  mapHint: string;
  /** Next to a shop. */
  openShop: string;
  openCraft: string;
  playAgain: string;
  /** On the lost screen, with a checkpoint (on touch there are only the buttons). */
  continueOrStartOver: string;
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

const KEY_CONTROLS: Prompts['controls'] = { move: 'WASD or arrows', aim: 'mouse', shoot: 'hold Space', bag: 'B', map: 'M', shop: 'E', craft: 'E', menu: 'P or Esc', dynamite: '1', turret: '3', blast: '2', dash: 'Q', skill: 'F', upgrade: 'U', swap: 'X', read: 'R' };
const TOUCH_CONTROLS: Prompts['controls'] = { move: 'left thumb', aim: 'right thumb', shoot: 'right thumb', bag: 'Bag button', map: 'Map button', shop: 'Shop button', craft: 'Craft button', menu: 'Pause button', dynamite: 'Dynamite button', turret: 'Turret button', blast: 'Blast button', dash: 'Dash button', skill: 'Skill button', upgrade: 'Upgrade button', swap: 'Bag button', read: 'Read button' };

const KEYS: Prompts = {
  controls: KEY_CONTROLS,
  start: 'Press Space to start',
  help: 'Move: WASD or arrows  ·  Aim: mouse  ·  Shoot: hold Space  ·  Grenade: 1  ·  Laser: 2  ·  Turret: 3  ·  Pause and shop: P',
  adventureHelp: `Move: ${KEY_CONTROLS.move}  ·  Aim: ${KEY_CONTROLS.aim}  ·  Shoot: ${KEY_CONTROLS.shoot}  ·  Skill: ${KEY_CONTROLS.skill}  ·  Inventory: ${KEY_CONTROLS.bag}  ·  Map: ${KEY_CONTROLS.map}  ·  Menu: ${KEY_CONTROLS.menu}`,
  openInventory: `${KEY_CONTROLS.bag}: inventory`,
  readLetter: `${KEY_CONTROLS.read}: read it`,
  takeTurret: `${KEY_CONTROLS.turret}: take back the turret`,
  lightDynamite: `Press ${KEY_CONTROLS.dynamite} to light your dynamite.`,
  mapHint: 'Drag to move  ·  Wheel to zoom  ·  Point at an item: its name  ·  M / Esc: close',
  openShop: `${KEY_CONTROLS.shop}: shop`,
  openCraft: `${KEY_CONTROLS.craft}: craftsman`,
  playAgain: 'Press Space to play again',
  continueOrStartOver: 'Space: continue  ·  R: start over',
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
  controls: TOUCH_CONTROLS,
  start: 'Tap Play solo to start',
  help: 'Left thumb: move  ·  Right thumb: aim and fire',
  adventureHelp: 'Left thumb: move  ·  Right thumb: aim and fire',
  openInventory: 'Bag: inventory',
  readLetter: 'Read: read it',
  takeTurret: '',
  lightDynamite: 'Tap Dynamite to light it.',
  mapHint: 'Drag to move  ·  + and − to zoom  ·  Tap an item: its name',
  openShop: 'Tap Shop to buy something',
  openCraft: 'Tap Craft to make something',
  playAgain: 'Tap to play again',
  continueOrStartOver: '',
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

/** A sign's text as it is shown: `{move}` and the others become the names of these controls. */
export const signText = (text: string, touch: boolean): string => text.replace(/\{(\w+)\}/g, (all, name: string) => (Object.hasOwn(prompts(touch).controls, name) ? prompts(touch).controls[name as Control] : all));

/** Reads one room of the adventure world from the text of a Tiled map file (`.tmj`). */
import { SCREEN_HEIGHT, SCREEN_WIDTH } from '../game/constants';
import type { PlayerRole, Vec, Wall } from '../game/types';

/** The classes an object in a room may have. */
export const ROOM_CLASSES = ['wall', 'door', 'cracked-wall', 'gate', 'block', 'spot', 'ground', 'start', 'teleport', 'exit', 'item', 'enemy', 'shop', 'craftsman', 'plate', 'target', 'lever', 'volcano', 'sign'] as const;
/** The kinds an item may have. */
export const ITEM_KINDS = ['speed', 'attack-speed', 'key', 'dynamite', 'turret', 'letter', 'heart', 'piercing', 'shield', 'heavy-rounds', 'laser-bot', 'blast-wave', 'ring-cannon', 'dash', 'ricochet', 'frost-rounds', 'steel', 'crystal', 'feather', 'hide', 'iron', 'gem', 'shotgun', 'sniper-rifle', 'storm-staff', 'fire-staff', 'sword', 'spear', 'google-blaster', 'leather-cap', 'shoulder-pads', 'leather-vest', 'leather-boots'] as const;
/** What a craftsman makes things of, what crafters of the classes do, and the gems of bosses: counted for the whole group instead of carried. */
export const MATERIALS = ['steel', 'crystal', 'feather', 'hide', 'iron', 'gem'] as const;
export type Material = (typeof MATERIALS)[number];
export const isMaterial = (kind: ItemKind | undefined): kind is Material => MATERIALS.some((m) => m === kind);
/** What he makes (`crafting.ts`). */
export const CRAFTED_KINDS = ['master-rounds', 'power-core', 'winged-boots', 'snowshoes', 'plate-armour', 'guardian-helmet', 'heat-cloak', 'obsidian-boots'] as const;
/** What the crafters of the classes make (`armour.ts`). */
export const ARMOUR_KINDS = ['hunter-hood', 'hunter-cloak', 'hunter-coat', 'hunter-boots', 'mage-hat', 'mage-mantle', 'mage-robe', 'mage-shoes', 'warrior-helm', 'warrior-pauldrons', 'warrior-mail', 'warrior-greaves'] as const;
export type ArmourKind = (typeof ARMOUR_KINDS)[number];
export type CraftedKind = (typeof CRAFTED_KINDS)[number] | ArmourKind;
/** The weapons of the classes (`arms.ts`): the first of each is always there, the others lie in rooms. */
export const FIRST_WEAPONS = ['pistol', 'wand', 'knife'] as const;
export const FOUND_WEAPONS = ['shotgun', 'sniper-rifle', 'storm-staff', 'fire-staff', 'sword', 'spear', 'google-blaster'] as const;
export type WeaponKind = (typeof FIRST_WEAPONS)[number] | (typeof FOUND_WEAPONS)[number];
/** Where things are worn. */
export const GEAR_SLOTS = ['head', 'shoulders', 'body', 'boots'] as const;
export type GearSlot = (typeof GEAR_SLOTS)[number];
/** The gear of the first levels (`gear.ts`). */
export const LEATHER_KINDS = ['leather-cap', 'shoulder-pads', 'leather-vest', 'leather-boots'] as const;
export const isCrafted = (kind: ItemKind | undefined): kind is CraftedKind => [...CRAFTED_KINDS, ...ARMOUR_KINDS].some((c) => c === kind);
/** Damage and life are only found in arenas, crafted things only made, and first weapons always there: never in a room file. */
export type ItemKind = (typeof ITEM_KINDS)[number] | 'damage' | 'life' | 'health-potion' | 'mana-potion' | CraftedKind | WeaponKind;
/** The kinds an enemy may have, and the hits each can take: the most, and without the property. */
export const ENEMY_KINDS = ['chaser', 'shooter', 'sentry', 'bomber', 'runner', 'snowball', 'guard', 'mage', 'hound', 'spitter', 'golem', 'boss', 'laser-boss', 'wave-boss', 'charge-boss', 'main-boss', 'frost-king', 'volcano-king'] as const;
export type EnemyKind = (typeof ENEMY_KINDS)[number];
/** The bosses of kingdoms: each has more health the more of them were defeated before it (`arena.ts`). */
const KINGDOM_BOSSES = ['laser-boss', 'wave-boss', 'charge-boss'] as const;
type KingdomBoss = (typeof KINGDOM_BOSSES)[number];
export const isKingdomBoss = (kind: EnemyKind | undefined): kind is KingdomBoss => KINGDOM_BOSSES.some((k) => k === kind);
/** The great bosses: on Medium and Hard they have more health, and a crowd of their own. */
const GREAT_BOSSES = ['main-boss', 'frost-king', 'volcano-king'] as const;
type GreatBoss = (typeof GREAT_BOSSES)[number];
export const isGreatBoss = (kind: EnemyKind | undefined): kind is GreatBoss => GREAT_BOSSES.some((k) => k === kind);
/** The bosses whose rooms are arenas (`arena.ts`). */
export const isSpecialKind = (kind: EnemyKind | undefined): kind is KingdomBoss | GreatBoss => isGreatBoss(kind) || isKingdomBoss(kind);
export const isBossKind = (kind: EnemyKind): boolean => kind === 'boss' || isSpecialKind(kind);
/** The bosses that send out blast waves, from which only walls protect. */
export const makesWaves = (kind: EnemyKind): boolean => kind === 'wave-boss' || kind === 'main-boss';
const USUAL_HITS = { most: 4, usual: 1 };
const SPECIAL_HITS = { most: 5000, usual: 1000 };
const ENEMY_HITS: Record<EnemyKind, { most: number; usual: number }> = {
  chaser: USUAL_HITS,
  shooter: USUAL_HITS,
  sentry: USUAL_HITS,
  bomber: USUAL_HITS,
  runner: USUAL_HITS,
  snowball: USUAL_HITS,
  guard: USUAL_HITS,
  mage: USUAL_HITS,
  hound: { most: 1000, usual: 120 },
  spitter: { most: 1000, usual: 200 },
  golem: { most: 1000, usual: 400 },
  boss: { most: 500, usual: 50 },
  'laser-boss': SPECIAL_HITS,
  'wave-boss': SPECIAL_HITS,
  'charge-boss': SPECIAL_HITS,
  'main-boss': { most: 50000, usual: 20000 },
  'frost-king': { most: 50000, usual: 20000 },
  'volcano-king': { most: 50000, usual: 25000 },
};
export const ITEM_NAME_MAX = 24;
export const LETTER_TEXT_MAX = 1000;
export const SIGN_TEXT_MAX = 200;
/** As wide as the text of a sign that is drawn as a point. */
const SIGN_WIDTH = 300;
/** What a sign can name in braces: it shows that control of the player's device. */
export const CONTROLS = ['move', 'aim', 'shoot', 'bag', 'map', 'shop', 'craft', 'menu', 'dynamite', 'turret', 'blast', 'dash', 'skill', 'upgrade', 'swap', 'read'] as const;
export type Control = (typeof CONTROLS)[number];
/** The colours a room can have, besides the usual ones. */
export const THEMES = ['laser', 'blast', 'grass', 'frost', 'fort', 'lava'] as const;
export type Theme = (typeof THEMES)[number];
/** What the floor can be made of besides the usual one (`ground.ts`, `heat.ts`). */
export const GROUND_KINDS = ['snow', 'ice', 'thin-ice', 'lava', 'water'] as const;
export type GroundKind = (typeof GROUND_KINDS)[number];
/** Breaking ice consists of square plates this wide. */
export const PLATE_SIZE = 80;
/** Blocks that players push, and the spots they belong on, are squares this wide, on a grid as wide. */
export const BLOCK_SIZE = 40;
/** How long a target stays lit, in seconds: usually, and what else is possible. */
export const TARGET_SECONDS = { usual: 5, least: 2, most: 20 };
/** A room has at most this many levers: with more, trying every setting would take too long. */
export const MAX_LEVERS = 6;
/** A puzzle has at most this many plates. */
const MAX_ORDER = 20;
/** A room's enemies can come in this many waves. */
export const MAX_WAVES = 5;
/** A room is at most this many screens wide and high. */
export const MAX_ROOM_SCREENS = 10;
export const ROOM_TITLE_MAX = 20;
const ROOM_ID = /^[a-z0-9-]+$/;

export interface TeleportPlan extends Vec {
  name: string;
  /** Where it leads, as `room/teleport`; null when it only receives players. */
  to: string | null;
  /** In an arena: where it leads is where players continue after the boss there. */
  checkpoint: boolean;
  /** A portal: closed until somebody has been in the room it leads to. */
  portal: boolean;
}

export interface Item extends Vec {
  kind: ItemKind;
  /** A key's or letter's name; doors ask for a key by it. '' for the other kinds. */
  name: string;
  /** What a letter says, exactly as written; '' for the other kinds. */
  text: string;
  /** It is only there once its room's boss is defeated. */
  appears: boolean;
}

/**
 * Something that blocks the way like a wall until it is opened: a door that needs a key (`key`: its name), its
 * room cleared of enemies or a puzzle solved (`puzzle`: its name), a cracked wall that needs a blast, or a gate that
 * levers open and close.
 */
export interface Gate extends Wall {
  opens: 'key' | 'cleared' | 'blast' | 'puzzle' | 'lever';
  key: string | null;
  puzzle?: string;
  /** Only a gate of levers: what they call it, and whether it is open at first. */
  name?: string;
  open?: boolean;
}

/** A floor plate: the plates of a puzzle have to be walked onto in their order, from 1. */
export interface FloorPlate extends Vec {
  puzzle: string;
  order: number;
}
/** Something to shoot at, lit for so many seconds (null: the file says nothing). */
export interface TargetPlan extends Vec {
  puzzle: string;
  seconds: number | null;
}
/** A block to push, or a spot where one belongs. */
export interface Square extends Wall {
  puzzle: string;
}
export interface LeverPlan extends Vec {
  /** The names of the gates it opens and closes. */
  gates: string[];
}

export interface EnemyPlan extends Vec {
  kind: EnemyKind;
  hits: number;
  /** It is only there once its room's boss has called it. */
  appears: boolean;
  /** The wave of its room's fight that it comes with, from 1; null when it is there from the start (or called). */
  wave: number | null;
}

/** A part of the floor that changes how players walk. */
export interface Ground extends Wall {
  kind: GroundKind;
  /** It is only there once its room's boss has half its health, and then covers what was there before. */
  appears: boolean;
}

/** `role`: the class whose armour is made there; null: the craftsman with things for everyone. */
export interface Crafter extends Vec {
  role: PlayerRole | null;
}
const CRAFTER_ROLES: readonly PlayerRole[] = ['hunter', 'mage', 'warrior'];

/** Text on the floor: its centre, and how wide its lines may be. */
export interface Sign extends Vec {
  text: string;
  w: number;
  large: boolean;
  /** As #rrggbb, or null for the usual one. */
  color: string | null;
}

/** A room as drawn, in its own coordinates: (0, 0) is its top-left corner. */
export interface RoomPlan {
  id: string;
  title: string;
  w: number;
  h: number;
  walls: Wall[];
  starts: Vec[];
  exits: Vec[];
  teleports: TeleportPlan[];
  gates: Gate[];
  ground: Ground[];
  items: Item[];
  enemies: EnemyPlan[];
  shops: Vec[];
  craftsmen: Crafter[];
  plates: FloorPlate[];
  targets: TargetPlan[];
  blocks: Square[];
  spots: Square[];
  levers: LeverPlan[];
  volcanoes: Vec[];
  signs: Sign[];
  theme: Theme | null;
  /** Players heat up in it. */
  hot: boolean;
  /** Hits cost nothing in it, and its enemies come back. */
  practice: boolean;
}

type Data = Record<string, unknown>;

const isData = (v: unknown): v is Data => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const list = (v: unknown): Data[] => (Array.isArray(v) ? v.filter(isData) : []);

/** A place in a room, for messages: "(400, 200)". */
export const at = (p: Vec): string => `(${Math.round(p.x)}, ${Math.round(p.y)})`;

/** A custom property's text as written, or null when it isn't set (or blank). */
function rawProperty(owner: Data, name: string): string | null {
  const value = list(owner.properties).find((p) => p.name === name)?.value;
  return typeof value === 'string' && value.trim() ? value : null;
}
const textProperty = (owner: Data, name: string): string | null => rawProperty(owner, name)?.trim() ?? null;

/** Every object of every object layer, moved by its layers' offsets; layers may sit in groups. */
function objectsOf(layers: unknown, dx = 0, dy = 0): { o: Data; x: number; y: number }[] {
  return list(layers).flatMap((layer) => {
    const x = dx + num(layer.offsetx);
    const y = dy + num(layer.offsety);
    if (layer.type === 'group') return objectsOf(layer.layers, x, y);
    if (layer.type !== 'objectgroup') return [];
    return list(layer.objects).map((o) => ({ o, x: x + num(o.x), y: y + num(o.y) }));
  });
}

/** The middle of an object placed at (x, y); Tiled turns objects round that corner. */
function centreOf(o: Data, x: number, y: number): Vec {
  const w = num(o.width) / 2;
  // An object with a tile image hangs above its corner, every other shape below it.
  const h = (o.gid === undefined ? 1 : -1) * (num(o.height) / 2);
  const a = (num(o.rotation) * Math.PI) / 180;
  return { x: x + w * Math.cos(a) - h * Math.sin(a), y: y + w * Math.sin(a) + h * Math.cos(a) };
}

/** Whether an object waits for its room's boss: its property `appears` has the one value possible for it, or none. */
function readAppears(o: Data, what: string, possible: string, wrong: (what: string) => void): boolean {
  const value = textProperty(o, 'appears');
  if (value !== null && value !== possible) wrong(`${what} has "appears" = "${value}", but only "${possible}" is possible.`);
  return value === possible;
}

/** The item an object stands for, or null after reporting what is wrong with it. */
function readItem(o: Data, p: Vec, wrong: (what: string) => void): Item | null {
  const written = textProperty(o, 'kind');
  const kind = ITEM_KINDS.find((k) => k === written);
  if (!kind) {
    wrong(`the item at ${at(p)} has ${written ? `the kind "${written}"` : 'no property "kind"'}. Kinds are: ${ITEM_KINDS.join(', ')}.`);
    return null;
  }
  const appears = readAppears(o, `the ${kind} at ${at(p)}`, 'boss-defeated', wrong);
  if (kind === 'heavy-rounds' && !appears) wrong(`the ${kind} at ${at(p)} need "appears" = "boss-defeated": only bosses can leave them.`);
  // The other kinds are all alike: a name in Tiled is only the designer's own note.
  if (kind !== 'key' && kind !== 'letter') return { ...p, kind, name: '', text: '', appears };
  const name = (typeof o.name === 'string' && o.name.trim()) || (kind === 'letter' ? 'Letter' : '');
  const text = kind === 'letter' ? (rawProperty(o, 'text') ?? '').replace(/\r\n?/g, '\n') : '';
  if (!name) wrong(`the key at ${at(p)} needs a name.`);
  if ([...name].length > ITEM_NAME_MAX) wrong(`the name "${name}" at ${at(p)} is longer than ${ITEM_NAME_MAX} characters.`);
  if (kind === 'letter' && !text) wrong(`the letter at ${at(p)} needs the property "text" with what it says.`);
  if ([...text].length > LETTER_TEXT_MAX) wrong(`the text of the letter at ${at(p)} is longer than ${LETTER_TEXT_MAX} characters.`);
  return { ...p, kind, name, text, appears };
}

/** A property's whole number (Tiled makes a new property a string unless told otherwise, so digits in one are fine too), or whatever else is there. */
function numberProperty(o: Data, name: string): { value: unknown; written: unknown } {
  const written = list(o.properties).find((q) => q.name === name)?.value;
  return { written, value: written === '' ? undefined : typeof written === 'string' && /^\s*\d+\s*$/.test(written) ? Number(written) : written };
}
const isWhole = (v: unknown, most: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= most;

/** The enemy an object stands for, or null after reporting what is wrong with it. */
function readEnemy(o: Data, p: Vec, wrong: (what: string) => void): EnemyPlan | null {
  const written = textProperty(o, 'kind');
  const kind = ENEMY_KINDS.find((k) => k === written);
  if (!kind) {
    wrong(`the enemy at ${at(p)} has ${written ? `the kind "${written}"` : 'no property "kind"'}. Kinds are: ${ENEMY_KINDS.join(', ')}.`);
    return null;
  }
  const { most, usual } = ENEMY_HITS[kind];
  const { value, written: hitsWritten } = numberProperty(o, 'hits');
  const hits = value === undefined ? usual : value;
  if (!isWhole(hits, most)) {
    wrong(`the ${kind} at ${at(p)} has "hits" ${JSON.stringify(hitsWritten)}, but it must be a whole number from 1 to ${most}.`);
    return null;
  }
  const { value: wave = null, written: waveWritten } = numberProperty(o, 'wave');
  if (isBossKind(kind)) {
    if (wave !== null) wrong(`the ${kind} at ${at(p)} can't have "wave": a boss is there from the start.`);
    if (textProperty(o, 'appears') !== null) wrong(`the ${kind} at ${at(p)} can't have "appears": a boss is there from the start.`);
    return { ...p, kind, hits, appears: false, wave: null };
  }
  if (wave !== null && !isWhole(wave, MAX_WAVES)) {
    wrong(`the ${kind} at ${at(p)} has "wave" ${JSON.stringify(waveWritten)}, but it must be a whole number from 1 to ${MAX_WAVES}.`);
    return null;
  }
  return { ...p, kind, hits, appears: readAppears(o, `the ${kind} at ${at(p)}`, 'boss-half', wrong), wave };
}

/** The sign an object stands for, or null after reporting what is wrong with it. */
function readSign(o: Data, p: Vec, wrong: (what: string) => void): Sign | null {
  const text = (rawProperty(o, 'text') ?? '').replace(/\r\n?/g, '\n');
  if (!text) {
    wrong(`the sign at ${at(p)} needs the property "text" with what it says.`);
    return null;
  }
  if ([...text].length > SIGN_TEXT_MAX) wrong(`the text of the sign at ${at(p)} is longer than ${SIGN_TEXT_MAX} characters.`);
  for (const [, word] of text.matchAll(/\{([^{}]*)\}/g)) {
    if (!CONTROLS.some((c) => c === word)) wrong(`the sign at ${at(p)} has {${word}} in its text, but only these are possible: ${CONTROLS.map((c) => `{${c}}`).join(', ')}.`);
  }
  const size = textProperty(o, 'size');
  if (size !== null && size !== 'large') wrong(`the sign at ${at(p)} has "size" = "${size}", but only "large" is possible.`);
  // Tiled writes a colour as #aarrggbb.
  const written = textProperty(o, 'color');
  const color = written === null ? null : /^#(?:[0-9a-f]{2})?([0-9a-f]{6})$/i.exec(written);
  if (written !== null && !color) wrong(`the sign at ${at(p)} has "color" = "${written}", but it must be like #ff8800.`);
  return { ...p, text, w: num(o.width) || SIGN_WIDTH, large: size === 'large', color: color ? `#${color[1]!.toLowerCase()}` : null };
}

/** Whether a map or object (`what` in a message) has this property switched on: a tick box in Tiled, or the word true. */
function switchedOn(owner: Data, name: string, what: string, wrong: (what: string) => void): boolean {
  const value = list(owner.properties).find((p) => p.name === name)?.value;
  if (value === undefined || value === '' || value === false || value === 'false') return false;
  if (value !== true && value !== 'true') wrong(`${what} "${name}" is ${JSON.stringify(value)}, but it must be true or false.`);
  return true;
}

/** The room in a file's text, and every mistake found in it (each naming the room). No room: nothing in it can be used. */
export function readRoom(id: string, text: string): { room: RoomPlan | null; mistakes: string[] } {
  const mistakes: string[] = [];
  const wrong = (what: string) => void mistakes.push(`${id}: ${what}`);
  if (!ROOM_ID.test(id)) wrong('the file name may only have lowercase letters, digits and dashes.');

  let map: unknown;
  try {
    map = JSON.parse(text);
  } catch {
    map = null;
  }
  if (!isData(map) || !Array.isArray(map.layers)) {
    wrong('the file can\'t be read. Save it in Tiled as a map in the JSON format (.tmj).');
    return { room: null, mistakes };
  }
  if (map.orientation !== 'orthogonal') wrong('the map must be orthogonal (Map > Map Properties > Orientation).');
  if (map.infinite === true) {
    wrong('the map must have a fixed size: turn off Infinite in Map > Map Properties.');
    return { room: null, mistakes };
  }

  const w = num(map.width) * num(map.tilewidth);
  const h = num(map.height) * num(map.tileheight);
  if (w < SCREEN_WIDTH || h < SCREEN_HEIGHT || w > SCREEN_WIDTH * MAX_ROOM_SCREENS || h > SCREEN_HEIGHT * MAX_ROOM_SCREENS) {
    wrong(
      `the room is ${w} × ${h}, but must be from ${SCREEN_WIDTH} × ${SCREEN_HEIGHT} to ${SCREEN_WIDTH * MAX_ROOM_SCREENS} × ${SCREEN_HEIGHT * MAX_ROOM_SCREENS}.`,
    );
  }
  const title = textProperty(map, 'title') ?? id;
  if (title !== id && [...title].length > ROOM_TITLE_MAX) wrong(`the title "${title}" is longer than ${ROOM_TITLE_MAX} characters.`);

  const themed = textProperty(map, 'theme');
  const theme = THEMES.find((t) => t === themed) ?? null;
  if (themed !== null && !theme) wrong(`the theme "${themed}" doesn't exist. Themes are: ${THEMES.join(', ')}.`);
  const practice = switchedOn(map, 'practice', 'the map property', wrong);
  const hot = switchedOn(map, 'hot', 'the map property', wrong);

  const room: RoomPlan = { id, title, w, h, walls: [], starts: [], exits: [], teleports: [], gates: [], ground: [], items: [], enemies: [], shops: [], craftsmen: [], plates: [], targets: [], blocks: [], spots: [], levers: [], volcanoes: [], signs: [], theme, hot, practice };
  /** The part of a drawn rectangle that is inside the room, or null after reporting why it can't be used. */
  const rectangle = (o: Data, x: number, y: number, what: string): Wall | null => {
    const width = num(o.width);
    const height = num(o.height);
    const shaped = o.ellipse || o.point || o.polygon || o.polyline || o.text || o.capsule || o.gid !== undefined;
    if (shaped || num(o.rotation) !== 0 || width <= 0 || height <= 0) {
      wrong(`the ${what} at ${at({ x, y })} must be a rectangle that isn't rotated.`);
      return null;
    }
    const left = Math.max(0, x);
    const top = Math.max(0, y);
    const right = Math.min(w, x + width);
    const bottom = Math.min(h, y + height);
    if (right > left && bottom > top) return { x: left, y: top, w: right - left, h: bottom - top };
    wrong(`the ${what} at ${at({ x, y })} is outside the room.`);
    return null;
  };
  const puzzleOf = (o: Data, what: string): string | null => {
    const puzzle = textProperty(o, 'puzzle');
    if (puzzle === null) wrong(`${what} needs the property "puzzle" with the name of its puzzle.`);
    return puzzle;
  };
  for (const { o, x, y } of objectsOf(map.layers)) {
    const centre = centreOf(o, x, y);
    if (o.template !== undefined) {
      wrong(`the object at ${at({ x, y })} comes from a template: right-click it and choose Detach.`);
      continue;
    }
    // Tiled versions differ: the class is saved as `type` or as `class`.
    const cls = [o.type, o.class].find((c): c is string => typeof c === 'string' && c.trim() !== '')?.trim();
    switch (cls) {
      case 'wall': {
        const rect = rectangle(o, x, y, 'wall');
        if (rect) room.walls.push(rect);
        break;
      }
      case 'cracked-wall': {
        const rect = rectangle(o, x, y, 'cracked wall');
        if (rect) room.gates.push({ ...rect, opens: 'blast', key: null });
        break;
      }
      case 'door': {
        const rect = rectangle(o, x, y, 'door');
        const key = textProperty(o, 'key');
        const opens = textProperty(o, 'opens');
        const puzzle = textProperty(o, 'puzzle');
        const several = [key !== null && '"key"', puzzle !== null && '"puzzle"', opens !== null && '"opens"'].filter(Boolean);
        if (opens !== null && opens !== 'cleared') wrong(`the door at ${at({ x, y })} has "opens" = "${opens}", but only "cleared" is possible.`);
        else if (several.length > 1) wrong(`the door at ${at({ x, y })} has both ${several.slice(0, 2).join(' and ')}: remove one of them.`);
        else if (several.length === 0) {
          wrong(`the door at ${at({ x, y })} needs the property "key" with the name of its key, "puzzle" with the name of a puzzle in this room, or "opens" with the value "cleared".`);
        } else if (rect && puzzle !== null) room.gates.push({ ...rect, opens: 'puzzle', key: null, puzzle });
        else if (rect) room.gates.push({ ...rect, opens: opens === null ? 'key' : 'cleared', key });
        break;
      }
      case 'gate': {
        const rect = rectangle(o, x, y, 'gate');
        const name = typeof o.name === 'string' ? o.name.trim() : '';
        const open = switchedOn(o, 'open', `the gate at ${at({ x, y })} has a property that is wrong:`, wrong);
        if (!name) wrong(`the gate at ${at({ x, y })} needs a name, by which levers find it.`);
        else if (name.includes(',')) wrong(`the name of the gate "${name}" at ${at({ x, y })} can't have a comma.`);
        else if (room.gates.some((g) => g.name === name)) wrong(`there are two gates called "${name}".`);
        else if (rect) room.gates.push({ ...rect, opens: 'lever', key: null, name, open });
        break;
      }
      case 'block':
      case 'spot': {
        const rect = rectangle(o, x, y, cls);
        const puzzle = puzzleOf(o, `the ${cls} at ${at({ x, y })}`);
        if (!rect || puzzle === null) break;
        if (rect.w !== BLOCK_SIZE || rect.h !== BLOCK_SIZE || rect.x % BLOCK_SIZE !== 0 || rect.y % BLOCK_SIZE !== 0) {
          wrong(`the ${cls} at ${at({ x, y })} must be ${BLOCK_SIZE} × ${BLOCK_SIZE} and lie on the grid of ${BLOCK_SIZE}.`);
        } else room[`${cls}s`].push({ ...rect, puzzle });
        break;
      }
      case 'plate': {
        const puzzle = puzzleOf(o, `the plate at ${at(centre)}`);
        const { value: order, written } = numberProperty(o, 'order');
        if (!isWhole(order, MAX_ORDER)) wrong(`the plate at ${at(centre)} has "order" ${JSON.stringify(written) ?? 'missing'}, but it must be a whole number from 1 to ${MAX_ORDER}.`);
        else if (puzzle !== null) room.plates.push({ ...centre, puzzle, order });
        break;
      }
      case 'target': {
        const puzzle = puzzleOf(o, `the target at ${at(centre)}`);
        const { value: seconds = null, written } = numberProperty(o, 'seconds');
        const { least, most } = TARGET_SECONDS;
        if (seconds !== null && !(isWhole(seconds, most) && seconds >= least)) wrong(`the target at ${at(centre)} has "seconds" ${JSON.stringify(written)}, but it must be a whole number from ${least} to ${most}.`);
        else if (puzzle !== null) room.targets.push({ ...centre, puzzle, seconds });
        break;
      }
      case 'lever': {
        const gates = [...new Set((textProperty(o, 'gates') ?? '').split(',').map((g) => g.trim()).filter(Boolean))];
        if (gates.length === 0) wrong(`the lever at ${at(centre)} needs the property "gates" with the names of its gates, divided by commas.`);
        else room.levers.push({ ...centre, gates });
        break;
      }
      case 'ground': {
        const written = textProperty(o, 'kind');
        const kind = GROUND_KINDS.find((k) => k === written);
        const rect = rectangle(o, x, y, 'ground');
        if (!kind) wrong(`the ground at ${at({ x, y })} has ${written ? `the kind "${written}"` : 'no property "kind"'}. Kinds are: ${GROUND_KINDS.join(', ')}.`);
        else if (rect && (rect.w < num(o.width) || rect.h < num(o.height))) wrong(`the ${kind} at ${at({ x, y })} must be inside the room.`);
        else if (rect && kind === 'thin-ice' && (rect.w % PLATE_SIZE || rect.h % PLATE_SIZE)) {
          wrong(`the thin-ice at ${at({ x, y })} is ${rect.w} × ${rect.h}, but both must be multiples of ${PLATE_SIZE}, the size of a plate.`);
        } else if (rect) room.ground.push({ ...rect, kind, appears: readAppears(o, `the ${kind} at ${at({ x, y })}`, 'boss-half', wrong) });
        break;
      }
      case 'item': {
        const item = readItem(o, centre, wrong);
        if (item) room.items.push(item);
        break;
      }
      case 'enemy': {
        const enemy = readEnemy(o, centre, wrong);
        if (enemy) room.enemies.push(enemy);
        break;
      }
      case 'shop':
        room.shops.push(centre);
        break;
      case 'volcano':
        room.volcanoes.push(centre);
        break;
      case 'craftsman': {
        const written = textProperty(o, 'role');
        const role = CRAFTER_ROLES.find((r) => r === written) ?? null;
        if (written !== null && role === null) wrong(`the craftsman at ${at(centre)} has the role "${written}". Roles are: ${CRAFTER_ROLES.join(', ')}.`);
        else room.craftsmen.push({ ...centre, role });
        break;
      }
      case 'sign': {
        const sign = readSign(o, centre, wrong);
        if (sign && (sign.x < 0 || sign.y < 0 || sign.x > w || sign.y > h)) wrong(`the sign at ${at(centre)} is outside the room.`);
        else if (sign) room.signs.push(sign);
        break;
      }
      case 'start':
        room.starts.push(centre);
        break;
      case 'exit':
        room.exits.push(centre);
        break;
      case 'teleport': {
        const name = typeof o.name === 'string' ? o.name.trim() : '';
        const opens = textProperty(o, 'opens');
        if (opens !== null && opens !== 'visited') wrong(`the teleport at ${at(centre)} has "opens" = "${opens}", but only "visited" is possible.`);
        if (!name) wrong(`the teleport at ${at(centre)} needs a name.`);
        else if (room.teleports.some((t) => t.name === name)) wrong(`there are two teleports called "${name}".`);
        else room.teleports.push({ name, to: textProperty(o, 'to'), checkpoint: switchedOn(o, 'checkpoint', `the teleport "${name}" has a property that is wrong:`, wrong), portal: opens === 'visited', ...centre });
        break;
      }
      default:
        wrong(`the object at ${at(centre)} has ${cls ? `the class "${cls}"` : 'no class'}. Classes are: ${ROOM_CLASSES.join(', ')}.`);
    }
  }
  return { room, mistakes };
}

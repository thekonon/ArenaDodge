/** Reads one room of the adventure world from the text of a Tiled map file (`.tmj`). */
import { SCREEN_HEIGHT, SCREEN_WIDTH } from '../game/constants';
import type { Vec, Wall } from '../game/types';

/** The classes an object in a room may have. */
export const ROOM_CLASSES = ['wall', 'start', 'teleport', 'exit'] as const;
/** A room is at most this many screens wide and high. */
export const MAX_ROOM_SCREENS = 10;
export const ROOM_TITLE_MAX = 20;
const ROOM_ID = /^[a-z0-9-]+$/;

export interface TeleportPlan extends Vec {
  name: string;
  /** Where it leads, as `room/teleport`; null when it only receives players. */
  to: string | null;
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
}

type Data = Record<string, unknown>;

const isData = (v: unknown): v is Data => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const list = (v: unknown): Data[] => (Array.isArray(v) ? v.filter(isData) : []);

/** A place in a room, for messages: "(400, 200)". */
export const at = (p: Vec): string => `(${Math.round(p.x)}, ${Math.round(p.y)})`;

/** A custom property's text, or null when it isn't set (or empty). */
function textProperty(owner: Data, name: string): string | null {
  const value = list(owner.properties).find((p) => p.name === name)?.value;
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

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

  const room: RoomPlan = { id, title, w, h, walls: [], starts: [], exits: [], teleports: [] };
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
        const width = num(o.width);
        const height = num(o.height);
        const shaped = o.ellipse || o.point || o.polygon || o.polyline || o.text || o.capsule || o.gid !== undefined;
        if (shaped || num(o.rotation) !== 0 || width <= 0 || height <= 0) {
          wrong(`the wall at ${at({ x, y })} must be a rectangle that isn't rotated.`);
          break;
        }
        // Only the part inside the room counts.
        const left = Math.max(0, x);
        const top = Math.max(0, y);
        const right = Math.min(w, x + width);
        const bottom = Math.min(h, y + height);
        if (right <= left || bottom <= top) wrong(`the wall at ${at({ x, y })} is outside the room.`);
        else room.walls.push({ x: left, y: top, w: right - left, h: bottom - top });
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
        if (!name) wrong(`the teleport at ${at(centre)} needs a name.`);
        else if (room.teleports.some((t) => t.name === name)) wrong(`there are two teleports called "${name}".`);
        else room.teleports.push({ name, to: textProperty(o, 'to'), ...centre });
        break;
      }
      default:
        wrong(`the object at ${at(centre)} has ${cls ? `the class "${cls}"` : 'no class'}. Classes are: ${ROOM_CLASSES.join(', ')}.`);
    }
  }
  return { room, mistakes };
}

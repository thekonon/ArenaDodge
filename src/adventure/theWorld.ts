/** The world the game is played in: the rooms in the `world` folder, as they were when the game was built. */
import { buildWorld, type World } from './world';

const files = import.meta.glob<string>('/world/*.tmj', { query: '?raw', import: 'default', eager: true });

const fromFolder = (): Record<string, string> =>
  Object.fromEntries(Object.entries(files).map(([path, text]) => [path.slice(path.lastIndexOf('/') + 1, -'.tmj'.length), text]));

/** Worked out when first asked for. */
let built: (ReturnType<typeof buildWorld> & { print: string }) | null = null;
const build = (rooms: Record<string, string>) => ({ ...buildWorld(rooms), print: printOf(rooms) });
const current = () => (built ??= build(fromFolder()));

/** A short text that is another one when any room is: FNV-1a over all files, with two starting values. */
function printOf(rooms: Record<string, string>): string {
  const text = Object.keys(rooms).sort().map((name) => `${name}\n${rooms[name]!.replace(/\r/g, '')}\n`).join('');
  return [0x811c9dc5, 0x1234567].map((start) => {
    let h = start;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
    return (h >>> 0).toString(16).padStart(8, '0');
  }).join('');
}

/** The world, or null when it has mistakes. */
export const theWorld = (): World | null => current().world;
export const worldMistakes = (): readonly string[] => current().mistakes;
/** Which world it is: saved adventures refer to what is in it by number. */
export const worldPrint = (): string => current().print;

/** For tests: plays in these rooms instead, or (null) in the folder's again. */
export function useRooms(rooms: Record<string, string> | null): void {
  built = rooms && build(rooms);
}

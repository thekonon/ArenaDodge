/** The world the game is played in: the rooms in the `world` folder, as they were when the game was built. */
import { buildWorld, type World } from './world';

const files = import.meta.glob<string>('/world/*.tmj', { query: '?raw', import: 'default', eager: true });

const fromFolder = (): Record<string, string> =>
  Object.fromEntries(Object.entries(files).map(([path, text]) => [path.slice(path.lastIndexOf('/') + 1, -'.tmj'.length), text]));

/** Worked out when first asked for. */
let built: ReturnType<typeof buildWorld> | null = null;
const current = () => (built ??= buildWorld(fromFolder()));

/** The world, or null when it has mistakes. */
export const theWorld = (): World | null => current().world;
export const worldMistakes = (): readonly string[] => current().mistakes;

/** For tests: plays in these rooms instead, or (null) in the folder's again. */
export function useRooms(rooms: Record<string, string> | null): void {
  built = rooms && buildWorld(rooms);
}

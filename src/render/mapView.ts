/**
 * What is on an adventure's map, as plain lists in the map's own units (`mapLayout.ts`). Everything passes
 * through the explored parts here, so nothing else can get onto the screen.
 */
import { exitThere } from '../adventure/adventure';
import { cellExplored, cellsAcross, cellsDown, EXPLORE_CELL, placeExplored, roomExplored } from '../adventure/explored';
import { isDead } from '../adventure/lives';
import { mapLayout } from '../adventure/mapLayout';
import type { Theme } from '../adventure/room';
import { theWorld } from '../adventure/theWorld';
import { inRoomArea, type Room } from '../adventure/world';
import type { GameState, Member, Vec, Wall } from '../game/types';

export type MapWallKind = 'wall' | 'door' | 'cracked';
/** `unknown`: leads to a room nobody has been in. `arrival`: leads nowhere. */
export type MapTeleportKind = 'known' | 'unknown' | 'arrival';

export interface MapView {
  floors: (Wall & { theme: Theme | null })[];
  walls: (Wall & { kind: MapWallKind; theme: Theme | null })[];
  lines: { from: Vec; to: Vec }[];
  teleports: (Vec & { kind: MapTeleportKind })[];
  shops: Vec[];
  exit: Vec | null;
  /** The middle of the upper side of what is explored of a room, and its name. */
  names: (Vec & { text: string })[];
  /** Yours last, so that it is drawn on top. */
  players: (Vec & { slot: number; name: string; you: boolean; dead: boolean })[];
}

/** The explored parts of a room as few rectangles as rows of cells allow. */
function exploredParts(state: Pick<GameState, 'explored'>, index: number, room: Room): Wall[] {
  const parts: Wall[] = [];
  for (let row = 0; row < cellsDown(room); row++) {
    const y = room.y + row * EXPLORE_CELL;
    const h = Math.min(EXPLORE_CELL, room.y + room.h - y);
    for (let c = 0; c < cellsAcross(room); c++) {
      if (!cellExplored(state, index, room, c, row)) continue;
      const from = c;
      while (c + 1 < cellsAcross(room) && cellExplored(state, index, room, c + 1, row)) c++;
      const x = room.x + from * EXPLORE_CELL;
      const w = Math.min((c + 1) * EXPLORE_CELL, room.w) - from * EXPLORE_CELL;
      const above = parts.find((p) => p.x === x && p.w === w && p.y + p.h === y);
      if (above) above.h += h;
      else parts.push({ x, y, w, h });
    }
  }
  return parts;
}

/** What two rectangles have in common, or null. */
function common(a: Wall, b: Wall): Wall | null {
  const x = Math.max(a.x, b.x);
  const y = Math.max(a.y, b.y);
  const w = Math.min(a.x + a.w, b.x + b.w) - x;
  const h = Math.min(a.y + a.h, b.y + b.h) - y;
  return w > 0 && h > 0 ? { x, y, w, h } : null;
}

export function mapView(state: GameState, me: Member | undefined): MapView {
  const view: MapView = { floors: [], walls: [], lines: [], teleports: [], shops: [], exit: null, names: [], players: [] };
  const world = theWorld();
  if (!world) return view;
  const layout = mapLayout(world);
  const roomOf = (p: Vec) => world.rooms.findIndex((r) => inRoomArea(r, p));
  /** Where a place of the world is on the map. */
  const placed = (p: Vec, index: number): Vec => ({ x: p.x - world.rooms[index]!.x + layout[index]!.x, y: p.y - world.rooms[index]!.y + layout[index]!.y });
  /** The same if it is explored, otherwise null. */
  const seen = (p: Vec): Vec | null => {
    const index = roomOf(p);
    return index >= 0 && layout[index] && placeExplored(state, index, world.rooms[index]!, p) ? placed(p, index) : null;
  };

  world.rooms.forEach((room, index) => {
    if (!roomExplored(state, index) || !layout[index]) return;
    const { theme } = room;
    const parts = exploredParts(state, index, room);
    const blocks = [
      ...room.walls.map((rect) => ({ rect, kind: 'wall' as const })),
      ...world.gates.flatMap((rect, i) => (rect.room === index && !state.opened.includes(i) ? [{ rect, kind: rect.opens === 'blast' ? ('cracked' as const) : ('door' as const) }] : [])),
    ];
    for (const part of parts) {
      view.floors.push({ ...part, ...placed(part, index), theme });
      for (const { rect, kind } of blocks) {
        const piece = common(part, rect);
        if (piece) view.walls.push({ ...piece, ...placed(piece, index), kind, theme });
      }
    }
    const left = Math.min(...parts.map((p) => p.x));
    const right = Math.max(...parts.map((p) => p.x + p.w));
    view.names.push({ text: room.title, ...placed({ x: (left + right) / 2, y: Math.min(...parts.map((p) => p.y)) }, index) });
  });

  const joined = new Set<string>();
  for (const t of world.teleports) {
    const at = seen(t);
    if (!at) continue;
    const to = t.to === null ? undefined : world.teleports.find((o) => o.key === t.to);
    view.teleports.push({ ...at, kind: !to ? 'arrival' : roomExplored(state, roomOf(to)) ? 'known' : 'unknown' });
    const other = to && seen(to);
    const pair = [t.key, t.to].sort().join(' ');
    if (!other || joined.has(pair)) continue;
    joined.add(pair);
    view.lines.push({ from: at, to: other });
  }
  view.shops = world.shops.flatMap((p) => seen(p) ?? []);
  view.exit = exitThere(state) ? seen(world.exit) : null;
  view.players = state.players.flatMap((m) => {
    const index = roomOf(m);
    return index >= 0 && layout[index] ? [{ ...placed(m, index), slot: m.slot, name: m.name, you: m === me, dead: isDead(m) }] : [];
  });
  view.players.sort((a, b) => Number(a.you) - Number(b.you));
  return view;
}

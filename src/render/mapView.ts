/**
 * What is on an adventure's map, as plain lists in the map's own units (`mapLayout.ts`). Everything passes
 * through the explored parts here, so nothing else can get onto the screen.
 */
import { exitThere } from '../adventure/adventure';
import { leadsToBoss } from '../adventure/arena';
import { blockWalls } from '../adventure/blocks';
import { cellExplored, cellsAcross, cellsDown, EXPLORE_CELL, placeExplored, roomExplored } from '../adventure/explored';
import { hasTaken, itemOf } from '../adventure/carried';
import { groundThere } from '../adventure/ground';
import { itemsOnGround } from '../adventure/items';
import { itemName } from '../adventure/itemText';
import { isDead } from '../adventure/lives';
import { mapLayout } from '../adventure/mapLayout';
import type { Crafter, GroundKind, ItemKind, Theme } from '../adventure/room';
import { theWorld } from '../adventure/theWorld';
import { inRoomArea, type Room } from '../adventure/world';
import type { GameState, Member, Vec, Wall } from '../game/types';

export type MapWallKind = 'wall' | 'door' | 'cracked' | 'gate' | 'block';
/** `unknown`: leads to a room nobody has been in. `arrival`: leads nowhere. */
export type MapTeleportKind = 'known' | 'unknown' | 'arrival';

/** What lies in one place: a dead player leaves everything in the same one. `kind`: the picture on top. */
export interface ItemPlace extends Vec {
  kind: ItemKind;
  names: string[];
}

export interface MapView {
  floors: (Wall & { theme: Theme | null })[];
  ground: (Wall & { kind: GroundKind })[];
  walls: (Wall & { kind: MapWallKind; theme: Theme | null })[];
  lines: { from: Vec; to: Vec }[];
  /** `portal`: one of those between the start and the bosses. `boss`: one waits behind it. */
  teleports: (Vec & { kind: MapTeleportKind; portal?: true; boss?: true })[];
  shops: Vec[];
  craftsmen: Crafter[];
  volcanoes: Vec[];
  /** Each place where items lie. */
  items: ItemPlace[];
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

/** What lies on the ground anywhere, by place, with a key on top if there is one. The same name is there once, with its number. */
function itemPlaces(state: GameState, me: Member | undefined): ItemPlace[] {
  const places = new Map<string, { at: Vec; kinds: ItemKind[]; counts: Map<string, number> }>();
  for (const { item: index, x, y } of itemsOnGround(state)) {
    const item = itemOf(index);
    // A letter that the viewer has is no news to them.
    if (!item || (item.kind === 'letter' && me && hasTaken(me, index))) continue;
    const key = `${x} ${y}`;
    const place = places.get(key) ?? { at: { x, y }, kinds: [], counts: new Map<string, number>() };
    places.set(key, place);
    place.kinds.push(item.kind);
    place.counts.set(itemName(item), (place.counts.get(itemName(item)) ?? 0) + 1);
  }
  return [...places.values()].map(({ at, kinds, counts }) => ({
    ...at,
    kind: kinds.includes('key') ? 'key' : kinds.at(-1)!,
    names: [...counts].map(([name, n]) => (n > 1 ? `${name} × ${n}` : name)),
  }));
}

export function mapView(state: GameState, me: Member | undefined): MapView {
  const view: MapView = { floors: [], ground: [], walls: [], lines: [], teleports: [], shops: [], craftsmen: [], volcanoes: [], items: [], exit: null, names: [], players: [] };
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
      ...world.gates.flatMap((rect, i) => (rect.room === index && !state.opened.includes(i) ? [{ rect, kind: rect.opens === 'blast' ? ('cracked' as const) : rect.opens === 'lever' ? ('gate' as const) : ('door' as const) }] : [])),
      ...blockWalls(state, index).map((rect) => ({ rect, kind: 'block' as const })),
    ];
    for (const part of parts) {
      view.floors.push({ ...part, ...placed(part, index), theme });
      // What appeared in a fight lies on the others.
      for (const g of [...groundThere(state)].sort((a, b) => Number(a.appears) - Number(b.appears))) {
        const piece = common(part, g);
        if (piece) view.ground.push({ ...piece, ...placed(piece, index), kind: g.kind });
      }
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
    view.teleports.push({ ...at, kind: !to ? 'arrival' : roomExplored(state, roomOf(to)) ? 'known' : 'unknown', ...(t.portal === undefined ? {} : { portal: true as const }), ...(leadsToBoss(state, t) ? { boss: true as const } : {}) });
    // Lines to everywhere would hide the way.
    const other = t.portal === undefined && to && seen(to);
    const pair = [t.key, t.to].sort().join(' ');
    if (!other || joined.has(pair)) continue;
    joined.add(pair);
    view.lines.push({ from: at, to: other });
  }
  view.shops = world.shops.flatMap((p) => seen(p) ?? []);
  view.craftsmen = world.craftsmen.flatMap((p) => {
    const at = seen(p);
    return at ? [{ ...at, role: p.role }] : [];
  });
  view.volcanoes = world.volcanoes.flatMap((p) => seen(p) ?? []);
  view.items = itemPlaces(state, me).flatMap((i) => {
    const at = seen(i);
    return at ? [{ ...i, ...at }] : [];
  });
  view.exit = exitThere(state) ? seen(world.exit) : null;
  view.players = state.players.flatMap((m) => {
    const index = roomOf(m);
    return index >= 0 && layout[index] ? [{ ...placed(m, index), slot: m.slot, name: m.name, you: m === me, dead: isDead(m) }] : [];
  });
  view.players.sort((a, b) => Number(a.you) - Number(b.you));
  return view;
}

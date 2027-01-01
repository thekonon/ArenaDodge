/** The ground of an adventure's rooms: deep snow slows players down, on ice they slide, and breaking ice opens into holes. Nothing but players feels it. */
import { DT, PLAYER_RADIUS, TICKS_PER_SECOND } from '../game/constants';
import { isActive } from '../game/members';
import type { Crack, GameState, Member, Vec, Wall } from '../game/types';
import { distanceToRect } from '../game/walls';
import { roomOf } from './enemies';
import { burnsAt, FROST_KEEPS_WHOLE, frostSnowAt, markedFrost } from './frostEnemies';
import type { GroundKind } from './room';
import { theWorld } from './theWorld';
import { type PlacedGround, roomAt, type World } from './world';

/** Share of their speed that players have in deep snow. */
export const SNOW_FACTOR = 0.6;
/** By how much players can change their speed on ice, in units per second each second. */
export const ICE_GRIP = 400;
/** A cracked plate becomes a hole this long after somebody stepped on it… */
export const CRACK_TICKS = TICKS_PER_SECOND;
/** …and is whole again this long after that. */
export const HOLE_TICKS = 5 * TICKS_PER_SECOND;
/** A player resting against a hole isn't over it. */
const TOUCH_SLACK = 1e-6;

/** The fields that are there, what appeared in a fight first as it covers the others, and for each plate of the world whether it is there. */
interface Laid {
  fields: PlacedGround[];
  plates: boolean[];
}
type Bosses = Pick<GameState, 'bosses'>;
const overlap = (a: Wall, b: Wall): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const laidBefore = new WeakMap<World, Map<string, Laid>>();
/** Ground that appears is there once its room's boss is weakened, or defeated. */
function laidIn(world: World, state: Bosses): Laid {
  const shown = new Set(world.ground.flatMap((g) => (g.appears ? [g.room] : [])));
  for (const boss of state.bosses) if (!boss.weakened) shown.delete(roomOf(world, boss));
  const key = [...shown].join();
  let known = laidBefore.get(world);
  if (!known) laidBefore.set(world, (known = new Map()));
  let laid = known.get(key);
  if (!laid) {
    const fields = [...world.ground.filter((g) => g.appears && shown.has(g.room)), ...world.ground.filter((g) => !g.appears)];
    const plates = world.plates.map((plate) => {
      const own = fields.indexOf(world.ground[plate.ground]!);
      return own >= 0 && !fields.slice(0, own).some((g) => overlap(g, plate));
    });
    known.set(key, (laid = { fields, plates }));
  }
  return laid;
}
/** The fields of ground that are there now, those on top first. */
export function groundThere(state: Bosses): readonly PlacedGround[] {
  const world = theWorld();
  return world ? laidIn(world, state).fields : [];
}
/** Whether the plate with this number is there: its field is, and nothing else has covered it. */
export function plateThere(state: Bosses, plate: number): boolean {
  const world = theWorld();
  return !!world && (laidIn(world, state).plates[plate] ?? false);
}

/** A volcano's crater is lava this far from its middle. */
export const CRATER_RADIUS = 50;

/** What the floor at p is made of, or null for the usual one. What a marked circle leaves lies on top, but no lava lasts on water. */
export function groundAt(state: Pick<GameState, 'frost' | 'bosses'>, p: Vec): GroundKind | null {
  if (frostSnowAt(state, p)) return 'snow';
  const drawn = groundThere(state).find((g) => p.x >= g.x && p.x < g.x + g.w && p.y >= g.y && p.y < g.y + g.h)?.kind ?? null;
  if (drawn === 'water') return drawn;
  return burnsAt(state, p) || theWorld()?.volcanoes.some((v) => Math.hypot(v.x - p.x, v.y - p.y) <= CRATER_RADIUS) ? 'lava' : drawn;
}

/** The speed after a tick on ice for someone who wants to walk at `wanted`. */
export function glideTowards(glide: Vec | null, wanted: Vec): Vec {
  const from = glide ?? { x: 0, y: 0 };
  const [x, y] = [wanted.x - from.x, wanted.y - from.y];
  const change = Math.hypot(x, y);
  const most = ICE_GRIP * DT;
  // A hair more, or rounding would leave a rest that takes another tick.
  return change <= most + 1e-9 ? wanted : { x: from.x + (x / change) * most, y: from.y + (y / change) * most };
}

/** In a room with ice, how fast the member has just moved is remembered: whoever comes onto the ice keeps that speed. */
export function rememberSpeed(m: Member, speed: Vec): void {
  const world = theWorld();
  m.glide = world && roomAt(world, m)?.icy && (speed.x !== 0 || speed.y !== 0) ? speed : null;
}

export const isHole = (c: Crack): boolean => c.ticks > CRACK_TICKS;
const plateOf = (c: Crack): Wall | undefined => theWorld()?.plates[c.plate];

/** The holes, which stop players like walls. */
export const holesIn = (state: Pick<GameState, 'cracks' | 'bosses'>): Wall[] => state.cracks.flatMap((c) => (isHole(c) && plateThere(state, c.plate) ? (plateOf(c) ?? []) : []));

/** The circles a frost mage has marked: no plate near them is broken until they have struck, or someone could be caught between a circle and a hole. */
const heldBy = (state: GameState): ((plate: Wall) => boolean) => {
  const circles = markedFrost(state);
  return (plate) => circles.some((c) => distanceToRect(c, plate) <= FROST_KEEPS_WHOLE);
};

/** Holes that a player is over are whole again at once, and so are those near a marked circle. Nobody walks into one: only a command or the like puts them there. */
export function closeHolesUnder(state: GameState): void {
  if (!state.cracks.some(isHole)) return;
  const held = heldBy(state);
  const under = (c: Crack) => {
    const plate = plateOf(c);
    return !plate || held(plate) || state.players.some((m) => m.inRun && distanceToRect(m, plate) < PLAYER_RADIUS - TOUCH_SLACK);
  };
  if (state.cracks.some((c) => isHole(c) && under(c))) state.cracks = state.cracks.filter((c) => !isHole(c) || !under(c));
}

/** Once per tick, after the players have moved: what they step on cracks, breaks when nobody is on it any more, and freezes again. */
export function updateCracks(state: GameState): void {
  const plates = theWorld()?.plates ?? [];
  if (plates.length === 0) return;
  closeHolesUnder(state);
  const there = laidIn(theWorld()!, state).plates;
  if (state.cracks.some((c) => !there[c.plate])) state.cracks = state.cracks.filter((c) => there[c.plate]);
  // The quick look first: a room can have hundreds of plates.
  const r = PLAYER_RADIUS;
  const touches = (m: Member, { x, y, w, h }: Wall) =>
    m.inRun && m.x > x - r && m.x < x + w + r && m.y > y - r && m.y < y + h + r && distanceToRect(m, { x, y, w, h }) < r;
  const known = new Set(state.cracks.map((c) => c.plate));
  const held = heldBy(state);
  for (const c of state.cracks) {
    if (c.ticks !== CRACK_TICKS || !(held(plates[c.plate]!) || state.players.some((m) => touches(m, plates[c.plate]!)))) c.ticks++;
  }
  const living = state.players.filter(isActive);
  const fresh = plates.flatMap((plate, i) => (there[i] && !known.has(i) && living.some((m) => touches(m, plate)) ? [{ plate: i, ticks: 0 }] : []));
  const over = (c: Crack) => c.ticks > CRACK_TICKS + HOLE_TICKS;
  if (fresh.length > 0 || state.cracks.some(over)) state.cracks = [...state.cracks.filter((c) => !over(c)), ...fresh];
}

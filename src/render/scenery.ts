/** What makes an adventure's rooms look lived in: small things on their floors, and particles in the air. Only to look at. */
import { PRESS_RADIUS, TARGET_RADIUS } from '../adventure/puzzlePlan';
import type { Theme } from '../adventure/room';
import { EXIT_RADIUS, inRoomArea, type Room, type World } from '../adventure/world';
import { SCREEN_HEIGHT, SCREEN_WIDTH, TICKS_PER_SECOND } from '../game/constants';
import type { Vec, Wall } from '../game/types';
import { signText } from './prompts';
import { UNITS_PER_PIXEL, type FrameName } from './sprites';

/** A theme, or `hall` for a room without one. */
export type Look = Theme | 'hall';
export const lookOf = (theme: Theme | null | undefined): Look => theme ?? 'hall';

type Numbered<F> = F extends `${infer K}-1` ? (K extends `${Look}-${string}` ? K : never) : never;
/** Kinds with two pictures they change between. */
type MovingKind = Numbered<FrameName>;

export interface Thing extends Vec {
  /** One picture, or the two it changes between. */
  frames: readonly [FrameName] | readonly [FrameName, FrameName];
  flip: boolean;
  /** When it changes its picture, from 0 to 1, so that they don't all do it at once. */
  phase: number;
}

/** `open`: kinds that lie anywhere. `edge`: kinds that gather along walls. `moving`: the one that moves, which is anywhere. */
const KINDS: Record<Look, { open: FrameName[]; edge: FrameName[]; moving: MovingKind }> = {
  laser: { open: ['laser-vent', 'laser-lens', 'laser-scrap'], edge: ['laser-cable', 'laser-scrap'], moving: 'laser-lamp' },
  blast: { open: ['blast-scorch', 'blast-bolts', 'blast-shards'], edge: ['blast-coal', 'blast-shards'], moving: 'blast-ember' },
  grass: { open: ['grass-flowers', 'grass-bells', 'grass-clover', 'grass-stone'], edge: ['grass-mushrooms', 'grass-stone'], moving: 'grass-tuft' },
  frost: { open: ['frost-pebbles', 'frost-twig'], edge: ['frost-heap', 'frost-icicles'], moving: 'frost-crystal' },
  fort: { open: ['fort-bones', 'fort-moss', 'fort-rubble'], edge: ['fort-rubble', 'fort-banner', 'fort-jar'], moving: 'fort-candle' },
  lava: { open: ['lava-bones', 'lava-slag', 'lava-ash'], edge: ['lava-obsidian', 'lava-ash'], moving: 'lava-crack' },
  hall: { open: ['hall-pebbles', 'hall-cracks', 'hall-chips'], edge: ['hall-moss', 'hall-chips'], moving: 'hall-candle' },
};

/** Half of a thing's picture, in arena units. */
const HALF = 12;
/** One thing at most in every square of this size. */
const CELL = 160;
export const MAX_THINGS = 250;
const FILLED = 0.67;
const MOVING_SHARE = 0.28;
/** What gathers along walls lies at most this far from one. */
const NEAR_WALL = 60;
/** How far from a room's edge: its border and half of a picture. */
const EDGE = HALF + 12;
/** How far the middle of a thing stays from the middle of what matters. */
const CLEAR = { teleport: 52, place: 70, item: 60, volcano: 80 };

const hash = (text: string): number => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
};
/** A repeatable number from 0 to 1. */
const noise = (a: number, b: number, c: number): number => {
  let n = Math.imul(a ^ Math.imul(b + 1, 73856093) ^ Math.imul(c + 1, 19349663), 0x85ebca6b);
  n = Math.imul(n ^ (n >>> 13), 0xc2b2ae35);
  return ((n ^ (n >>> 16)) >>> 0) / 2 ** 32;
};

const around = (p: Vec, r: number): Wall => ({ x: p.x - r, y: p.y - r, w: 2 * r, h: 2 * r });
const wider = (w: Wall, by: number): Wall => ({ x: w.x - by, y: w.y - by, w: w.w + 2 * by, h: w.h + 2 * by });
const inside = (p: Vec, { x, y, w, h }: Wall): boolean => p.x > x && p.x < x + w && p.y > y && p.y < y + h;

/** The space a sign's text can take, in either wording; rather too much than too little. */
export function signArea({ x, y, w, text, large }: World['signs'][number]): Wall {
  const [letter, line] = large ? [11, 19] : [7, 14];
  const perLine = Math.max(1, Math.floor(w / UNITS_PER_PIXEL / letter));
  const lines = Math.max(...[true, false].map((touch) => signText(text, touch).split('\n').reduce((n, l) => n + Math.max(1, Math.ceil(l.length / perLine)), 0)));
  const h = lines * line * UNITS_PER_PIXEL;
  return { x: x - w / 2, y: y - h / 2, w, h };
}

/** Where no thing's middle may be. */
function keptClear(world: World, room: Room): Wall[] {
  const places = (list: readonly Vec[], r: number) => list.filter((p) => inRoomArea(room, p)).map((p) => around(p, r));
  const areas = (list: readonly Wall[]) => list.filter((w) => inRoomArea(room, { x: w.x + w.w / 2, y: w.y + w.h / 2 })).map((w) => wider(w, HALF + 4));
  return [
    ...areas(room.walls),
    ...areas(world.gates),
    ...areas(world.ground),
    ...areas(world.signs.map(signArea)),
    ...areas(world.puzzles.flatMap((p) => [...p.blocks, ...p.spots])),
    ...places(world.puzzles.flatMap((p) => p.plates), PRESS_RADIUS + HALF + 4),
    ...places(world.puzzles.flatMap((p) => p.targets), TARGET_RADIUS + HALF + 4),
    ...places(world.levers, CLEAR.place),
    ...places(world.teleports, CLEAR.teleport),
    ...places([...world.shops, ...world.craftsmen, world.start], CLEAR.place),
    ...places([world.exit], EXIT_RADIUS + HALF + 4),
    ...places(world.volcanoes, CLEAR.volcano),
    ...places(world.items, CLEAR.item),
  ];
}

/** The things that lie in a room: always the same ones, as they follow from the room alone. */
export function sceneryOf(world: World, room: Room): Thing[] {
  const clear = keptClear(world, room);
  const walls = room.walls.map((w) => wider(w, NEAR_WALL));
  const kinds = KINDS[lookOf(room.theme)];
  const seed = hash(room.id);
  const cell = Math.max(CELL, Math.sqrt((room.w * room.h) / MAX_THINGS));
  const things: Thing[] = [];
  for (let row = 0; row * cell < room.h; row++) {
    for (let column = 0; column * cell < room.w; column++) {
      const number = row * 1000 + column;
      const roll = (n: number) => noise(seed, number, n);
      if (things.length >= MAX_THINGS || roll(0) > FILLED) continue;
      for (let attempt = 0; attempt < 5; attempt++) {
        // Even numbers, so that it is on whole pixels.
        const at = { x: room.x + 2 * Math.round(((column + roll(10 + attempt)) * cell) / 2), y: room.y + 2 * Math.round(((row + roll(20 + attempt)) * cell) / 2) };
        if (!inRoomArea(room, at, EDGE) || clear.some((area) => inside(at, area))) continue;
        const moves = roll(1) < MOVING_SHARE;
        const byWall = !inRoomArea(room, at, NEAR_WALL) || walls.some((wall) => inside(at, wall));
        const list = byWall ? kinds.edge : kinds.open;
        const frames = moves ? ([`${kinds.moving}-1`, `${kinds.moving}-2`] as const) : ([list[Math.floor(roll(2) * list.length)]!] as const);
        things.push({ ...at, frames, flip: roll(3) < 0.5, phase: roll(4) });
        break;
      }
    }
  }
  return things;
}

/** How long one that moves takes for both of its pictures, in ticks. */
const CHANGE_TICKS = 1.8 * TICKS_PER_SECOND;
/** Which picture a thing shows at a time of the run. */
export const frameAt = ({ frames, phase }: Thing, ticks: number): FrameName =>
  // Each at its own pace, a little.
  frames.length === 1 ? frames[0] : frames[(ticks / (CHANGE_TICKS * (0.8 + 0.5 * phase)) + phase) % 1 < 0.5 ? 0 : 1];

export interface Particle extends Vec {
  /** In arena units. */
  size: number;
  color: number;
  alpha: number;
}
/** `vx`, `vy`: units a second. `sway`: how far it swings to both sides. */
interface Drift {
  vx: number;
  vy: number;
  sway: number;
  seconds: number;
  size: number;
  color: number;
  alpha: number;
}
/** Each theme's kinds take turns. */
const AIR: Record<Look, Drift[]> = {
  laser: [{ vx: 12, vy: 26, sway: 3, seconds: 2, size: 2, color: 0xd88a96, alpha: 0.4 }, { vx: -8, vy: -6, sway: 8, seconds: 6, size: 2, color: 0x8a6a76, alpha: 0.35 }],
  blast: [{ vx: 10, vy: -22, sway: 10, seconds: 6, size: 4, color: 0x6a5f55, alpha: 0.3 }, { vx: 8, vy: -30, sway: 8, seconds: 4, size: 2, color: 0xc26a28, alpha: 0.45 }],
  grass: [{ vx: 14, vy: 5, sway: 16, seconds: 8, size: 2, color: 0xc9cf8a, alpha: 0.4 }, { vx: 26, vy: 20, sway: 24, seconds: 7, size: 4, color: 0x5a8a4a, alpha: 0.4 }],
  frost: [{ vx: -16, vy: 34, sway: 12, seconds: 7, size: 2, color: 0xc4dcea, alpha: 0.45 }, { vx: -10, vy: 24, sway: 16, seconds: 8, size: 2, color: 0x8fb2c6, alpha: 0.45 }],
  fort: [{ vx: 9, vy: 3, sway: 12, seconds: 9, size: 2, color: 0xb8a878, alpha: 0.35 }, { vx: -6, vy: 8, sway: 10, seconds: 8, size: 2, color: 0x8a7e5a, alpha: 0.35 }],
  lava: [{ vx: 5, vy: -28, sway: 12, seconds: 5, size: 2, color: 0xc4561c, alpha: 0.45 }, { vx: 8, vy: 14, sway: 14, seconds: 8, size: 2, color: 0x7a6d70, alpha: 0.4 }],
  hall: [{ vx: 7, vy: 4, sway: 12, seconds: 9, size: 2, color: 0x8a96b4, alpha: 0.3 }],
};
export const PARTICLES = 24;
export const TOUCH_PARTICLES = 12;

const mod = (a: number, n: number) => ((a % n) + n) % n;

/** The particles on the screen: they follow from the time alone. They hang in the room, and one that leaves the screen comes in on its other side. */
export function particlesAt(look: Look, ticks: number, camera: Vec, touch: boolean): Particle[] {
  const kinds = AIR[look];
  return Array.from({ length: touch ? TOUCH_PARTICLES : PARTICLES }, (_, i) => {
    const d = kinds[i % kinds.length]!;
    // Each lives for a while, fades in and out, and starts again at another place.
    const lives = ticks / TICKS_PER_SECOND / (d.seconds * (0.8 + 0.4 * noise(i, 0, 0))) + noise(i, 1, 0);
    const life = Math.floor(lives);
    const done = lives - life;
    const seconds = done * d.seconds;
    const x = noise(i, life, 2) * SCREEN_WIDTH + d.vx * seconds + d.sway * Math.sin(seconds * 1.3 + i);
    const y = noise(i, life, 3) * SCREEN_HEIGHT + d.vy * seconds;
    return { x: camera.x + mod(x - camera.x, SCREEN_WIDTH), y: camera.y + mod(y - camera.y, SCREEN_HEIGHT), size: d.size, color: d.color, alpha: d.alpha * Math.sin(done * Math.PI) };
  });
}

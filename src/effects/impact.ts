/** What effects look like: sparks, lights on whoever is hit, a shaking view and a coloured edge. Only to look at; nothing here touches the game. */
import { SCREEN_HEIGHT, SCREEN_WIDTH, TICKS_PER_SECOND } from '../game/constants';
import type { Vec } from '../game/types';
import type { Effect, EffectKind, Foe } from './watch';

const seconds = (n: number): number => Math.round(n * TICKS_PER_SECOND);

export const MOST_SPARKS = 120;
const SPARKS = { foe: { count: 6, ticks: seconds(0.4), speed: 150, size: 4 }, boss: { count: 24, ticks: seconds(0.8), speed: 260, size: 6 } } as const;
export const LIGHT_TICKS = seconds(0.1);
/** The same one lights up again at the earliest after this long: 3 times per second. */
export const LIGHT_EVERY_TICKS = seconds(1 / 3);
export const SHAKE_TICKS = seconds(0.4);
/** In units; the most is 6. */
const SHAKES: Partial<Record<EffectKind, number>> = { hurt: 6, died: 6, 'boss-defeat': 6, explosion: 4 };
export const EDGE_TICKS = seconds(0.5);

/** The colours of enemies' sprites, for their sparks. */
const TIER_COLORS: Readonly<Record<string, number>> = { 1: 0xff5a6a, 2: 0xffd23c, 3: 0x35c94a, 4: 0xf2f4f8 };
const LOOK_COLORS: Readonly<Record<string, number>> = {
  ...TIER_COLORS, shooter: 0xc38bff, boss: 0xffb347, runner: 0xff9f43, sentry: 0xff4d4d, bomber: 0xff8c1a, snowball: 0xdff4ff, 'small-snowball': 0xdff4ff,
  guard: 0x8fd0ee, mage: 0xb18cff, hound: 0xff6a2a, spitter: 0xffa62b, golem: 0xf0641a,
};

export interface Spark extends Vec {
  size: number;
  color: number;
  alpha: number;
}
export interface Light extends Vec {
  radius: number;
  alpha: number;
}

/** What to draw now, in units of the map. */
export interface ImpactView {
  sparks: readonly Spark[];
  lights: readonly Light[];
  /** How far the view is moved, in whole game pixels (2 units). */
  shake: Vec;
  /** The edge of the screen: how strong, from 0 to 1. */
  edge: { of: 'life' | 'shield'; alpha: number } | null;
}

export interface Impact {
  /** Once per tick: what was there gets older, and these effects begin. `calm`: the device asks for reduced motion. `camera`: the screen's top-left corner. */
  tick(effects: readonly Effect[], calm: boolean, camera: Vec): void;
  /** Nothing is left: the run stands still, has ended or begins again. */
  clear(): void;
  view(): ImpactView;
}

/** Towards 0 to a whole game pixel, so that it never gets further than it should. */
const toPixel = (v: number): number => Math.trunc(v / 2) * 2 + 0;

export function createImpact(random: () => number = Math.random): Impact {
  let sparks: (Vec & { vx: number; vy: number; age: number; ticks: number; size: number; color: number })[] = [];
  let lights: { foe: Foe; age: number }[] = [];
  let shake: { by: number; age: number } | null = null;
  let edge: { of: 'life' | 'shield'; age: number } | null = null;
  /** In ticks of this, when each was lit last. */
  let lit = new WeakMap<Foe, number>();
  let now = 0;

  const burst = (p: Vec, foe: Foe) => {
    const { count, ticks, speed, size } = foe.boss ? SPARKS.boss : SPARKS.foe;
    const turned = random() * 2 * Math.PI;
    for (let i = 0; i < count && sparks.length < MOST_SPARKS; i++) {
      const a = turned + ((i + 0.6 * random()) / count) * 2 * Math.PI;
      const v = (speed * (0.55 + 0.45 * random())) / TICKS_PER_SECOND;
      sparks.push({ x: p.x + Math.cos(a) * foe.radius * 0.5, y: p.y + Math.sin(a) * foe.radius * 0.5, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, ticks, size, color: LOOK_COLORS[foe.look] ?? 0xffffff });
    }
  };

  return {
    tick(effects, calm, camera) {
      now++;
      for (const s of sparks) {
        s.age++;
        s.x += s.vx;
        s.y += s.vy;
        s.vx *= 0.94;
        s.vy *= 0.94;
      }
      sparks = calm ? [] : sparks.filter((s) => s.age < s.ticks);
      for (const l of lights) l.age++;
      lights = lights.filter((l) => l.age < LIGHT_TICKS);
      if (shake && (calm || ++shake.age >= SHAKE_TICKS)) shake = null;
      if (edge && ++edge.age >= EDGE_TICKS) edge = null;

      for (const e of effects) {
        if ((e.kind === 'hit' || e.kind === 'boss-hit') && e.foe && now - (lit.get(e.foe) ?? -Infinity) >= LIGHT_EVERY_TICKS) {
          lit.set(e.foe, now);
          lights.push({ foe: e.foe, age: 0 });
        }
        if ((e.kind === 'defeat' || e.kind === 'boss-defeat') && e.foe) {
          const { foe } = e;
          lights = lights.filter((l) => l.foe !== foe);
          if (!calm) burst(e, foe);
        }
        if (e.kind === 'hurt' || e.kind === 'died') edge = { of: 'life', age: 0 };
        else if (e.kind === 'shield' && edge?.of !== 'life') edge = { of: 'shield', age: 0 };
        const by = SHAKES[e.kind];
        if (by === undefined || calm) continue;
        if (e.kind === 'explosion' && (e.x < camera.x || e.y < camera.y || e.x > camera.x + SCREEN_WIDTH || e.y > camera.y + SCREEN_HEIGHT)) continue;
        // The stronger one counts; they never add up.
        if (!shake || by >= shake.by * (1 - shake.age / SHAKE_TICKS)) shake = { by, age: 0 };
      }
    },
    clear() {
      sparks = [];
      lights = [];
      shake = null;
      edge = null;
      lit = new WeakMap();
    },
    view() {
      const by = shake ? shake.by * (1 - shake.age / SHAKE_TICKS) : 0;
      const a = shake ? shake.age * 2.2 : 0;
      return {
        sparks: sparks.map(({ x, y, size, color, age, ticks }) => ({ x, y, size, color, alpha: Math.min(1, 2 * (1 - age / ticks)) })),
        lights: lights.map(({ foe, age }) => ({ x: foe.x, y: foe.y, radius: foe.radius, alpha: (foe.boss ? 0.3 : 0.7) * (1 - age / LIGHT_TICKS) })),
        // Mostly sideways, and never further than `by` in all.
        shake: { x: toPixel(by * Math.cos(a)), y: Math.abs(Math.cos(a)) > 0.7 ? 0 : toPixel(0.7 * by * Math.sin(1.3 * a)) },
        edge: edge && { of: edge.of, alpha: (edge.of === 'life' ? 1 : 0.55) * (1 - edge.age / EDGE_TICKS) },
      };
    },
  };
}

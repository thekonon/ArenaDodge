import { afterAll, afterEach, describe, expect, it } from 'vitest';
import { useGear } from './gear';
import { BOSS_RADIUS, PLAYER_RADIUS, TURRET_HP } from '../game/constants';
import { addMember, removeMember } from '../game/group';
import { step } from '../game/step';
import { input, member, progressOf } from '../game/testUtils';
import type { GameState, InputState, Member, Progress, Vec } from '../game/types';
import { distanceToRect, wallHitT } from '../game/walls';
import { isClosed } from './arena';
import { createAdventure } from './adventure';
import { itemOf } from './carried';
import { enemiesLeft } from './enemies';
import { itemsOnGround } from './items';
import { inStrips, LASER_FIRE_TICKS, LASER_HALF_WIDTH, laserStrips, lasersOn, type Strip } from './laserBoss';
import type { ItemKind } from './room';
import { appears, clearedDoor, enemy, exit, item, roomFile, start, teleport, type TestObject, wall } from './testRooms';
import { theWorld, useRooms, worldMistakes } from './theWorld';
import { waveHits, waveReach } from './waveBoss';

/** `arena` (1920 × 1280) with the boss's things, and `hall` (960 × 640) where the adventure starts. */
function rooms(arena: TestObject[], hall: TestObject[] = []): void {
  useRooms({
    arena: roomFile(1920, 1280, [teleport('T1', 150, 150, 'hall/T1'), ...arena]),
    hall: roomFile(960, 640, [start(200, 500), exit(860, 500), teleport('T1', 150, 150, 'arena/T1'), ...hall]),
  });
  expect(worldMistakes()).toEqual([]);
}
afterEach(() => useRooms(null));
afterAll(() => useRooms(null));

const at = (x: number, y: number, id = 'arena'): Vec => ({ x: theWorld()!.rooms.find((r) => r.id === id)!.x + x, y });
const put = (s: GameState, i: number, p: Vec): Member => Object.assign(member(s, i), { x: p.x, y: p.y, invulnerableTicks: 0 });
const solo = (progress?: Progress): GameState => createAdventure(1, progress);
const group = (...names: string[]): GameState => {
  const s = createAdventure(1, undefined, 'group');
  for (const n of names) addMember(s, n);
  return s;
};
const run = (s: GameState, keys: Partial<InputState> = {}, ticks = 1) => {
  for (let t = 0; t < ticks; t++) step(s, input(keys));
};
const boss = (s: GameState) => s.bosses[0]!;
const arena = () => theWorld()!.rooms.find((r) => r.id === 'arena')!;
/** A solo fight with the boss at (1200, 640) and the player at (900, 640), up to the tick its first attack begins. */
const fight = (kind: 'laser-boss' | 'wave-boss', p: [number, number], ...more: TestObject[]) => {
  rooms([enemy(kind, 1200, 640, 60), wall(100, 1200, 100, 20), ...more]);
  const s = solo();
  put(s, 0, at(900, 640));
  run(s, {}, 119);
  expect(boss(s).attack ?? null).toBeNull();
  run(s);
  expect(boss(s).attack).toBeTruthy();
  put(s, 0, at(...p));
  return s;
};
const strips = (s: GameState): Strip[] => laserStrips(boss(s), arena(), s.walls, 3);
/** A point `away` units from the boss along the laser that was turned by `turn` degrees. */
const along = (s: GameState, away: number, turn = 0, aside = 0): Vec => {
  const a = boss(s).attack!.angle + (turn * Math.PI) / 180;
  return { x: boss(s).x + Math.cos(a) * away - Math.sin(a) * aside, y: boss(s).y + Math.sin(a) * away + Math.cos(a) * aside };
};
const hit = (s: GameState, b = boss(s), damage = 1) => {
  s.bullets.push({ x: b.x - BOSS_RADIUS - 8, y: b.y, vx: 600, vy: 0, damage, owner: 1 });
  run(s);
};
const give = (s: GameState, i: number, kind: ItemKind) => {
  const n = theWorld()!.items.findIndex((it) => it.kind === kind);
  s.taken = [...s.taken, n];
  member(s, i).items = [...member(s, i).items, n];
};
const turretAt = (p: Vec) => ({ x: p.x, y: p.y, hp: TURRET_HP, owner: 1, cooldownTicks: 9999, bossTouchTicks: 0 });

describe('Laser boss', () => {
  it('marks for a second, fires for half a second, and marks again 4 seconds after the first time', () => {
    const s = fight('laser-boss', [300, 1100]);
    const from = { x: boss(s).x, y: boss(s).y };
    run(s, {}, 59);
    expect(lasersOn(boss(s))).toBe(false);
    run(s);
    expect(lasersOn(boss(s))).toBe(true);
    run(s, {}, LASER_FIRE_TICKS - 1);
    expect(boss(s)).toMatchObject(from);
    run(s);
    expect(boss(s).attack).toBeNull();
    run(s, {}, 240 - 91);
    expect(boss(s).attack).toBeNull();
    expect(boss(s).x).toBeLessThan(from.x);
    run(s);
    expect(boss(s).attack).toBeTruthy();
    expect(s.bossShots).toEqual([]);
  });

  it.each([0, 30, -30])('costs exactly one life in the strip turned by %i degrees, and none next to it', (turn) => {
    const s = fight('laser-boss', [300, 1100]);
    put(s, 0, along(s, 250, turn));
    run(s, {}, 59);
    expect(member(s, 0).lives).toBe(2);
    run(s, {}, 40);
    expect(member(s, 0).lives).toBe(1);
    expect(s.bosses).toHaveLength(1);

    const beside = fight('laser-boss', [300, 1100]);
    put(beside, 0, along(beside, 250, turn, Math.sign(turn || 1) * (LASER_HALF_WIDTH + PLAYER_RADIUS + 1)));
    run(beside, {}, 95);
    expect(member(beside, 0).lives).toBe(2);
  });

  it('costs one life where two lasers meet', () => {
    const s = fight('laser-boss', [300, 1100]);
    const p = along(s, 105, 15);
    expect(strips(s).filter((strip) => inStrips([strip], p))).toHaveLength(2);
    put(s, 0, p);
    boss(s).attack!.ticks = LASER_FIRE_TICKS + 1;
    run(s, {}, 20);
    expect(member(s, 0).lives).toBe(1);
  });

  it('takes 5 health from a turret, and none from one next to a strip', () => {
    const s = fight('laser-boss', [300, 1100]);
    s.turrets = [turretAt(along(s, 250)), turretAt(along(s, 250, 0, -50))];
    run(s, {}, 100);
    expect(s.turrets.map((t) => t.hp)).toEqual([15, 20]);
  });

  it('is not blocked at once by a wall whose corner it touches', () => {
    const s = fight('laser-boss', [300, 1100], wall(1300, 300, 100, 200));
    Object.assign(boss(s), at(1300 - 29, 500 + 29));
    for (const { from, to } of strips(s)) expect(Math.hypot(to.x - from.x, to.y - from.y)).toBeGreaterThan(300);
  });
});

describe('Laser warning', () => {
  it('stays where it was marked, whatever the players do', () => {
    const s = fight('laser-boss', [900, 640]);
    const marked = strips(s);
    for (let t = 0; t < 89; t++) {
      put(s, 0, { x: boss(s).x + 300 * Math.cos(Math.PI + t / 60), y: boss(s).y + 300 * Math.sin(Math.PI + t / 60) });
      member(s, 0).invulnerableTicks = 9;
      run(s);
      expect(strips(s)).toEqual(marked);
    }
  });

  it('ends at a pillar, and does not reach a player behind it', () => {
    const s = fight('laser-boss', [700, 640], wall(750, 590, 100, 100));
    boss(s).attack!.angle = Math.PI;
    run(s, {}, 90);
    expect(member(s, 0).lives).toBe(2);
    expect(inStrips(laserStrips({ ...boss(s), attack: { ticks: 1, angle: Math.PI } }, arena(), [], 3), at(700, 640))).toBe(true);
  });

  it('hurts exactly where the strips are, in 600 places', () => {
    const s = fight('laser-boss', [300, 1100], wall(900, 300, 100, 100), wall(900, 800, 20, 300), wall(500, 500, 100, 100));
    const from = strips(s);
    let inside = 0;
    for (let i = 0; i < 600; i++) {
      const p = at(20 + ((i * 337) % 1880), 20 + ((i * 211) % 1240));
      if (Math.hypot(p.x - boss(s).x, p.y - boss(s).y) < BOSS_RADIUS + PLAYER_RADIUS) continue;
      boss(s).attack!.ticks = LASER_FIRE_TICKS;
      boss(s).shotTicks = 999;
      Object.assign(put(s, 0, p), { lives: 2, arrivedOn: 'arena/T1' });
      run(s);
      const touches = from.some(({ from: a, to: b }) => {
        const [dx, dy] = [b.x - a.x, b.y - a.y];
        const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
        return Math.hypot(a.x + dx * t - p.x, a.y + dy * t - p.y) < 44;
      });
      expect(member(s, 0).lives, JSON.stringify(p)).toBe(touches ? 1 : 2);
      if (touches) inside++;
    }
    expect(inside).toBeGreaterThan(30);
  });
});

/** Up to the tick a ring begins. */
const wave = (p: [number, number], ...more: TestObject[]) => {
  const s = fight('wave-boss', p, ...more);
  run(s, {}, 59);
  expect(s.waves).toEqual([]);
  run(s);
  expect(s.waves).toHaveLength(1);
  expect(s.waves[0]!.radius).toBe(BOSS_RADIUS);
  expect(Math.hypot(s.waves[0]!.x - boss(s).x, s.waves[0]!.y - boss(s).y)).toBeLessThan(1);
  return s;
};

describe('Wave boss', () => {
  it('stands still for a second, then sends a ring at 160 units a second, and charges again after 5 seconds', () => {
    const s = wave([300, 1100]);
    run(s, {}, 60);
    expect(s.waves[0]!.radius).toBeCloseTo(BOSS_RADIUS + 160, 6);
    run(s, {}, 300 - 60 - 61);
    expect(boss(s).attack).toBeNull();
    run(s);
    expect(boss(s).attack).toBeTruthy();
    // It passes the farthest corner before it is gone.
    const corner = Math.hypot(boss(s).x - arena().x, 640);
    let furthest = 0;
    const [first] = s.waves;
    for (let t = 0; t < 700 && s.waves.includes(first!); t++) {
      member(s, 0).invulnerableTicks = 9;
      furthest = first!.radius;
      run(s);
    }
    expect(furthest).toBeGreaterThan(corner - 200);
    expect(s.waves).not.toContain(first);
  });

  it('costs a player in the open one life, also one who walks through it, and a turret 5 health', () => {
    const s = wave([900, 640]);
    s.turrets = [turretAt(at(1200, 900)), turretAt(at(130, 1240))];
    run(s, {}, 180);
    expect(member(s, 0).lives).toBe(1);
    expect(s.turrets.map((t) => t.hp)).toEqual([15, 20]);
    const through = wave([700, 640]);
    run(through, { right: true }, 110);
    expect(member(through, 0).lives).toBe(1);
  });

  it('is not escaped through the teleport, and does nothing in other rooms or to other enemies', () => {
    const s = wave([200, 150], enemy('chaser', 1500, 1000));
    run(s, { left: true }, 12);
    const left = member(s, 0);
    expect(left.x).toBeGreaterThanOrEqual(at(0, 0).x);
    boss(s).shotTicks = 9999;
    for (let t = 0; t < 420; t++) run(s, { left: t % 2 === 0, right: t % 2 === 1 });
    expect(left.lives).toBe(1);
    put(s, 0, at(500, 300, 'hall'));
    run(s);
    expect(s.waves).toEqual([]);
    run(s, {}, 300);
    expect(left.lives).toBe(1);
    expect(enemiesLeft(s, theWorld()!.rooms.indexOf(arena()))).toBe(2);
  });
});

describe('Cover from a blast wave', () => {
  const cover = wall(800, 540, 20, 200);
  it('is behind a wall, seen from where the ring began', () => {
    const s = wave([780, 640], cover);
    for (let t = 0; t < 240; t++) {
      // The boss walks on: only where the ring began counts.
      Object.assign(boss(s), at(1200, 300), { shotTicks: 999 });
      run(s);
    }
    expect(member(s, 0).lives).toBe(2);
    const open = wave([780, 640], cover);
    Object.assign(open.waves[0]!, at(780, 200));
    run(open, {}, 240);
    expect(member(open, 0).lives).toBe(1);
  });

  it('is gone for someone who steps out while the ring is passing', () => {
    const s = wave([700, 640], cover);
    const [ring] = s.waves;
    while (ring!.radius < 440) run(s);
    put(s, 0, at(700, 400));
    run(s, {}, 30);
    expect(member(s, 0).lives).toBe(1);
  });

  it('hurts exactly where the ring is drawn, in 600 places', () => {
    const s = wave([300, 1100], cover, wall(1300, 300, 20, 200), wall(1400, 800, 300, 20), wall(900, 900, 100, 100));
    const w = { ...s.waves[0]! };
    const count = 7200;
    const reach = waveReach(w, arena(), s.walls, count);
    let [shown, hidden] = [0, 0];
    for (let i = 0; i < 600; i++) {
      const p = at(20 + ((i * 337) % 1880), 20 + ((i * 211) % 1240));
      const d = Math.hypot(p.x - w.x, p.y - w.y);
      if (s.walls.some((b) => distanceToRect(p, b) < PLAYER_RADIUS)) continue;
      const turn = (Math.atan2(p.y - w.y, p.x - w.x) / (2 * Math.PI) + 1) % 1;
      // Next to the edge of a shadow one direction more or less decides.
      const near = [-2, 0, 2].map((k) => reach[(Math.round(turn * count) + k + count) % count]! >= d);
      if (new Set(near).size > 1) continue;
      expect(waveHits({ ...w, radius: d }, p, s.walls), JSON.stringify(p)).toBe(near[1]);
      if (near[1]) shown++;
      else hidden++;
    }
    expect(shown).toBeGreaterThan(200);
    expect(hidden).toBeGreaterThan(50);
  });
});

describe('End of an attack', () => {
  it('the last hit takes the rings and lasers away at once', () => {
    const s = wave([900, 640]);
    run(s, {}, 60);
    boss(s).hp = 1;
    hit(s);
    expect([s.bosses, s.waves]).toEqual([[], []]);
    const before = member(s, 0).lives;
    run(s, {}, 200);
    expect(member(s, 0).lives).toBe(before);

    const laser = fight('laser-boss', [900, 640]);
    run(laser, {}, 58);
    boss(laser).hp = 1;
    hit(laser);
    run(laser, {}, 60);
    expect(member(laser, 0).lives).toBe(3);
  });

  it('the boss waits at its place without strips after everyone left, and attacks 2 seconds after waking', () => {
    const s = fight('laser-boss', [900, 640]);
    put(s, 0, at(500, 300, 'hall'));
    run(s);
    expect(boss(s)).toMatchObject({ ...at(1200, 640), attack: null, awake: false });
    run(s, {}, 600);
    put(s, 0, at(900, 640));
    run(s, {}, 119);
    expect(boss(s).attack).toBeNull();
    run(s);
    expect(boss(s).attack).toBeTruthy();
  });
});

describe('Called enemies', () => {
  const two = [appears(enemy('chaser', 300, 900), 'boss-half'), appears(enemy('shooter', 300, 1000), 'boss-half')];
  for (const kind of ['boss', 'laser-boss', 'wave-boss'] as const) {
    it(`a ${kind} calls them once it has half its health, and only once`, () => {
      rooms([enemy(kind, 1200, 640, 60), wall(100, 1200, 100, 20), ...two]);
      const s = solo();
      put(s, 0, at(900, 640));
      expect(enemiesLeft(s, 0)).toBe(1);
      boss(s).hp = 32;
      hit(s);
      expect(s.coming).toEqual([]);
      hit(s);
      expect(s.coming.map((c) => c.id)).toEqual([1, 2]);
      expect([s.enemies, s.shooters]).toEqual([[], []]);
      expect(enemiesLeft(s, 0)).toBe(3);
      put(s, 0, at(900, 300));
      member(s, 0).invulnerableTicks = 999;
      run(s, {}, 59);
      expect(s.enemies).toEqual([]);
      run(s);
      expect([s.enemies[0]!.awake, s.shooters[0]!.awake, s.coming.length]).toEqual([true, true, 0]);
      const from = { ...s.enemies[0]! };
      run(s, {}, 10);
      expect(s.enemies[0]!.y).toBeLessThan(from.y);
      s.enemies = [];
      s.shooters = [];
      put(s, 0, at(500, 300, 'hall'));
      run(s, {}, 100);
      put(s, 0, at(900, 640));
      hit(s);
      run(s, {}, 100);
      expect(enemiesLeft(s, 0)).toBe(1);
    });
  }

  it('come too when a plain boss is defeated with one hit, and keep the door for a cleared room shut', () => {
    rooms([enemy('boss', 1200, 640, 2), clearedDoor(1700, 0, 20, 1280), ...two]);
    const s = solo();
    put(s, 0, at(900, 640));
    hit(s, boss(s), 2);
    expect(s.bosses).toEqual([]);
    expect(s.opened).toEqual([]);
    run(s, {}, 60);
    expect(s.opened).toEqual([]);
    expect(enemiesLeft(s, 0)).toBe(2);
    s.enemies = [];
    s.shooters = [];
    run(s);
    expect(s.opened).toEqual([0]);
  });

  it('wait at their places after everyone has left', () => {
    rooms([enemy('laser-boss', 1200, 640, 60), ...two]);
    const s = solo();
    put(s, 0, at(900, 640));
    boss(s).hp = 31;
    hit(s);
    put(s, 0, at(500, 300, 'hall'));
    run(s);
    expect(s.enemies).toMatchObject([{ ...at(300, 900), awake: false }]);
    expect(s.coming).toEqual([]);
  });
});

describe('A life for everyone', () => {
  it('who is alive gets one, in any room, and nobody for the other kind of boss', () => {
    rooms([enemy('laser-boss', 1200, 640, 1)], [enemy('boss', 600, 300, 1), item('heart', 700, 100)]);
    const s = group('Ana', 'Ben', 'Cy');
    put(s, 0, at(900, 640)).lives = 1;
    put(s, 1, at(400, 500, 'hall'));
    Object.assign(put(s, 2, at(300, 900)), { lives: 0, out: true });
    hit(s, s.bosses.find((b) => b.x < at(1920, 0).x)!);
    expect(s.players.map((m) => m.lives)).toEqual([2, 3, 0]);
    hit(s);
    expect(s.bosses).toEqual([]);
    expect(s.players.map((m) => m.lives)).toEqual([2, 3, 0]);
    // Ana's lost life is still missing; Cy was dead and got none.
    expect(s.players.map((m) => m.fullLives)).toEqual([3, 3, 2]);
    give(s, 0, 'heart');
    put(s, 0, { x: member(s, 2).x, y: member(s, 2).y });
    run(s);
    expect(member(s, 2)).toMatchObject({ lives: 2, out: false });
    // Everything starts anew with the adventure.
    s.phase = 'lost';
    run(s, {}, 40);
    run(s, { reset: true });
    expect(s.players.map((m) => [m.lives, m.fullLives])).toEqual([[2, 2], [2, 2], [2, 2]]);
    expect(s.bosses).toHaveLength(2);
  });
});

describe('A heart in a boss fight, alone', () => {
  it.each(['laser', 'ring', 'boss', 'chaser'])('brings them back after a %s, and the fight goes on', (by) => {
    const s = fight(by === 'ring' ? 'wave-boss' : 'laser-boss', [300, 1100], item('heart', 300, 300), enemy('chaser', 300, 500));
    const m = member(s, 0);
    give(s, 0, 'heart');
    Object.assign(m, { lives: 1, invulnerableTicks: 0 });
    boss(s).hp = 24;
    const beside = by === 'laser' ? along(s, 300) : { x: boss(s).x - 300, y: boss(s).y };
    if (by === 'laser' || by === 'ring') put(s, 0, beside);
    for (let t = 0; t < 400 && m.savedTick === null; t++) {
      if (by === 'boss') put(s, 0, boss(s));
      if (by === 'chaser') put(s, 0, s.enemies[0]!);
      run(s);
    }
    expect(m).toMatchObject({ out: false, lives: 1, invulnerableTicks: 120, items: [] });
    expect([s.phase, boss(s).hp, s.dropped]).toEqual(['playing', 24, []]);
    const out = theWorld()!.teleports.find((t) => t.key.startsWith('arena/'))!;
    expect(isClosed(s, out)).toBe(true);
    run(s, {}, 60);
    expect([s.phase, s.bosses.length]).toEqual(['playing', 1]);
  });
});

describe('What a boss leaves behind', () => {
  it('is not there before, and then goes to whoever stands there', () => {
    rooms([enemy('laser-boss', 1200, 640, 2), appears(item('key', 500, 900, 'K'), 'boss-defeated'), item('speed', 700, 900)]);
    const s = solo();
    put(s, 0, at(500, 900));
    run(s, {}, 5);
    expect(member(s, 0).items).toEqual([]);
    expect(itemsOnGround(s).map((g) => itemOf(g.item)!.kind)).toEqual(['speed']);
    hit(s, boss(s), 2);
    expect(itemsOnGround(s).map((g) => itemOf(g.item)!.kind)).toEqual(['key', 'speed']);
    run(s);
    expect(member(s, 0).items.map((i) => itemOf(i)!.name)).toEqual(['K']);
  });
});

describe('Piercing power', () => {
  const setup = () => rooms([enemy('chaser', 1000, 640, 2), enemy('boss', 1500, 200, 60)], [item('piercing', 500, 300)]);
  const shoot = (s: GameState, i: number) => {
    for (let t = 0; t < 60; t++) step(s, s.players.map((_, k) => input(k === i && t === 0 ? { fire: true, aimDir: { x: 1, y: 0 } } : {})));
  };
  it('defeats a chaser with 2 hits at once, only for the one who has it', () => {
    setup();
    const s = group('Ana', 'Ben');
    give(s, 0, 'piercing');
    useGear(member(s, 0), ['fit']);
    put(s, 0, at(500, 640));
    put(s, 1, at(500, 300));
    shoot(s, 0);
    expect(s.enemies).toEqual([]);
    const other = group('Ana', 'Ben');
    give(other, 0, 'piercing');
    put(other, 1, at(500, 640));
    shoot(other, 1);
    expect(other.enemies.map((e) => e.tier)).toEqual([1]);
  });

  it('does nothing for the bullets of turrets', () => {
    setup();
    const s = group('Ana');
    give(s, 0, 'piercing');
    useGear(member(s, 0), ['fit']);
    put(s, 0, at(500, 1100));
    s.turrets = [{ ...turretAt(at(800, 640)), cooldownTicks: 0 }];
    Object.assign(s.enemies[0]!, { awake: true });
    for (let t = 0; t < 30 && s.bullets.length === 0; t++) run(s);
    expect(s.bullets.map((b) => b.damage)).toEqual([1]);
  });

  it('adds to Survival\'s Piercing and works for cannons', () => {
    setup();
    const s = solo(progressOf({ pierceLevel: 3, cannons: [180], cannonSpeedLevel: 4 }));
    give(s, 0, 'piercing');
    useGear(member(s, 0), ['fit']);
    put(s, 0, at(900, 200));
    step(s, input({ fire: true, aimDir: { x: 1, y: 0 } }));
    expect(s.bullets.map((b) => b.damage)).toEqual([3, 2]);
    run(s, {}, 70);
    expect(boss(s).hp).toBe(57);
  });
});

describe('Shield power', () => {
  const shot = (s: GameState, i = 0) => {
    s.shooterShots.push({ x: member(s, i).x, y: member(s, i).y, vx: 0.001, vy: 0 });
    run(s);
  };
  it('takes a hit, is back after 30 seconds, and lets a second hit through before', () => {
    rooms([], [item('shield', 500, 300)]);
    const s = solo();
    give(s, 0, 'shield');
    put(s, 0, at(600, 600));
    run(s);
    expect(member(s, 0).shielded).toBe(true);
    shot(s);
    expect(member(s, 0)).toMatchObject({ lives: 2, shielded: false, invulnerableTicks: 60 });
    run(s, {}, 599);
    shot(s);
    expect(member(s, 0).lives).toBe(1);
    run(s, {}, 1800 - 601);
    expect(member(s, 0).shielded).toBe(false);
    run(s);
    expect(member(s, 0).shielded).toBe(true);
    member(s, 0).invulnerableTicks = 0;
    shot(s);
    expect(member(s, 0)).toMatchObject({ lives: 1, shielded: false });
  });

  it('takes a laser and a wave too, and powers stay with the dead but not with who leaves', () => {
    rooms([], [item('shield', 500, 300), item('piercing', 600, 300), item('key', 700, 300, 'K')]);
    const s = group('Ana', 'Ben');
    for (const kind of ['shield', 'piercing', 'key'] as const) give(s, 1, kind);
    put(s, 1, at(600, 600));
    Object.assign(member(s, 1), { lives: 1, shielded: false, shieldTicks: 500 });
    shot(s, 1);
    expect(member(s, 1).out).toBe(true);
    expect(member(s, 1).items.map((i) => itemOf(i)!.kind)).toEqual(['shield', 'piercing', 'key']);
    expect(itemsOnGround(s)).toEqual([]);
    // Whoever leaves has to leave the key.
    removeMember(s, 2);
    expect(itemsOnGround(s)).toHaveLength(1);
    expect(addMember(s, 'Ben')).toMatchObject({ items: [], shielded: false, shieldTicks: 0 });

    const laser = fight('laser-boss', [900, 640], item('shield', 300, 300));
    give(laser, 0, 'shield');
    run(laser, {}, 95);
    expect(member(laser, 0)).toMatchObject({ lives: 2, shielded: false });
    const ring = wave([900, 640], item('shield', 300, 300));
    give(ring, 0, 'shield');
    run(ring, {}, 150);
    expect(member(ring, 0)).toMatchObject({ lives: 2, shielded: false });
  });
});

it('each kingdom boss of the sample world has the key to a weapon, and none is needed for the main boss', () => {
  type Obj = { properties?: { name: string; value: unknown }[] };
  const files = import.meta.glob<string>('../../world/*.tmj', { query: '?raw', import: 'default', eager: true });
  const without = (kind: string) =>
    Object.fromEntries(
      Object.entries(files).map(([path, text]) => {
        const data = JSON.parse(text) as { layers: { objects?: Obj[] }[] };
        const isIt = (o: Obj) => o.properties?.some((q) => q.value === kind);
        for (const l of data.layers) if (l.objects?.some(isIt)) l.objects = l.objects.filter((o) => !isIt(o) && !o.properties?.some((q) => q.name === 'appears'));
        return [path.replace(/^.*\/|\.tmj$/g, ''), JSON.stringify(data)];
      }),
    );
  for (const [kind, key, weapon] of [['laser-boss', 'Laser key', 'laser-bot'], ['wave-boss', 'Blast key', 'blast-wave'], ['charge-boss', 'Grass key', 'ring-cannon']] as const) {
    useRooms(without(kind));
    expect(worldMistakes().join('\n')).toContain(key);
    expect(worldMistakes().join('\n')).toContain(`nobody can reach the ${weapon}`);
    expect(worldMistakes().join('\n')).not.toContain('throne');
  }
});

it.each(['wave-boss', 'main-boss'])('the sample world has a wall to reach in time from every free place around the %s', (kind) => {
  useRooms(null);
  const world = theWorld()!;
  const place = world.enemies.find((e) => e.kind === kind)!;
  const room = world.rooms[place.room]!;
  const cell = 20;
  const cols = room.w / cell;
  const rows = room.h / cell;
  const middle = (i: number): Vec => ({ x: room.x + ((i % cols) + 0.5) * cell, y: (Math.floor(i / cols) + 0.5) * cell });
  const cells = Array.from({ length: cols * rows }, (_, i) => middle(i));
  const free = cells.map((p) => p.x - room.x >= 14 && room.x + room.w - p.x >= 14 && p.y >= 14 && room.h - p.y >= 14 && room.walls.every((w) => distanceToRect(p, w) >= PLAYER_RADIUS));
  const covered = cells.map((p) => wallHitT(room.walls, place, p, 0) !== Infinity);
  // Half a second to react, then the 1 second of warning is running out; 4 units per tick.
  const radiusAt = (t: number) => (t <= 60 ? 0 : BOSS_RADIUS + ((t - 60) * 160) / 60);
  const bad: string[] = [];
  cells.forEach((from, i) => {
    if (!free[i] || Math.hypot(from.x - place.x, from.y - place.y) < 100) return;
    const arrive = new Map([[i, 30]]);
    const todo: [number, number][] = [[i, 30]];
    for (let k = 0; k < todo.length; k++) {
      const [c, t] = todo[k]!;
      if (covered[c]) return;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const n = c + dx + dy * cols;
        const when = t + cell / 4;
        if (!free[n] || (dx !== 0 && Math.floor(n / cols) !== Math.floor(c / cols)) || arrive.has(n)) continue;
        const p = cells[n]!;
        if (!covered[n] && radiusAt(when) > Math.hypot(p.x - place.x, p.y - place.y) - PLAYER_RADIUS) continue;
        arrive.set(n, when);
        todo.push([n, when]);
      }
    }
    bad.push(`${from.x - room.x},${from.y}`);
  });
  expect(bad).toEqual([]);
});

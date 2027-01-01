import { afterAll, afterEach, describe, expect, it } from 'vitest';
import { TURRET_HP } from '../game/constants';
import { addMember, removeMember, returnMember } from '../game/group';
import { cameraOf, viewOf } from '../game/maps';
import { step } from '../game/step';
import { input, member, progressOf } from '../game/testUtils';
import type { GameState, InputState, Member, Vec } from '../game/types';
import { distanceToRect } from '../game/walls';
import { createAdventure, exitLine, roomTitle } from './adventure';
import { countOf, itemOf } from './carried';
import { clearedDoorHint, enemiesLeft, placeFoe } from './enemies';
import { itemsOnGround } from './items';
import { isDead, needsHeart } from './lives';
import type { ItemKind } from './room';
import { appears, clearedDoor, door, enemy, exit, item, roomFile, start, teleport, type TestObject, wall } from './testRooms';
import { theWorld, useRooms, worldMistakes } from './theWorld';

/**
 * A world to fight in: `hall` (1920 × 1280, start at (150, 1150), T1 at (150, 150) to the den, exit at (1800, 1180))
 * with the given things, and `den` (1920 × 640, T1 at (150, 320)) with others.
 */
function rooms(hall: TestObject[], den: TestObject[] = []): void {
  useRooms({
    den: roomFile(1920, 640, [teleport('T1', 150, 320, 'hall/T1'), ...den], {}, 'The Den'),
    hall: roomFile(1920, 1280, [start(150, 1150), exit(1800, 1180), teleport('T1', 150, 150, 'den/T1'), ...hall], {}, 'The Hall'),
  });
  expect(worldMistakes()).toEqual([]);
}
afterEach(() => useRooms(null));
afterAll(() => useRooms(null));

const at = (x: number, y: number, id = 'hall'): Vec => ({ x: theWorld()!.rooms.find((r) => r.id === id)!.x + x, y });
const put = (s: GameState, i: number, p: Vec): Member => Object.assign(member(s, i), { x: p.x, y: p.y });
/** Out of the way of any safety after arriving. */
const ready = (s: GameState): GameState => {
  for (const m of s.players) m.invulnerableTicks = 0;
  return s;
};
const solo = (): GameState => ready(createAdventure(1));
const group = (...names: string[]): GameState => {
  const s = createAdventure(1, undefined, 'group');
  for (const n of names) addMember(s, n);
  return ready(s);
};
const run = (s: GameState, keys: Partial<InputState> = {}, ticks = 1) => {
  for (let t = 0; t < ticks; t++) step(s, input(keys));
};
const give = (s: GameState, i: number, kind: ItemKind, n = 1) => {
  const picked = theWorld()!.items.flatMap((it, k) => (it.kind === kind && !s.taken.includes(k) ? [k] : [])).slice(0, n);
  expect(picked).toHaveLength(n);
  s.taken = [...s.taken, ...picked];
  member(s, i).items.push(...picked);
};
const far = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);
const spot = (p: Vec) => ({ x: p.x, y: p.y });
const shootAt = (s: GameState, from: Vec, to: Vec) => {
  const d = far(from, to);
  s.bullets.push({ x: from.x, y: from.y, vx: ((to.x - from.x) / d) * 600, vy: ((to.y - from.y) / d) * 600, damage: 1, owner: 1 });
};

describe('Kinds of enemies', () => {
  it('has those that were placed, the same for one player and for four', () => {
    rooms([enemy('chaser', 900, 300, 3), enemy('chaser', 900, 400), enemy('shooter', 900, 500, 2), enemy('shooter', 900, 600), enemy('boss', 1200, 600, 80)]);
    for (const s of [solo(), group('Ana', 'Ben', 'Cy', 'Dee')]) {
      expect(s.enemies.map((e) => e.tier)).toEqual([3, 1]);
      expect(s.shooters.map((e) => e.hp)).toEqual([2, 1]);
      expect(s.bosses[0]).toMatchObject({ hp: 80, maxHp: 80 });
    }
  });

  it('a chaser with 3 hits loses one of them to a normal bullet', () => {
    rooms([enemy('chaser', 900, 300, 3)]);
    const s = solo();
    shootAt(s, at(880, 300), at(900, 300));
    run(s, {}, 2);
    expect(s.enemies.map((e) => e.tier)).toEqual([2]);
  });

  it.each([['chaser', 120], ['shooter', 72], ['boss', 45]])('a %s moves %i units a second', (kind, speed) => {
    rooms([enemy(kind, 900, 640)]);
    const s = solo();
    put(s, 0, at(520, 640));
    const foe = () => s.enemies[0] ?? s.shooters[0] ?? s.bosses[0]!;
    run(s);
    const from = spot(foe());
    run(s, {}, 60);
    expect(far(from, foe())).toBeCloseTo(speed, 5);
  });

  it('shooters fire 1 to 3 seconds after they wake, and the boss after 2', () => {
    rooms([...[0, 1, 2, 3, 4].map((i) => enemy('shooter', 900, 200 + i * 60, 4))], [enemy('boss', 900, 320)]);
    const s = solo();
    put(s, 0, at(600, 320));
    const fired: number[] = [];
    let before = 0;
    for (let t = 1; t <= 190; t++) {
      member(s, 0).invulnerableTicks = 100;
      run(s);
      for (; before < s.shooterShots.length; before++) fired.push(t);
      before = s.shooterShots.length;
    }
    expect(fired.length).toBeGreaterThanOrEqual(5);
    for (const t of fired) expect(t).toBeGreaterThanOrEqual(60);
    expect(new Set(fired.slice(0, 5)).size).toBe(5);

    const b = solo();
    put(b, 0, at(600, 320, 'den'));
    run(b, {}, 119);
    expect(b.bossShots).toHaveLength(0);
    run(b, {}, 1);
    expect(b.bossShots).toHaveLength(3);
  });
});

describe('Enemies wait until they notice someone', () => {
  it('a chaser starts to run at a player 390 units away, and not at 410', () => {
    rooms([enemy('chaser', 900, 640)]);
    const s = solo();
    put(s, 0, at(490, 640));
    run(s, {}, 30);
    expect(s.enemies[0]).toMatchObject({ ...at(900, 640), awake: false });
    put(s, 0, at(510, 640));
    run(s, {}, 30);
    expect(s.enemies[0]!.x).toBeLessThan(at(850, 0).x);
  });

  it('stays while a wall or closed door is between them', () => {
    for (const between of [wall(840, 0, 20, 900), door(840, 0, 20, 900, 'K')]) {
      rooms([enemy('chaser', 900, 640), between, item('key', 300, 600, 'K')]);
      const s = solo();
      put(s, 0, at(800, 640));
      run(s, {}, 60);
      expect(s.enemies[0]).toMatchObject({ ...at(900, 640), awake: false });
    }
  });

  it('wakes when it is shot from 700 units away, whatever it is', () => {
    for (const kind of ['chaser', 'shooter', 'boss']) {
      rooms([enemy(kind, 900, 640, 4)]);
      const s = solo();
      put(s, 0, at(200, 640));
      shootAt(s, at(300, 640), at(900, 640));
      run(s, {}, 120);
      const foe = s.enemies[0] ?? s.shooters[0] ?? s.bosses[0]!;
      expect(foe.awake, kind).toBe(true);
      expect(foe.x, kind).toBeLessThan(at(890, 0).x);
    }
  });

  it('goes round walls for a player, and for the nearest one', () => {
    rooms([enemy('chaser', 900, 300), wall(700, 100, 20, 500)]);
    const s = group('Ana', 'Ben');
    put(s, 0, at(500, 300));
    put(s, 1, at(1800, 700));
    s.enemies[0]!.awake = true;
    let closest = Infinity;
    for (let t = 0; t < 60 * 10 && s.enemies.length > 0; t++) {
      run(s);
      const [e] = s.enemies;
      if (!e) break;
      closest = Math.min(closest, far(e, member(s, 0)));
      for (const w of s.walls) expect(distanceToRect(e, w)).toBeGreaterThan(12 - 1e-6);
    }
    expect(s.enemies).toHaveLength(0);
    expect(closest).toBeLessThan(40);
    expect(member(s, 0).lives).toBe(1);
  });
});

describe('Enemies stay in their room', () => {
  it('does not follow through a teleport', () => {
    rooms([enemy('chaser', 400, 250)]);
    const s = solo();
    put(s, 0, at(200, 200));
    run(s, {}, 20);
    expect(s.enemies[0]!.awake).toBe(true);
    put(s, 0, at(150, 150));
    run(s);
    expect(roomTitle(member(s, 0))).toBe('The Den');
    run(s, {}, 300);
    expect(roomTitle(s.enemies[0]!)).toBe('The Hall');
  });

  it('waits behind a closed door, and comes through it once it is open', () => {
    rooms([enemy('chaser', 1200, 640), door(900, 0, 20, 1280, 'K'), item('key', 400, 300, 'K')]);
    const s = solo();
    put(s, 0, at(600, 640));
    s.enemies[0]!.awake = true;
    run(s, {}, 120);
    expect(spot(s.enemies[0]!)).toEqual(at(1200, 640));
    give(s, 0, 'key');
    put(s, 0, at(884, 640));
    run(s);
    expect(s.opened).toEqual([0]);
    put(s, 0, at(600, 640));
    run(s, {}, 200);
    expect(s.enemies[0]!.x).toBeLessThan(at(900, 0).x);
  });

  it('shots end at walls and at the edges of the room', () => {
    rooms([enemy('shooter', 1800, 640), wall(300, 900, 400, 20)]);
    const s = solo();
    put(s, 0, at(400, 640));
    s.shooters[0]!.shotTicks = 9999;
    const right = at(1920, 0).x;
    s.shooterShots.push({ ...at(1880, 300), vx: 150, vy: 0 }, { ...at(500, 880), vx: 0, vy: 150 });
    s.bossShots.push({ ...at(1880, 500), vx: 200, vy: 0 }, { ...at(600, 880), vx: 0, vy: 200 });
    for (let t = 0; t < 60; t++) {
      run(s);
      for (const shot of [...s.shooterShots, ...s.bossShots]) expect(shot.x).toBeLessThanOrEqual(right);
      for (const shot of [...s.shooterShots, ...s.bossShots]) expect(shot.y).toBeLessThanOrEqual(900);
    }
    expect([...s.shooterShots, ...s.bossShots]).toHaveLength(0);
  });

  it('never leaves the room or enters a wall, wherever the player goes', () => {
    rooms([
      ...[0, 1, 2, 3].flatMap((i) => [enemy('chaser', 700 + i * 90, 300, i + 1), enemy('shooter', 700 + i * 90, 900, 4)]), enemy('boss', 1500, 700, 500),
      wall(600, 0, 20, 500), wall(1100, 400, 20, 880), wall(1300, 200, 400, 20),
    ]);
    const s = solo();
    const hall = theWorld()!.rooms.find((r) => r.id === 'hall')!;
    for (const foe of [...s.enemies, ...s.shooters, s.bosses[0]!]) foe.awake = true;
    const stops = [at(400, 100), at(30, 1000), at(1000, 1250), at(1890, 30), at(1700, 1250), at(650, 20)];
    for (let t = 0; t < 60 * 30; t++) {
      if (t % 300 === 0) put(s, 0, stops[t / 300]!);
      member(s, 0).invulnerableTicks = 100;
      run(s);
      for (const [r, foe] of [...s.enemies.map((e) => [10 + 2 * e.tier, e] as const), ...s.shooters.map((e) => [14, e] as const), [40, s.bosses[0]!] as const]) {
        expect(foe.x).toBeGreaterThan(hall.x + r - 0.01);
        expect(foe.x).toBeLessThan(hall.x + hall.w - r + 0.01);
        expect(foe.y).toBeGreaterThan(r - 0.01);
        expect(foe.y).toBeLessThan(hall.h - r + 0.01);
        for (const w of s.walls) expect(distanceToRect(foe, w)).toBeGreaterThan(r - 0.01);
      }
    }
  });
});

describe('Rooms without players', () => {
  it('has a chaser back at its place, waiting, after the only player left', () => {
    rooms([enemy('chaser', 400, 250)]);
    const s = solo();
    put(s, 0, at(200, 200));
    run(s, {}, 60);
    expect(spot(s.enemies[0]!)).not.toEqual(at(400, 250));
    put(s, 0, at(600, 320, 'den'));
    run(s);
    expect(s.enemies[0]).toMatchObject({ ...at(400, 250), awake: false });
    run(s, {}, 600);
    put(s, 0, at(1500, 900));
    run(s);
    expect(s.enemies[0]).toMatchObject({ ...at(400, 250), awake: false });
  });

  it('keeps the hits a boss has taken, and drops the shots', () => {
    rooms([], [enemy('boss', 900, 320)]);
    const s = solo();
    put(s, 0, at(600, 320, 'den'));
    s.bosses[0]!.hp = 30;
    run(s, {}, 120);
    expect(s.bossShots).toHaveLength(3);
    put(s, 0, at(600, 600));
    run(s);
    expect(s.bossShots).toHaveLength(0);
    put(s, 0, at(1800, 320, 'den'));
    run(s);
    expect(s.bosses[0]).toMatchObject({ ...at(900, 320, 'den'), hp: 30, maxHp: 50, awake: false });
  });

  it('goes on while a teammate is still there', () => {
    rooms([enemy('chaser', 400, 250)]);
    const s = group('Ana', 'Ben');
    put(s, 0, at(200, 200));
    put(s, 1, at(150, 700));
    run(s, {}, 30);
    put(s, 0, at(600, 320, 'den'));
    run(s, {}, 30);
    expect(s.enemies[0]!.awake).toBe(true);
    expect(s.enemies[0]!.y).toBeGreaterThan(250);
  });
});

describe('Defeated enemies stay defeated', () => {
  it('is gone until the adventure starts again', () => {
    rooms([enemy('chaser', 900, 300, 2), enemy('shooter', 900, 500), enemy('boss', 1300, 600, 2)]);
    const s = solo();
    put(s, 0, at(150, 700));
    s.enemies[0]!.tier = 1;
    s.bosses[0]!.hp = 1;
    for (const y of [300, 500]) shootAt(s, at(880, y), at(900, y));
    shootAt(s, at(1250, 600), at(1300, 600));
    run(s, {}, 3);
    expect([s.enemies.length, s.shooters.length, s.bosses]).toEqual([0, 0, []]);
    put(s, 0, at(600, 320, 'den'));
    run(s, {}, 600);
    put(s, 0, at(150, 700));
    run(s, {}, 10);
    expect(enemiesLeft(s, 1)).toBe(0);
    put(s, 0, at(1800, 1180));
    run(s);
    expect(s.phase).toBe('complete');
    run(s, {}, 40);
    run(s, { action: true });
    expect(s.phase).toBe('playing');
    expect(s.enemies).toMatchObject([{ ...at(900, 300), tier: 2, awake: false }]);
    expect(s.shooters).toHaveLength(1);
    expect(s.bosses[0]).toMatchObject({ hp: 2, maxHp: 2 });
  });
});

describe('Nothing to earn', () => {
  it('gives no score, coins or life for 100 kills, and no end of a wave for a boss', () => {
    rooms([enemy('boss', 1300, 600, 1), ...Array.from({ length: 100 }, (_, i) => appears(enemy('chaser', 500 + (i % 20) * 30, 200 + Math.floor(i / 20) * 30), 'boss-half'))]);
    const s = ready(createAdventure(1, progressOf({ coins: 900 })));
    for (const [id, e] of theWorld()!.enemies.entries()) if (e.appears) placeFoe(s, theWorld()!, id, false);
    s.bosses[0]!.called = true;
    put(s, 0, at(150, 900));
    for (const e of [...s.enemies, s.bosses[0]!]) shootAt(s, { x: e.x - 5, y: e.y }, e);
    run(s, {}, 2);
    expect(enemiesLeft(s, 1)).toBe(0);
    expect(s).toMatchObject({ score: 0, bossBonus: 0, wave: 1, waveTicks: 0, teleportTo: null, progressRevision: 0 });
    expect(s.progress.coins).toBe(900);
    expect(member(s, 0)).toMatchObject({ lives: 2, killsTowardLife: 0 });
  });
});

describe('Two lives', () => {
  it('a touch costs one, removes the chaser and keeps the player safe for 2 seconds', () => {
    rooms([enemy('chaser', 900, 640), enemy('chaser', 1500, 300)]);
    const s = solo();
    expect(member(s, 0).lives).toBe(2);
    put(s, 0, at(890, 640));
    run(s);
    expect(member(s, 0).lives).toBe(1);
    expect(s.enemies).toHaveLength(1);
    run(s, {}, 60);
    s.shooterShots.push({ ...at(890, 640), vx: 0.001, vy: 0 });
    run(s);
    expect(member(s, 0).lives).toBe(1);
    run(s, {}, 57);
    expect(s.phase).toBe('playing');
    run(s, {}, 5);
    expect(s.phase).toBe('lost');
  });

  it('leaves the boss standing', () => {
    rooms([enemy('boss', 900, 640)]);
    const s = solo();
    put(s, 0, at(880, 640));
    run(s);
    expect(member(s, 0).lives).toBe(1);
    expect(s.bosses[0]!.hp).toBe(50);
  });

  it('are two whatever the Extra Life level', () => {
    rooms([]);
    expect(member(createAdventure(1, progressOf({ lifeLevel: 3 })), 0).lives).toBe(2);
  });
});

describe('Safe arrival', () => {
  it('keeps whoever comes through a teleport safe for a second, and whoever starts or joins', () => {
    rooms([], [enemy('chaser', 400, 320, 4)]);
    const s = group('Ana', 'Ben');
    put(s, 0, at(1500, 320, 'den'));
    put(s, 1, at(150, 150));
    run(s);
    expect(roomTitle(member(s, 1))).toBe('The Den');
    const e = s.enemies[0]!;
    for (let t = 0; t < 58; t++) {
      Object.assign(e, spot(member(s, 1)));
      run(s);
    }
    expect(member(s, 1).lives).toBe(2);
    run(s, {}, 3);
    expect(member(s, 1).lives).toBe(1);
    expect(addMember(s, 'Cy')!.invulnerableTicks).toBe(60);
    expect(member(createAdventure(1), 0).invulnerableTicks).toBe(60);
  });
});

describe('Full number of lives', () => {
  const now = (s: GameState, i: number) => [member(s, i).lives, member(s, i).fullLives];

  it('is two at first, and stays through hits, death and being brought back', () => {
    rooms([item('heart', 800, 100)]);
    const s = group('Ana', 'Ben');
    expect([now(s, 0), now(s, 1)]).toEqual([[2, 2], [2, 2]]);
    Object.assign(put(s, 1, at(900, 900)), { lives: 4, fullLives: 4 });
    for (let i = 0; i < 2; i++) {
      member(s, 1).invulnerableTicks = 0;
      s.shooterShots.push({ ...at(900, 900), vx: 0.001, vy: 0 });
      run(s);
    }
    expect(now(s, 1)).toEqual([2, 4]);
    kill(s, 1);
    expect(now(s, 1)).toEqual([0, 4]);
    give(s, 0, 'heart');
    put(s, 0, at(900, 900));
    run(s);
    expect(now(s, 1)).toEqual([2, 4]);
  });

  it('is two again after starting again, and for someone new', () => {
    rooms([]);
    const s = group('Ana', 'Ben');
    for (const i of [0, 1]) Object.assign(member(s, i), { lives: 3, fullLives: 6 });
    removeMember(s, 2);
    addMember(s, 'Cy');
    expect([now(s, 0), now(s, 1)]).toEqual([[3, 6], [2, 2]]);
    s.phase = 'lost';
    run(s, {}, 40);
    run(s, { action: true });
    expect(now(s, 0)).toEqual([2, 2]);
  });
});

/** Puts player i out, by a shot at their last life. */
const kill = (s: GameState, i: number) => {
  const m = member(s, i);
  m.lives = 1;
  m.invulnerableTicks = 0;
  s.shooterShots.push({ x: m.x, y: m.y, vx: 0.001, vy: 0 });
  run(s);
  expect(isDead(m)).toBe(true);
};
const things = [
  item('key', 500, 100, 'K'), item('speed', 600, 100), item('speed', 700, 100), item('heart', 800, 100), item('heart', 900, 100), item('dynamite', 1000, 100), item('turret', 1100, 100),
];

describe('Dying', () => {
  it('leaves everything but the buffs at the body, and nothing else happens to it', () => {
    rooms([...things, door(1500, 0, 20, 300, 'K')]);
    const s = group('Ana', 'Ben');
    put(s, 0, at(150, 700));
    put(s, 1, at(900, 900));
    give(s, 1, 'key');
    give(s, 1, 'speed', 2);
    give(s, 1, 'heart');
    kill(s, 1);
    const ben = member(s, 1);
    expect(ben.items.map((n) => itemOf(n)!.kind)).toEqual(['speed', 'speed']);
    expect(itemsOnGround(s).filter((g) => far(g, at(900, 900)) < 1).map((g) => itemOf(g.item)!.kind)).toEqual(['key', 'heart']);
    for (let t = 0; t < 60; t++) step(s, [input(), input({ right: true, fire: true, aimDir: { x: 1, y: 0 }, grenade: true })]);
    expect(spot(ben)).toEqual(at(900, 900));
    expect(ben.items).toHaveLength(2);
    expect(s.bullets).toHaveLength(0);
  });

  it('is ignored by enemies, and sees what a living teammate sees', () => {
    rooms([enemy('chaser', 900, 640)]);
    const s = group('Ana', 'Ben');
    put(s, 0, at(150, 200));
    put(s, 1, at(700, 640));
    kill(s, 1);
    s.enemies[0]!.awake = false;
    Object.assign(s.enemies[0]!, at(900, 640));
    run(s, {}, 60);
    expect(s.enemies[0]!.awake).toBe(false);
    put(s, 0, at(900, 320, 'den'));
    run(s);
    expect(viewOf(s, member(s, 1))).toEqual(viewOf(s, member(s, 0)));
    expect(cameraOf(s, member(s, 1)).x).toBeLessThan(1920);
  });

  it('goes on for someone who leaves and joins again, until they are brought back', () => {
    rooms(things);
    const s = group('Ana', 'Ben');
    put(s, 1, at(900, 900));
    give(s, 1, 'speed', 2);
    kill(s, 1);
    const ben = returnMember(s, removeMember(s, 2)!, 'Ben')!;
    expect(ben).toMatchObject({ out: true, lives: 0, x: at(900, 900).x });
    expect(countOf(ben, 'speed')).toBe(2);
    give(s, 0, 'heart');
    put(s, 0, at(900, 900));
    run(s);
    expect([ben.out, ben.lives]).toEqual([false, 2]);
  });
});

describe('Bringing back a dead teammate', () => {
  const dead = (hearts: number, ...others: string[]) => {
    rooms(things);
    const s = group('Ana', 'Ben', ...others);
    put(s, 0, at(300, 900));
    s.players.slice(1).forEach((_, i) => put(s, i + 1, at(900 + i * 40, 900)));
    if (hearts > 0) give(s, 0, 'heart', hearts);
    s.players.slice(1).forEach((_, i) => kill(s, i + 1));
    return s;
  };

  it('uses one heart, and gives them 2 lives and 2 seconds of safety', () => {
    const s = dead(2);
    put(s, 0, at(900, 931));
    run(s);
    expect(isDead(member(s, 1))).toBe(true);
    put(s, 0, at(900, 930));
    run(s);
    expect(member(s, 1)).toMatchObject({ out: false, lives: 2, invulnerableTicks: 120, ...at(900, 900) });
    expect(countOf(member(s, 0), 'heart')).toBe(1);
    expect(itemsOnGround(s).filter((g) => itemOf(g.item)!.kind === 'heart')).toHaveLength(0);
    step(s, [input(), input({ right: true })]);
    expect(member(s, 1).x).toBeGreaterThan(at(900, 0).x);
    // As often as there are hearts.
    put(s, 0, at(900, 910));
    member(s, 1).lives = 1;
    member(s, 1).invulnerableTicks = 0;
    s.shooterShots.push({ x: member(s, 1).x, y: 900, vx: 0.001, vy: 0 });
    run(s);
    expect(isDead(member(s, 1))).toBe(false);
    expect(countOf(member(s, 0), 'heart')).toBe(0);
    expect(member(s, 1).lives).toBe(2);
  });

  it('does not work without a heart, which the teammate is told', () => {
    const s = dead(0);
    expect(needsHeart(s, member(s, 0))).toBeNull();
    put(s, 0, at(900, 900));
    run(s, {}, 30);
    expect(isDead(member(s, 1))).toBe(true);
    expect(needsHeart(s, member(s, 0))?.name).toBe('Ben');
    give(s, 0, 'heart');
    expect(needsHeart(s, member(s, 0))).toBeNull();
  });

  it('brings back one of two with one heart', () => {
    const s = dead(1, 'Cy');
    put(s, 0, at(920, 900));
    run(s);
    expect(s.players.filter(isDead)).toHaveLength(1);
    expect(countOf(member(s, 0), 'heart')).toBe(0);
  });

  it('uses a heart that lies at the body', () => {
    rooms(things);
    const s = group('Ana', 'Ben');
    put(s, 0, at(300, 900));
    put(s, 1, at(900, 900));
    give(s, 1, 'heart');
    kill(s, 1);
    put(s, 0, at(900, 900));
    run(s);
    expect(isDead(member(s, 1))).toBe(false);
  });
});

describe('A heart when playing alone', () => {
  /** A shot that touches the player in the next tick. */
  const shoot = (s: GameState) => s.shooterShots.push({ ...spot(member(s, 0)), vx: 0.001, vy: 0 });
  const alone = (lives: number, hearts: number, full = 3): GameState => {
    rooms(things);
    const s = solo();
    Object.assign(put(s, 0, at(900, 900)), { lives, fullLives: full, invulnerableTicks: 0 });
    give(s, 0, 'heart', hearts);
    give(s, 0, 'key');
    return s;
  };

  it('brings them back on the spot with 1 life, and leaves them everything else', () => {
    const s = alone(1, 2);
    shoot(s);
    run(s);
    const m = member(s, 0);
    expect(m).toMatchObject({ out: false, outTick: null, lives: 1, fullLives: 3, invulnerableTicks: 120, savedTick: s.runTicks, ...at(900, 900) });
    expect([countOf(m, 'heart'), countOf(m, 'key'), s.dropped, s.phase]).toEqual([1, 1, [], 'playing']);
    expect(itemsOnGround(s).some((g) => itemOf(g.item)!.kind === 'heart')).toBe(false);
  });

  it('keeps them safe for 2 seconds, works once per heart, and then the adventure is lost', () => {
    const s = alone(1, 2);
    shoot(s);
    run(s);
    run(s, {}, 60);
    shoot(s);
    run(s);
    expect([member(s, 0).lives, countOf(member(s, 0), 'heart')]).toEqual([1, 1]);
    s.shooterShots = [];
    run(s, {}, 120);
    shoot(s);
    run(s);
    expect([s.phase, countOf(member(s, 0), 'heart')]).toEqual(['playing', 0]);
    s.shooterShots = [];
    run(s, {}, 180);
    shoot(s);
    run(s);
    expect([s.phase, member(s, 0).out]).toEqual(['lost', true]);
    run(s, { action: true }, 40);
    expect(member(s, 0)).toMatchObject({ lives: 2, items: [], savedTick: null });
  });

  it('is kept while there is another life, or a shield that takes the hit', () => {
    const s = alone(2, 1);
    shoot(s);
    run(s);
    expect([member(s, 0).lives, countOf(member(s, 0), 'heart'), member(s, 0).savedTick]).toEqual([1, 1, null]);
    Object.assign(member(s, 0), { invulnerableTicks: 0, shielded: true });
    s.shooterShots = [];
    shoot(s);
    run(s);
    expect([member(s, 0).lives, countOf(member(s, 0), 'heart')]).toEqual([1, 1]);
  });

  it('does nothing of this in a group, for the last one alive or for someone alone in it', () => {
    for (const names of [['Ana'], ['Ana', 'Ben']]) {
      rooms(things);
      const s = group(...names);
      put(s, 0, at(900, 900));
      if (names.length > 1) {
        put(s, 1, at(300, 900));
        kill(s, 1);
      }
      give(s, 0, 'heart');
      kill(s, 0);
      expect([s.phase, member(s, 0).out]).toEqual(['lost', true]);
    }
  });
});

describe('Losing the adventure', () => {
  it('is lost for a solo player without lives or a heart, and starts again half a second later', () => {
    rooms([...things, enemy('chaser', 1300, 640)]);
    const s = solo();
    put(s, 0, at(900, 900));
    run(s, {}, 100);
    member(s, 0).lives = 1;
    s.shooterShots.push({ ...at(900, 900), vx: 0.001, vy: 0 });
    s.enemies = [];
    run(s);
    expect(s.phase).toBe('lost');
    const time = s.runTicks;
    run(s, { action: true }, 29);
    expect(s).toMatchObject({ phase: 'lost', runTicks: time });
    run(s, { action: true });
    expect(s).toMatchObject({ phase: 'playing', runTicks: 0, taken: [] });
    expect(member(s, 0)).toMatchObject({ lives: 2, out: false, items: [], ...theWorld()!.start });
    expect(s.enemies).toHaveLength(1);
  });

  it('is lost when the last one alive leaves, and whoever joins sees that too', () => {
    rooms([]);
    const s = group('Ana', 'Ben');
    put(s, 1, at(900, 900));
    kill(s, 1);
    expect(s.phase).toBe('playing');
    removeMember(s, 1);
    expect(s.phase).toBe('lost');
    addMember(s, 'Cy');
    run(s, {}, 40);
    expect(s.phase).toBe('lost');
    run(s, { action: true });
    expect(s.phase).toBe('playing');
    expect(s.players.every((m) => !m.out && m.lives === 2)).toBe(true);
  });

  it('is lost, not complete, when the last one dies at the exit', () => {
    rooms([]);
    const s = solo();
    put(s, 0, at(1800, 1180));
    member(s, 0).lives = 1;
    s.shooterShots.push({ ...at(1800, 1180), vx: 0.001, vy: 0 });
    run(s);
    expect(s.phase).toBe('lost');
  });

  it('is complete for everyone when all who are alive reach the exit', () => {
    rooms([]);
    const s = group('Ana', 'Ben', 'Cy');
    put(s, 1, at(900, 900));
    kill(s, 1);
    put(s, 0, at(1800, 1180));
    run(s);
    expect(exitLine(s)).toBe('At the exit: 1 / 2');
    put(s, 2, at(1780, 1180));
    run(s);
    expect(s.phase).toBe('complete');
  });
});

describe('Doors that open when a room is cleared', () => {
  const four = [clearedDoor(1000, 0, 20, 1280), ...[1, 2, 3, 4].map((i) => enemy('chaser', 700, 200 * i))];

  it('opens for everyone with the last of 4 enemies, and only then', () => {
    rooms(four, [enemy('shooter', 900, 320)]);
    const s = group('Ana', 'Ben');
    for (const i of [0, 1]) put(s, i, at(150, 700));
    for (let n = 4; n > 0; n--) {
      expect(enemiesLeft(s, 1)).toBe(n);
      expect(s.opened).toEqual([]);
      shootAt(s, { x: s.enemies[0]!.x - 5, y: s.enemies[0]!.y }, s.enemies[0]!);
      run(s, {}, 2);
    }
    expect(s.opened).toEqual([0]);
    expect(s.walls).toHaveLength(0);
  });

  it('counts an enemy that touched a player or a turret', () => {
    rooms([clearedDoor(1000, 0, 20, 1280), enemy('chaser', 700, 640), enemy('chaser', 700, 300), item('turret', 300, 600)]);
    const s = solo();
    put(s, 0, at(690, 640));
    s.turrets = [{ ...at(700, 300), hp: 5, owner: 1, cooldownTicks: 99, bossTouchTicks: 0, item: 0 }];
    run(s);
    expect(s.enemies).toHaveLength(0);
    expect(s.opened).toEqual([0]);
  });

  it('tells a player at the door how many are left', () => {
    rooms(four);
    const s = solo();
    s.enemies.length = 2;
    expect(clearedDoorHint(s, put(s, 0, at(960, 900)))).toBeNull();
    expect(clearedDoorHint(s, put(s, 0, at(970, 900)))).toBe(2);
    s.opened = [0];
    expect(clearedDoorHint(s, member(s, 0))).toBeNull();
  });
});

describe('Turrets', () => {
  const placed = (x: number, y: number, id = 'hall') => ({ ...at(x, y, id), hp: TURRET_HP, owner: 1, cooldownTicks: 0, bossTouchTicks: 0, item: 0 });
  const setup = [item('turret', 300, 600)];

  it('shoots once a second at a chaser 300 units away while a player is in the room, and never into another room', () => {
    rooms([...setup, enemy('boss', 900, 640)], [enemy('chaser', 1800, 320, 4)]);
    const s = solo();
    s.taken = [0];
    s.turrets = [placed(600, 640)];
    put(s, 0, at(150, 1200));
    let shots = 0;
    for (let t = 0; t < 180; t++) {
      const before = s.bullets.length;
      run(s);
      if (s.bullets.length > before) shots++;
    }
    expect(shots).toBe(3);
    // The den's chaser is 340 units away across the gap between the rooms, with no wall in between.
    s.turrets = [placed(20, 320)];
    s.bosses = [];
    s.bullets = [];
    run(s, {}, 120);
    expect(s.bullets).toHaveLength(0);
    // And with nobody in the room it rests.
    const quiet = solo();
    quiet.turrets = [placed(600, 640)];
    put(quiet, 0, at(600, 320, 'den'));
    run(quiet, {}, 120);
    expect(quiet.bullets).toHaveLength(0);
  });

  it('attracts enemies, wears down, and lies at its first place when destroyed', () => {
    rooms([...setup, enemy('chaser', 900, 640), enemy('chaser', 900, 300)]);
    const s = solo();
    s.taken = [0];
    s.turrets = [{ ...placed(860, 640), hp: 1, cooldownTicks: 999 }];
    put(s, 0, at(520, 640));
    run(s, {}, 30);
    expect(s.turrets).toHaveLength(0);
    expect(s.enemies).toHaveLength(1);
    expect(itemsOnGround(s)).toEqual([{ item: 0, ...at(300, 600) }]);
    put(s, 0, at(300, 600));
    run(s);
    expect(countOf(member(s, 0), 'turret')).toBe(1);
  });
});

describe('Shooting at enemies', () => {
  it('auto-fire aims at the nearest enemy in view, and the aim stick goes first', () => {
    rooms([enemy('chaser', 700, 640, 4), enemy('chaser', 500, 900, 4)]);
    const s = solo();
    put(s, 0, at(500, 640));
    run(s, { autoFire: true });
    expect(s.bullets).toHaveLength(1);
    expect(member(s, 0).aimDir.x).toBeGreaterThan(0.99);
    run(s, { autoFire: true, aimDir: { x: 0, y: -1 } });
    expect(member(s, 0).aimDir).toEqual({ x: 0, y: -1 });
  });

  it('auto-fire holds with no enemy in view', () => {
    rooms([enemy('chaser', 1700, 300)]);
    const s = solo();
    run(s, { autoFire: true }, 30);
    expect(s.bullets).toHaveLength(0);
  });

  it('a wall stops a bullet before the enemy behind it', () => {
    rooms([enemy('chaser', 900, 640), wall(800, 500, 20, 300)]);
    const s = solo();
    put(s, 0, at(600, 640));
    run(s, { fire: true, aimDir: { x: 1, y: 0 } }, 60);
    expect(s.enemies).toMatchObject([{ awake: false, tier: 1 }]);
  });
});

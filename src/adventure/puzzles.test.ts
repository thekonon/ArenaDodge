import { afterAll, describe, expect, it } from 'vitest';
import { PLAYER_RADIUS, SHOOTER_RADIUS } from '../game/constants';
import { enemyRadius } from '../game/enemies';
import { addMember } from '../game/group';
import { nextRandom } from '../game/rng';
import { step } from '../game/step';
import { input, member } from '../game/testUtils';
import { type GameState, type InputState, type Member, NO_INPUT, type Vec } from '../game/types';
import { distanceToRect } from '../game/walls';
import { createAdventure } from './adventure';
import { blockShownAt, blockWalls } from './blocks';
import { powerUpNumber } from './carried';
import { itemsOnGround } from './items';
import { pushesInVain } from './blocks';
import { atPuzzleDoor, platesLit, targetLeft } from './puzzles';
import { block, enemy, exit, gate, item, lever, plate, puzzleDoor, roomFile, spot, start, target, teleport, type TestObject, wall } from './testRooms';
import { theWorld, useRooms, worldMistakes } from './theWorld';

afterAll(() => useRooms(null));

/** `yard` (1920 × 1280) with these things, where the adventure starts, and `den` (960 × 640), joined by their T1s. */
function rooms(...things: TestObject[]): void {
  useRooms({
    den: roomFile(960, 640, [teleport('T1', 150, 150, 'yard/T1'), exit(800, 500)]),
    yard: roomFile(1920, 1280, [start(100, 1180), teleport('T1', 1820, 1180, 'den/T1'), ...things]),
  });
  expect(worldMistakes()).toEqual([]);
}
const at = (x: number, y: number, id = 'yard'): Vec => ({ x: theWorld()!.rooms.find((r) => r.id === id)!.x + x, y });
const put = (s: GameState, i: number, p: Vec): Member => Object.assign(member(s, i), { x: p.x, y: p.y, arrivedOn: null });
const run = (s: GameState, keys: Partial<InputState> = {}, ticks = 1) => {
  for (let t = 0; t < ticks; t++) step(s, input(keys));
};
/** Only one of a group does something. */
const runAs = (s: GameState, i: number, keys: Partial<InputState>, ticks = 1) => {
  for (let t = 0; t < ticks; t++) step(s, s.players.map((_, j) => (j === i ? input(keys) : NO_INPUT)));
};
const group = (...names: string[]): GameState => {
  const s = createAdventure(1, undefined, 'group');
  for (const n of names) addMember(s, n);
  return s;
};
const isOpen = (s: GameState, n: number) => s.opened.includes(n);
/** Walks onto the place from 40 to its left, and off it again downwards. */
const stepOn = (s: GameState, p: Vec, i = 0) => {
  put(s, i, { x: p.x - 40, y: p.y });
  runAs(s, i, { right: true }, 8);
};

const VAULT = [wall(1500, 0, 20, 200), wall(1500, 280, 20, 120), wall(1520, 380, 400, 20)];
const DOOR = puzzleDoor('p', 1500, 200, 20, 80);

describe('Floor plates', () => {
  const plates = [1, 2, 3].map((n) => plate('p', n, 300 * n, 600));
  const P = (n: number) => at(300 * n, 600);

  it('light up in the right order, and the last one opens the door for good and for everyone', () => {
    rooms(...VAULT, DOOR, ...plates);
    const s = group('Ana', 'Ben');
    put(s, 1, at(400, 400, 'den'));
    for (const n of [1, 2, 3]) {
      expect(isOpen(s, 0)).toBe(false);
      stepOn(s, P(n));
      expect(platesLit(s, 0)).toBe(n);
    }
    expect(isOpen(s, 0)).toBe(true);
    expect(s.puzzles).toEqual([]);
    put(s, 1, at(1470, 240));
    runAs(s, 1, { right: true }, 40);
    expect(member(s, 1).x).toBeGreaterThan(at(1530, 0).x);
  });

  it('go out after a wrong one, which then begins nothing, and start again with the first', () => {
    rooms(...VAULT, DOOR, ...plates);
    const s = createAdventure(1);
    stepOn(s, P(1));
    expect(platesLit(s, 0)).toBe(1);
    stepOn(s, P(3));
    expect(platesLit(s, 0)).toBe(0);
    stepOn(s, P(2));
    expect(platesLit(s, 0)).toBe(0);
    stepOn(s, P(1));
    expect(platesLit(s, 0)).toBe(1);
    // Standing on it, and walking over a lit one.
    run(s, {}, 120);
    stepOn(s, P(1));
    expect(platesLit(s, 0)).toBe(1);
  });

  it('count for anyone, but not for enemies or someone who is set down on one', () => {
    rooms(...VAULT, DOOR, ...plates, enemy('chaser', 700, 300));
    const s = group('Ana', 'Ben');
    s.players.forEach((m) => (m.invulnerableTicks = 1e6));
    stepOn(s, P(1), 0);
    Object.assign(s.enemies[0]!, { ...at(900, 560), awake: true });
    put(s, 1, at(900, 700));
    runAs(s, 1, {}, 20);
    expect(platesLit(s, 0)).toBe(1);
    stepOn(s, P(2), 1);
    expect(platesLit(s, 0)).toBe(2);
  });

  it('go out when no living player is in the room', () => {
    rooms(...VAULT, DOOR, ...plates);
    const s = group('Ana', 'Ben');
    stepOn(s, P(1));
    put(s, 1, at(400, 400, 'den'));
    runAs(s, 0, {});
    expect(platesLit(s, 0)).toBe(1);
    member(s, 0).out = true;
    runAs(s, 0, {});
    expect(s.puzzles).toEqual([]);
  });
});

describe('Puzzles and their doors', () => {
  it('a player next to a closed one is told what opens it', () => {
    rooms(...VAULT, DOOR, plate('p', 1, 300, 600), plate('p', 2, 600, 600));
    const s = createAdventure(1);
    const m = put(s, 0, at(1500 - PLAYER_RADIUS - 15, 240));
    expect(atPuzzleDoor(s, m)).toBe(true);
    put(s, 0, at(1500 - PLAYER_RADIUS - 21, 240));
    expect(atPuzzleDoor(s, m)).toBe(false);
    s.opened = [0];
    put(s, 0, at(1480, 240));
    expect(atPuzzleDoor(s, m)).toBe(false);
  });

  it('stay open after continuing, while everything unsolved and every lever is as at first; starting over closes them', () => {
    rooms(...VAULT, DOOR, plate('p', 1, 300, 600), plate('p', 2, 600, 600), puzzleDoor('q', 1500, 400, 20, 80), plate('q', 1, 300, 800), plate('q', 2, 600, 800), gate('a', 1000, 0, 20, 80), lever('a', 900, 1000));
    const s = createAdventure(1);
    stepOn(s, at(300, 600));
    stepOn(s, at(600, 600));
    stepOn(s, at(300, 800));
    stepOn(s, at(900, 1000));
    expect([s.opened, s.levers, platesLit(s, 1)]).toEqual([[0, 2], [0], 1]);
    member(s, 0).out = true;
    run(s);
    expect(s.phase).toBe('lost');
    run(s, {}, 40);
    run(s, { action: true });
    expect([s.phase, s.opened, s.levers, s.puzzles]).toEqual(['playing', [], [], []]);
  });
});

describe('Targets', () => {
  const three = [400, 700, 1000].map((x) => target('p', x, 100));
  const shoot = (s: GameState, p: Vec, damage = 1) => void s.bullets.push({ x: p.x, y: p.y + 60, vx: 0, vy: -600, damage, owner: 1 });
  const T = (n: number) => at(100 + 300 * n, 100);

  it('open the door when all are lit at the same time', () => {
    rooms(...VAULT, DOOR, ...three);
    const s = createAdventure(1);
    shoot(s, T(1));
    run(s, {}, 120);
    shoot(s, T(2));
    run(s, {}, 110);
    expect(s.opened).toEqual([]);
    shoot(s, T(3));
    run(s, {}, 8);
    expect(s.opened).toEqual([0]);
    expect([0, 1, 2].map((i) => targetLeft(s, 0, i))).toEqual([1, 1, 1]);
  });

  it('go out after 5 seconds, or as many as the file says, and another hit starts that anew', () => {
    for (const seconds of [undefined, 3]) {
      rooms(...VAULT, DOOR, target('p', 400, 100, seconds), target('p', 700, 100));
      const s = createAdventure(1);
      shoot(s, T(1));
      while (targetLeft(s, 0, 0) === 0) run(s);
      let ticks = 0;
      for (; targetLeft(s, 0, 0) > 0; ticks++) run(s);
      expect(ticks).toBe((seconds ?? 5) * 60);
      shoot(s, T(1));
      run(s, {}, 60);
      const left = targetLeft(s, 0, 0);
      shoot(s, T(1));
      run(s, {}, 10);
      expect(targetLeft(s, 0, 0)).toBeGreaterThan(left);
    }
  });

  it('too slow: the first is out when the third is hit 6 seconds later', () => {
    rooms(...VAULT, DOOR, ...three);
    const s = createAdventure(1);
    shoot(s, T(1));
    run(s, {}, 180);
    shoot(s, T(2));
    run(s, {}, 180);
    shoot(s, T(3));
    run(s, {}, 20);
    expect([s.opened, targetLeft(s, 0, 0)]).toEqual([[], 0]);
  });

  it('end every bullet, and are hit round a corner by one that bounces', () => {
    rooms(...VAULT, DOOR, ...three);
    const s = createAdventure(1);
    shoot(s, T(1), 30);
    run(s, {}, 8);
    expect(s.bullets).toEqual([]);
    expect(targetLeft(s, 0, 0)).toBeGreaterThan(0);
    s.bullets.push({ ...at(600, 100), vx: 0, vy: -600, damage: 1, owner: 1, bounces: 2 }, { ...at(900, 200), vx: 600, vy: -600, damage: 1, owner: 1, bounces: 2 });
    // The second one meets the top edge at (1095, 5) and comes back down: a target lies on that way.
    rooms(...VAULT, DOOR, target('p', 1180, 95), target('p', 400, 100));
    run(s, {}, 40);
    expect(targetLeft(s, 0, 0)).toBeGreaterThan(0);
  });

  it('let an enemy in front of them take the bullet, and players walk past', () => {
    rooms(...VAULT, DOOR, ...three, enemy('chaser', 400, 300, 4));
    const s = createAdventure(1);
    Object.assign(s.enemies[0]!, at(400, 130));
    shoot(s, T(1));
    run(s, {}, 8);
    expect(targetLeft(s, 0, 0)).toBe(0);
    s.enemies = [];
    put(s, 0, { x: T(1).x - 60, y: T(1).y });
    run(s, { right: true }, 30);
    expect(member(s, 0).x).toBeCloseTo(T(1).x + 60);
  });
});

describe('Levers and gates', () => {
  it('a lever opens its closed gate and closes its open one, once until the player has left it', () => {
    rooms(gate('a', 1000, 0, 20, 80), gate('b', 1200, 0, 20, 80, true), lever('a,b', 600, 600));
    const s = createAdventure(1);
    expect(s.opened).toEqual([1]);
    stepOn(s, at(600, 600));
    expect(s.opened).toEqual([0]);
    run(s, {}, 300);
    expect(s.opened).toEqual([0]);
    stepOn(s, at(600, 600));
    expect(s.opened).toEqual([1]);
  });

  it('two levers of one gate undo each other', () => {
    rooms(gate('a', 1000, 0, 20, 80), lever('a', 600, 600), lever('a', 800, 600));
    const s = createAdventure(1);
    stepOn(s, at(600, 600));
    expect(s.opened).toEqual([0]);
    stepOn(s, at(800, 600));
    expect([s.opened, s.levers]).toEqual([[], [0, 1]]);
  });

  it('a gate stays open while somebody is in it, alive or dead, and all is as at first when nobody is there', () => {
    rooms(gate('a', 1000, 0, 20, 80, true), lever('a', 600, 600));
    const s = group('Ana', 'Ben', 'Cy');
    put(s, 1, at(1010, 40));
    put(s, 2, at(300, 300, 'den'));
    stepOn(s, at(600, 600));
    expect(s.opened).toEqual([0]);
    member(s, 1).out = true;
    runAs(s, 0, {}, 5);
    expect(s.opened).toEqual([0]);
    Object.assign(member(s, 1), at(1100, 40));
    runAs(s, 0, {});
    expect(s.opened).toEqual([]);
    put(s, 0, at(300, 400, 'den'));
    runAs(s, 0, {});
    expect([s.opened, s.levers]).toEqual([[0], []]);
  });

  it('in 1000 random flips nobody is ever inside a closed gate', () => {
    rooms(...[0, 1, 2, 3, 4, 5].map((i) => gate(`g${i}`, 300 + i * 200, 400, 20, 80, i % 2 === 0)), ...[0, 1, 2, 3, 4, 5].map((i) => lever(`g${i},g${(i + 1) % 6}`, 300 + i * 200, 900)), ...[0, 1, 2, 3, 4, 5].map((i) => enemy('chaser', 400 + i * 200, 440, 4)));
    const s = group('Ana', 'Ben', 'Cy', 'Dee');
    const random = { rng: 3 } as GameState;
    const any = (n: number) => Math.floor(nextRandom(random) * n);
    let [flips, held] = [0, 0];
    const world = theWorld()!;
    const keys = [0, 1, 2, 3].map(() => ({ ...NO_INPUT }));
    while (flips < 1000) {
      const levers = s.levers;
      if (any(3) === 0) stepOnce(s, any(6));
      s.players.forEach((m, i) => {
        Object.assign(m, { invulnerableTicks: 1e6, out: false });
        if (any(30) === 0) keys[i] = input({ left: any(2) === 0, right: any(2) === 0, up: any(3) === 0, down: any(3) === 0 });
        if (any(60) === 0) {
          const g = world.gates[any(6)]!;
          if (s.opened.includes(world.gates.indexOf(g))) put(s, i, { x: g.x + 10 - any(3) * 30, y: g.y + 40 });
        }
      });
      step(s, keys);
      if (levers !== s.levers) flips++;
      for (const [i, g] of world.gates.entries()) {
        if (s.opened.includes(i)) {
          if ((g.open ?? false) === (s.levers.filter((l) => world.levers[l]!.gates.includes(i)).length % 2 === 1)) held++;
          continue;
        }
        if (s.players.some((m) => distanceToRect(m, g) < PLAYER_RADIUS - 0.01) || s.enemies.some((e) => distanceToRect(e, g) < enemyRadius(e.tier) - 0.01)) throw new Error(`somebody in gate ${i} after ${flips} flips`);
      }
    }
    expect(held).toBeGreaterThan(20);
  });
  /** As if somebody had stepped on this lever. */
  const stepOnce = (s: GameState, l: number) => (s.levers = s.levers.includes(l) ? s.levers.filter((x) => x !== l) : [...s.levers, l]);
});

describe('Blocks', () => {
  const YARD = [...VAULT, DOOR, block('p', 600, 600), spot('p', 720, 600)];
  const B = (s: GameState, i = 0) => blockWalls(s)[i]!;
  /** Touching the block from the left. */
  const left = at;

  it('a player pushes one at least 80 units in a second, and is behind it', () => {
    rooms(...YARD);
    const s = createAdventure(1);
    put(s, 0, left(580, 620));
    run(s, { right: true }, 60);
    expect(B(s).x).toBeGreaterThanOrEqual(at(680, 0).x);
    expect(member(s, 0).x).toBeLessThanOrEqual(B(s).x - PLAYER_RADIUS);
    expect(member(s, 0).x).toBeGreaterThan(at(600, 0).x);
  });

  it('moves after 0.2 seconds, counts at once, and is drawn on its way for 0.2 more', () => {
    rooms(...YARD);
    const s = createAdventure(1);
    put(s, 0, at(600 - PLAYER_RADIUS, 620));
    run(s, { right: true }, 11);
    expect(B(s)).toMatchObject(at(600, 600));
    run(s, { right: true });
    expect(B(s)).toMatchObject(at(640, 600));
    const shown = () => blockShownAt(s.puzzles[0]!.blocks![0]!).x - at(0, 0).x;
    expect(shown()).toBeLessThan(605);
    run(s, {}, 6);
    expect(Math.abs(shown() - 620)).toBeLessThan(4);
    run(s, {}, 6);
    expect(shown()).toBe(640);
  });

  it('only when walking straight against it, with the middle of the body within its width', () => {
    rooms(...YARD);
    for (const [p, keys] of [
      [at(600 - PLAYER_RADIUS, 596), { right: true }],
      [at(600 - PLAYER_RADIUS, 620), { move: { x: 0.8, y: 0.6 } }],
      [at(600 - PLAYER_RADIUS, 620), { up: true }],
    ] as const) {
      const s = createAdventure(1);
      put(s, 0, p);
      for (let t = 0; t < 30; t++) {
        run(s, keys);
        put(s, 0, p);
      }
      expect(B(s)).toMatchObject(at(600, 600));
    }
  });

  it('not against a wall, another block, an item, an enemy or a player', () => {
    const behind: [TestObject[], (s: GameState) => void][] = [
      [[wall(660, 590, 20, 60)], () => {}],
      [[block('p', 640, 600)], () => {}],
      [[], (s) => void s.dropped.push({ item: powerUpNumber('heart'), ...at(660, 620) })],
      [[], (s) => void s.turrets.push({ ...at(660, 620), hp: 5, owner: 1, cooldownTicks: 1e6, bossTouchTicks: 0 })],
      [[], (s) => void s.enemies.push({ ...at(660, 620), tier: 4, id: 2000, room: 1, awake: false })],
      [[], (s) => Object.assign(member(s, 1), at(660, 620))],
      // Nobody can come back to life inside a block.
      [[], (s) => Object.assign(member(s, 1), at(660, 620), { out: true })],
    ];
    for (const [things, prepare] of behind) {
      rooms(...YARD, ...things);
      const s = group('Ana', 'Ben');
      member(s, 0).invulnerableTicks = 1e6;
      put(s, 0, at(600 - PLAYER_RADIUS, 620));
      prepare(s);
      for (const e of s.enemies) e.awake = false;
      runAs(s, 0, { right: true }, 20);
      expect(B(s)).toMatchObject(at(600, 600));
    }
  });

  it('open the door once one lies on every spot, and then stay there', () => {
    rooms(...VAULT, DOOR, block('p', 600, 600), spot('p', 640, 600), block('p', 600, 800), spot('p', 640, 800));
    const s = createAdventure(1);
    put(s, 0, at(580, 620));
    run(s, { right: true }, 18);
    expect(s.opened).toEqual([]);
    put(s, 0, at(580, 820));
    run(s, { right: true }, 18);
    expect(s.opened).toEqual([0]);
    run(s, { right: true }, 300);
    expect(B(s, 1)).toMatchObject(at(640, 800));
    // Also after everyone has left.
    put(s, 0, at(400, 400, 'den'));
    run(s, {}, 5);
    expect([B(s, 0), B(s, 1)]).toMatchObject([at(640, 600), at(640, 800)]);
  });

  it('that are left over when it is solved go back to where they were', () => {
    rooms(...VAULT, DOOR, block('p', 600, 600), block('p', 600, 800), spot('p', 680, 600));
    const s = createAdventure(1);
    put(s, 0, at(580, 820));
    run(s, { right: true }, 18);
    expect(B(s, 1)).toMatchObject(at(640, 800));
    put(s, 0, at(580, 620));
    run(s, { right: true }, 40);
    expect(s.opened).toEqual([0]);
    expect([B(s, 0), B(s, 1)]).toMatchObject([at(680, 600), at(600, 800)]);
  });

  it('stop shots of players and enemies', () => {
    rooms(...YARD, enemy('chaser', 1400, 1000));
    const s = createAdventure(1);
    put(s, 0, at(300, 620));
    s.shooterShots = [{ ...at(700, 620), vx: -200, vy: 0 }];
    s.bullets = [{ ...at(500, 620), vx: 600, vy: 0, damage: 1, owner: 1 }];
    run(s, {}, 60);
    expect([s.shooterShots, s.bullets, member(s, 0).lives]).toEqual([[], [], 2]);
  });
});

describe('Blocks go back', () => {
  const CORNER = [...VAULT, DOOR, block('p', 40, 40), spot('p', 200, 200), block('p', 200, 40)];
  const B = (s: GameState, i = 0) => blockWalls(s)[i]!;

  it('all of a puzzle after 2 seconds of pushing in vain, and the player is told after 1', () => {
    rooms(...CORNER);
    const s = createAdventure(1);
    put(s, 0, at(220, 100));
    run(s, { up: true }, 20);
    expect(B(s, 1)).toMatchObject(at(200, 0));
    put(s, 0, at(200 + 40 + PLAYER_RADIUS, 20));
    run(s, { up: true }, 30);
    put(s, 0, at(220, 40 + PLAYER_RADIUS));
    run(s, { up: true }, 59);
    expect(pushesInVain(s, member(s, 0))).toBe(false);
    run(s, { up: true }, 2);
    expect(pushesInVain(s, member(s, 0))).toBe(true);
    run(s, { up: true }, 58);
    expect(B(s, 1)).toMatchObject(at(200, 0));
    run(s, { up: true }, 2);
    expect([B(s, 0), B(s, 1)]).toMatchObject([at(40, 40), at(200, 40)]);
  });

  it('puts whoever and whatever is at a first place next to it', () => {
    rooms(...CORNER, enemy('shooter', 1400, 1000));
    const s = group('Ana', 'Ben', 'Cy');
    put(s, 0, at(220, 100));
    put(s, 2, at(1200, 900));
    runAs(s, 0, { up: true }, 20);
    member(s, 2).out = true;
    // Apart from the living, whom an enemy would hit.
    Object.assign(member(s, 1), at(203, 74));
    Object.assign(member(s, 2), at(226, 62));
    Object.assign(s.shooters[0]!, { ...at(236, 78), awake: false });
    // A weapon that they all have, so it stays there.
    for (const m of s.players) m.items = [powerUpNumber('laser-bot')];
    s.dropped = [{ item: powerUpNumber('laser-bot'), ...at(220, 60) }];
    const lives = member(s, 1).lives;
    for (const m of s.players) m.invulnerableTicks = 1e6;
    // For almost 2 seconds already.
    member(s, 0).pushing = { puzzle: 0, block: 1, dx: 0, dy: -1, ticks: 119 };
    put(s, 0, at(210, 40 + PLAYER_RADIUS));
    runAs(s, 0, { up: true });
    expect(B(s, 1)).toMatchObject(at(200, 40));
    for (const m of s.players) expect(distanceToRect(m, B(s, 1))).toBeGreaterThan(PLAYER_RADIUS - 0.01);
    expect(distanceToRect(s.shooters[0]!, B(s, 1))).toBeGreaterThan(SHOOTER_RADIUS - 0.01);
    expect(distanceToRect(itemsOnGround(s).at(-1)!, B(s, 1))).toBeGreaterThan(13.9);
    expect(member(s, 1).lives).toBe(lives);
  });

  it('when no living player is left in the room', () => {
    rooms(...CORNER);
    const s = createAdventure(1);
    put(s, 0, at(220, 100));
    run(s, { up: true }, 20);
    put(s, 0, at(400, 400, 'den'));
    run(s);
    expect(B(s, 1)).toMatchObject(at(200, 40));
    expect(s.puzzles).toEqual([]);
  });

  it('in 1000 random pushes with four players and ten enemies nobody is ever inside a block', () => {
    rooms(
      ...VAULT, DOOR, ...[[600, 400], [680, 400], [760, 480], [600, 560], [680, 560], [760, 640]].map(([x, y]) => block('p', x!, y!)), spot('p', 40, 600), wall(500, 300, 400, 20), wall(500, 760, 400, 20), wall(880, 320, 20, 300),
      ...Array.from({ length: 10 }, (_, i) => enemy(i % 2 ? 'chaser' : 'shooter', 540 + i * 32, 730, 1 + (i % 4))),
    );
    const s = group('Ana', 'Ben', 'Cy', 'Dee');
    const random = { rng: 11 } as GameState;
    const any = (n: number) => Math.floor(nextRandom(random) * n);
    const keys = [0, 1, 2, 3].map(() => input({}));
    let [pushes, resets, ticks] = [0, 0, 0];
    for (let t = 0; pushes < 1000 && t < 120_000; t++, ticks++) {
      const before = blockWalls(s);
      s.players.forEach((m, i) => {
        Object.assign(m, { invulnerableTicks: 1e6, out: false });
        if (t % 16 === i) {
          // Next to a random side of a random block, if that is free.
          for (let tries = 0; tries < 10; tries++) {
            const b = before[any(6)]!;
            const [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1]][any(4)]! as [number, number];
            const p = { x: b.x + 20 - dx * 34, y: b.y + 20 - dy * 34 };
            const behind = { x: b.x + 20 + dx * 40, y: b.y + 20 + dy * 40 };
            if (s.walls.some((w) => distanceToRect(p, w) < PLAYER_RADIUS) || (tries < 9 && s.walls.some((w) => distanceToRect(behind, w) < 19))) continue;
            Object.assign(m, p);
            keys[i] = input({ right: dx > 0, left: dx < 0, down: dy > 0, up: dy < 0 });
            break;
          }
        }
      });
      if (t % 400 === 0) s.enemies.push({ ...at(1000, 1000), id: 5000 + t, room: 1, tier: 2, awake: true });
      step(s, keys);
      const now = blockWalls(s);
      const moved = now.filter((b, i) => b.x !== before[i]!.x || b.y !== before[i]!.y).length;
      if (moved === 1) pushes++;
      if (moved > 1) resets++;
      for (const b of now) {
        for (const m of s.players) if (distanceToRect(m, b) < PLAYER_RADIUS - 0.01) throw new Error(`player in a block at tick ${t}`);
        for (const e of [...s.enemies, ...s.shooters]) if (distanceToRect(e, b) < ('tier' in e ? enemyRadius(e.tier) : 14) - 1) throw new Error(`enemy in a block at tick ${t}: ${distanceToRect(e, b)}`);
      }
    }
    expect(pushes).toBeGreaterThanOrEqual(1000);
    console.log(`[1000 pushes] ${resets} resets in ${ticks} ticks`);
    expect(resets).toBeGreaterThan(0);
  }, 30_000);
});

describe('A puzzle that mixes kinds', () => {
  it('opens when both spots are covered and then both targets are lit', () => {
    rooms(...VAULT, DOOR, item('speed', 1700, 200), block('p', 600, 600), spot('p', 640, 600), target('p', 400, 100), target('p', 700, 100));
    const s = createAdventure(1);
    const shoot = (x: number) => void s.bullets.push({ ...at(x, 160), vx: 0, vy: -600, damage: 1, owner: 1 });
    shoot(400);
    shoot(700);
    run(s, {}, 10);
    expect(s.opened).toEqual([]);
    put(s, 0, at(580, 620));
    run(s, { right: true }, 18);
    expect(s.opened).toEqual([0]);
  });
});

describe('Speed', () => {
  it('a tick with 60 enemies takes less than 5 ms while a block is pushed all the time', () => {
    rooms(...VAULT, DOOR, block('p', 600, 600), spot('p', 40, 600), ...[500, 800, 1100].map((x) => wall(x, 0, 20, 500)), ...Array.from({ length: 60 }, (_, i) => enemy(i % 4 ? 'chaser' : 'shooter', 300 + (i % 20) * 50, 760 + Math.floor(i / 20) * 50, 4)));
    const s = group('Ana', 'Ben', 'Cy', 'Dee');
    for (const e of [...s.enemies, ...s.shooters]) e.awake = true;
    const times: number[] = [];
    let moved = 0;
    for (let t = 0; t < 600; t++) {
      s.players.forEach((m) => (m.invulnerableTicks = 1e6));
      const b = blockWalls(s)[0]!;
      const right = Math.floor(t / 150) % 2 === 0;
      put(s, 0, { x: right ? b.x - PLAYER_RADIUS : b.x + 40 + PLAYER_RADIUS, y: b.y + 20 });
      const before = performance.now();
      runAs(s, 0, { right, left: !right });
      times.push(performance.now() - before);
      if (blockWalls(s)[0]!.x !== b.x) moved++;
    }
    const average = times.reduce((a, b) => a + b) / times.length;
    console.log(`[pushing] ${moved} squares in 10 s with ${s.enemies.length + s.shooters.length} enemies; tick ${average.toFixed(2)} ms on average, worst ${Math.max(...times).toFixed(1)} ms`);
    expect(moved).toBeGreaterThan(10);
    expect(average).toBeLessThan(5);
  });
});

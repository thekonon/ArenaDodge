import { describe, expect, it } from 'vitest';
import { appears, clearedDoor, cracked, door, enemy, exit, ground, inWave, item, roomFile, shop, sign, start, teleport, testRooms, mapProps, wall } from './testRooms';
import { buildWorld, MAX_ALIVE, MAX_ENEMIES, roomAt, ROOM_GAP, roomWallsWith, wallsWith } from './world';

const mistakesOf = (files: Record<string, string>) => buildWorld(files).mistakes;
/** One room with a start on the left and an exit on the right, and these things too. */
const one = (...more: Parameters<typeof roomFile>[2]) => ({ hall: roomFile(1920, 1280, [start(200, 640), exit(1700, 640), ...more]) });

/** `one()` with a second room, den, that can be entered at (150, 150) and left again. */
const arena = (...objects: Parameters<typeof roomFile>[2]) => ({
  ...one(teleport('T1', 600, 300, 'den/T1')),
  den: roomFile(1920, 1280, [teleport('T1', 150, 150, 'hall/T1'), ...objects]),
});

describe('building the world', () => {
  it('lays the rooms side by side without overlap and moves everything along', () => {
    const { world, mistakes } = buildWorld(testRooms());
    expect(mistakes).toEqual([]);
    const [cellar, hall] = world!.rooms;
    expect(cellar).toMatchObject({ id: 'cellar', title: 'Cellar', x: 0, w: 960 });
    expect(hall).toMatchObject({ id: 'hall', title: 'The Hall', x: 960 + ROOM_GAP, w: 1920 });
    expect(world!.start).toEqual({ x: hall!.x + 300, y: 640 });
    expect(world!.exit).toEqual({ x: 700, y: 400 });
    expect(world!.walls).toEqual([{ x: hall!.x + 900, y: 0, w: 20, h: 400 }]);
    expect(world!.teleports.find((t) => t.key === 'hall/T1')).toEqual({ key: 'hall/T1', to: 'cellar/T1', x: hall!.x + 1600, y: 640, closedBy: null });
    expect(roomAt(world!, world!.start)).toBe(hall);
    expect(roomAt(world!, { x: 960 + ROOM_GAP / 2, y: 100 })).toBeUndefined();
  });

  it('reports an empty folder', () => {
    expect(mistakesOf({})).toEqual(['There are no rooms in the world folder.']);
  });

  it('lists every mistake in one go', () => {
    const files = { ...testRooms(), attic: 'broken', hall: roomFile(1920, 1280, [start(300, 640), teleport('T1', 1600, 640, 'nowhere/T9')]) };
    const mistakes = mistakesOf(files);
    expect(mistakes.some((m) => m.startsWith("attic: the file can't be read"))).toBe(true);
    expect(mistakes).toContain('hall: the teleport "T1" leads to "nowhere/T9", which doesn\'t exist. Write it as room/teleport.');
  });
});

describe('Connecting teleports', () => {
  it('allows both ways, one way, and within a room', () => {
    expect(mistakesOf(testRooms())).toEqual([]);
    expect(mistakesOf(one(teleport('A', 400, 200, 'hall/B'), teleport('B', 1200, 200)))).toEqual([]);
  });

  it('reports one that leads nowhere or to itself', () => {
    expect(mistakesOf(one(teleport('A', 400, 200, 'hall/Z')))).toEqual(['hall: the teleport "A" leads to "hall/Z", which doesn\'t exist. Write it as room/teleport.']);
    expect(mistakesOf(one(teleport('A', 400, 200, 'hall')))).toHaveLength(1);
    expect(mistakesOf(one(teleport('A', 400, 200, 'hall/A')))).toEqual(['hall: the teleport "A" leads to itself.']);
  });
});

describe('One start and one exit', () => {
  it('reports two exits with both rooms', () => {
    const files = testRooms();
    files.hall = roomFile(1920, 1280, [start(300, 640), exit(900, 900), teleport('T1', 1600, 640, 'cellar/T1'), teleport('T2', 1600, 1100)]);
    expect(mistakesOf(files)).toEqual(['The world must have one exit, but has 2: cellar (700, 400), hall (900, 900).']);
  });

  it('reports no start and no exit', () => {
    expect(mistakesOf({ hall: roomFile(960, 640, []) })).toEqual(['The world has no start.', 'The world has no exit.']);
  });
});

describe('Room to stand', () => {
  it('reports a teleport in or near a wall, and near the edge', () => {
    const near = (x: number) => mistakesOf(one(wall(600, 100, 20, 200), teleport('A', x, 200)));
    expect(near(610)[0]).toBe('hall: the teleport "A" at (610, 200) must be at least 20 away from every wall and room edge.');
    expect(near(639)[0]).toContain('at least 20');
    expect(near(640)).toEqual([]);
    expect(mistakesOf(one(teleport('A', 19, 100)))[0]).toContain('at least 20');
  });

  it('needs 80 around the start and the exit', () => {
    expect(mistakesOf(one(wall(279, 600, 20, 80)))[0]).toContain('the start at (200, 640) must be at least 80');
    expect(mistakesOf(one(wall(280, 600, 20, 80)))).toEqual([]);
    expect(mistakesOf(one(wall(1601, 600, 20, 80)))[0]).toContain('the exit at (1700, 640) must be at least 80');
  });

  it('needs 20 around an item, also to doors and cracked walls', () => {
    const near = (x: number, ...more: Parameters<typeof one>) => mistakesOf(one(item('speed', x, 200), ...more));
    expect(near(639, wall(600, 100, 20, 200))).toEqual(['hall: the speed item at (639, 200) must be at least 20 away from every wall and room edge.']);
    expect(near(639, item('dynamite', 400, 400), cracked(600, 100, 20, 200))).toHaveLength(1);
    expect(near(639, item('key', 400, 400, 'K'), door(600, 100, 20, 200, 'K'))).toHaveLength(1);
    expect(near(640, wall(600, 100, 20, 200))).toEqual([]);
  });

  it('keeps teleports 100 from each other and from the start and exit', () => {
    expect(mistakesOf(one(teleport('A', 500, 200), teleport('B', 599, 200)))).toEqual(['hall: the teleport "A" and the teleport "B" must be at least 100 apart.']);
    expect(mistakesOf(one(teleport('A', 500, 200), teleport('B', 600, 200)))).toEqual([]);
    expect(mistakesOf(one(teleport('A', 299, 640)))[0]).toContain('the teleport "A" and the start');
    expect(mistakesOf(one(teleport('A', 1700, 741)))).toEqual([]);
  });
});

describe('The world can be completed', () => {
  it('reports an exit behind a wall', () => {
    expect(mistakesOf(one(wall(1000, 0, 20, 1280)))).toEqual(['hall: nobody can reach the exit from the start.']);
  });

  it('counts a way through a teleport', () => {
    expect(mistakesOf(one(wall(1000, 0, 20, 1280), teleport('A', 500, 200, 'hall/B'), teleport('B', 1300, 200)))).toEqual([]);
    // The same teleports the other way round don't help.
    expect(mistakesOf(one(wall(1000, 0, 20, 1280), teleport('A', 500, 200), teleport('B', 1300, 200, 'hall/A')))).toEqual([
      'hall: nobody can reach the teleport "B" from the start.',
      'hall: nobody can reach the exit from the start.',
    ]);
  });

  it('reports a forgotten room', () => {
    expect(mistakesOf({ ...testRooms(), attic: roomFile(960, 640, [teleport('T1', 200, 200, 'hall/T2')]) })).toEqual(['attic: no way leads into this room from the start.']);
  });

  it('needs gaps a character fits through, wherever they are', () => {
    const gap = (width: number, y = 600) => mistakesOf(one(wall(1000, 0, 20, y), wall(1000, y + width, 20, 1280 - y - width)));
    expect(gap(20)).toEqual(['hall: nobody can reach the exit from the start.']);
    expect(gap(27)).toHaveLength(1);
    for (let y = 600; y < 610; y++) expect(gap(40, y)).toEqual([]);
  });

  const across = { door: (key: string, x = 1000) => door(x, 0, 20, 1280, key), cracked: (x = 1000) => cracked(x, 0, 20, 1280) };

  it('opens doors with keys, and cracked walls with dynamite, that can be reached', () => {
    expect(mistakesOf(one(across.door('K'), item('key', 500, 200, 'K')))).toEqual([]);
    expect(mistakesOf(one(across.cracked(), item('dynamite', 500, 200)))).toEqual([]);
    for (let x = 1000; x < 1010; x++) expect(mistakesOf(one(across.door('K', x), item('key', 500, 200, 'K')))).toEqual([]);
  });

  it('takes several steps: dynamite, then the key, then the exit', () => {
    const steps = one(item('dynamite', 400, 200), across.cracked(700), item('key', 900, 200, 'K'), across.door('K', 1200));
    expect(mistakesOf(steps)).toEqual([]);
  });

  it('reports a key behind its own door, and everything else behind it', () => {
    expect(mistakesOf(one(across.door('K'), item('key', 1400, 200, 'K')))).toEqual([
      'hall: nobody can reach the key "K" at (1400, 200) from the start.',
      'hall: nobody can reach the exit from the start.',
    ]);
    expect(mistakesOf(one(across.cracked(), item('dynamite', 1400, 200)))).toHaveLength(2);
  });

  it('opens only the gap itself: a wall next to it, or a second door in it, still blocks', () => {
    expect(mistakesOf(one(across.door('K'), wall(1020, 0, 20, 1280), item('key', 500, 200, 'K')))).toEqual(['hall: nobody can reach the exit from the start.']);
    expect(mistakesOf(one(across.door('K'), across.door('L', 1025), item('key', 500, 200, 'K'), item('key', 1400, 200, 'L')))).toHaveLength(2);
    expect(mistakesOf(one(across.door('K'), across.door('L', 1025), item('key', 500, 200, 'K'), item('key', 500, 400, 'L')))).toEqual([]);
  });

  it('reports a key name nobody has, a cracked wall without dynamite, and too many items', () => {
    expect(mistakesOf(one(door(1000, 100, 20, 100, 'Celar key'), item('key', 500, 200, 'Cellar key')))).toEqual(['hall: the door at (1000, 100) needs the key "Celar key", but no key has that name.']);
    expect(mistakesOf(one(cracked(1000, 100, 20, 100)))).toEqual(['hall: the cracked wall at (1000, 100) needs dynamite, but the world has none.']);
    const many = (n: number) => mistakesOf(one(...Array.from({ length: n }, (_, i) => item('speed', 100 + (i % 20) * 50, 700 + Math.floor(i / 20) * 50))));
    expect(many(200)).toEqual([]);
    expect(many(201)).toEqual(['The world may have 200 items, but has 201.']);
  });

  it('knows that a boss has to be reached first for what it leaves behind', () => {
    const key = appears(item('key', 500, 200, 'K'), 'boss-defeated');
    expect(mistakesOf(one(across.door('K'), key, enemy('boss', 600, 900)))).toEqual([]);
    expect(mistakesOf(one(across.door('K'), key, enemy('boss', 1400, 900)))).toContain('hall: nobody can reach the key "K" at (500, 200) from the start.');
  });

  it('reports what waits for a boss in a room without one, and a wave boss without walls', () => {
    expect(mistakesOf(one(appears(item('key', 500, 200, 'K'), 'boss-defeated'), appears(enemy('chaser', 600, 900), 'boss-half'), appears(ground('ice', 600, 300, 80, 80), 'boss-half')))).toEqual([
      'hall: the key "K" at (500, 200) has "appears", but the room has no boss.',
      'hall: the chaser at (600, 900) has "appears", but the room has no boss.',
      'hall: the ice at (600, 300) has "appears", but the room has no boss.',
    ]);
    expect(mistakesOf(arena(enemy('wave-boss', 1200, 900)))).toEqual(['den: the room of the wave-boss at (1200, 900) has no walls, but players need walls to hide behind.']);
    expect(mistakesOf(arena(enemy('wave-boss', 1200, 900), wall(900, 0, 20, 200)))).toEqual([]);
    expect(mistakesOf(arena(enemy('main-boss', 1200, 900)))[0]).toContain('the room of the main-boss at (1200, 900) has no walls');
    expect(mistakesOf(arena(enemy('charge-boss', 1200, 900)))).toEqual([]);
  });

  it('reports an arena that nobody could leave, or that has the start', () => {
    expect(mistakesOf(arena(enemy('laser-boss', 1200, 900)))).toEqual([]);
    const shut = arena(enemy('laser-boss', 1200, 900));
    shut.den = roomFile(1920, 1280, [teleport('T1', 150, 150), teleport('A', 150, 600, 'den/T1'), enemy('laser-boss', 1200, 900)]);
    expect(mistakesOf(shut)).toEqual(["den: the room of the laser-boss needs a teleport that leads to another room, or players couldn't leave after the fight."]);
    const both = mistakesOf(one(enemy('wave-boss', 1000, 900), wall(900, 0, 20, 200), teleport('A', 600, 300, 'hall/A2'), teleport('A2', 600, 600)));
    expect(both.filter((m) => m.includes('the exit'))).toEqual([]);
    expect(both).toContain("hall: the start can't be in the room of the wave-boss, which nobody can leave during the fight.");
  });

  it('allows the exit in an arena when players can reach the boss and the exit', () => {
    const world = (...den: Parameters<typeof roomFile>[2]) => ({
      hall: roomFile(960, 640, [start(200, 300), teleport('T1', 600, 300, 'den/T1')]),
      den: roomFile(1920, 1280, [teleport('T1', 150, 150, 'hall/T1'), wall(900, 0, 20, 200), exit(1200, 900), ...den]),
    });
    const { world: built, mistakes } = buildWorld(world(enemy('main-boss', 1200, 640)));
    expect(mistakes).toEqual([]);
    expect(built!.exitGuard).toBe(0);
    expect(buildWorld(one()).world!.exitGuard).toBeNull();
    expect(mistakesOf(world(enemy('main-boss', 1600, 640), wall(1400, 0, 20, 1280)))).toContain('den: nobody can reach the exit from the start.');
    expect(mistakesOf(world(enemy('frost-king', 1200, 640), ground('snow', 500, 200, 400, 400), appears(ground('thin-ice', 600, 300, 400, 400), 'boss-half')))).toEqual([]);
    expect(mistakesOf(world(enemy('frost-king', 1600, 640), wall(1400, 0, 20, 1280)))).toContain('den: nobody can reach the exit from the start.');
  });

  it('knows that nobody leaves an arena before they can reach its boss', () => {
    const files = arena(enemy('laser-boss', 1400, 900), door(1000, 0, 20, 1280, 'K'), teleport('T2', 150, 600, 'attic/T1'));
    const attic = roomFile(960, 640, [teleport('T1', 200, 200, 'hall/T1'), item('key', 500, 400, 'K')]);
    const mistakes = mistakesOf({ ...files, attic });
    expect(mistakes).toContain('den: nobody can reach the laser-boss at (1400, 900) from the start.');
    expect(mistakes).toContain('attic: no way leads into this room from the start.');
    expect(mistakesOf({ ...arena(enemy('laser-boss', 600, 900), door(1000, 0, 20, 1280, 'K'), teleport('T2', 150, 600, 'attic/T1')), attic })).toEqual([]);
  });

  it('checks 30 large rooms in under 5 seconds', () => {
    const files: Record<string, string> = {};
    for (let i = 0; i < 30; i++) {
      const walls = Array.from({ length: 100 }, (_, k) => wall(400 + (k % 10) * 850, 300 + Math.floor(k / 10) * 600, 400, 20));
      files[`r${i}`] = roomFile(9600, 6400, [...walls, teleport('in', 150, 150), ...(i < 29 ? [teleport('out', 9400, 6200, `r${i + 1}/in`)] : [exit(9400, 6200)]), ...(i === 0 ? [start(150, 3000)] : []),
        ...[0, 1, 2, 3].map((k) => (k ? enemy('chaser', 1000, 1000 + k * 1000) : enemy(i % 29 ? 'wave-boss' : 'boss', 1000, 1000))), clearedDoor(9200, 0, 20, 6400),
        // Each room's way out is behind a door, whose key is behind a cracked wall.
        door(8000, 0, 20, 6400, `K${i}`), cracked(5000, 0, 20, 6400), item('key', 7000, 200, `K${i}`), item('dynamite', 150, 5000), item('letter', 9000, 200, 'x', 'y')]);
    }
    // Nothing leads into the first room's "in", but it can be walked to.
    const before = performance.now();
    expect(mistakesOf(files)).toEqual([]);
    const took = performance.now() - before;
    console.log(`30 rooms of 10 × 10 screens: ${Math.round(took)} ms`);
    expect(took).toBeLessThan(5000);
  }, 20_000);
});

describe('walls with some doors open', () => {
  it('has every closed one, and is the same list while the same ones are open', () => {
    const { world } = buildWorld(one(door(1000, 100, 20, 100, 'K'), cracked(1200, 100, 20, 100), wall(600, 100, 20, 100), item('key', 500, 500, 'K'), item('dynamite', 400, 400)));
    expect(wallsWith(world!, []).map((w) => w.x)).toEqual([600, 1000, 1200]);
    expect(wallsWith(world!, [])).toBe(wallsWith(world!, []));
    expect(wallsWith(world!, [0]).map((w) => w.x)).toEqual([600, 1200]);
    expect(wallsWith(world!, [0, 1])).toBe(world!.walls);
  });
});

describe('Room for enemies', () => {
  it('reports an enemy next to a teleport or the start, with the teleport\'s name', () => {
    expect(mistakesOf(one(teleport('A', 1000, 200), teleport('B', 200, 200, 'hall/A'), enemy('chaser', 1000, 320)))).toEqual(['hall: the chaser at (1000, 320) must be at least 200 away from the teleport "A".']);
    expect(mistakesOf(one(enemy('shooter', 390, 640)))).toEqual(['hall: the shooter at (390, 640) must be at least 200 away from the start.']);
    expect(mistakesOf(one(enemy('shooter', 400, 640), enemy('chaser', 1700, 640)))).toEqual([]);
  });

  it('reports a boss 30 units from a wall, and other enemies closer than 20', () => {
    expect(mistakesOf(one(wall(900, 0, 20, 400), enemy('boss', 950, 200)))).toEqual(['hall: the boss at (950, 200) must be at least 50 away from every wall and room edge.']);
    expect(mistakesOf(one(wall(900, 0, 20, 400), enemy('chaser', 939, 200)))).toHaveLength(1);
    expect(mistakesOf(one(wall(900, 0, 20, 400), enemy('chaser', 940, 200), enemy('boss', 970, 300)))).toEqual([]);
  });

  it('allows a boss in every room, and reports two in one room, and too many enemies', () => {
    const files = testRooms();
    files.hall = roomFile(1920, 1280, [start(300, 640), enemy('boss', 1000, 900), teleport('T1', 1600, 640, 'cellar/T1'), teleport('T2', 1600, 1100)]);
    files.cellar = roomFile(960, 640, [teleport('T1', 200, 200, 'hall/T1'), teleport('T2', 200, 500, 'hall/T2'), exit(700, 400), enemy('boss', 700, 200)]);
    expect(mistakesOf(files)).toEqual([]);
    expect(mistakesOf(one(enemy('boss', 700, 200), enemy('laser-boss', 1000, 900)))).toContain('hall: a room may have one boss, but has 2: boss (700, 200), laser-boss (1000, 900).');
    const many = (n: number) => mistakesOf(one(...Array.from({ length: n }, (_, i) => enemy('chaser', 600 + (i % 40) * 20, 100 + Math.floor(i / 40) * 20))));
    expect(many(MAX_ALIVE)).toEqual([]);
    expect(many(MAX_ALIVE + 1)).toEqual(['Only 150 enemies can be there from the start, but the world has 151 that neither come in waves nor are called by a boss.']);
    // Those that come later don't count for that.
    const later = (n: number) => mistakesOf(arena(...Array.from({ length: n }, (_, i) => inWave(enemy('runner', 600 + (i % 40) * 20, 100 + Math.floor(i / 40) * 20), 1))));
    expect(later(MAX_ENEMIES)).toEqual([]);
    expect(later(MAX_ENEMIES + 1)).toEqual(['The world may have 400 enemies, but has 401.']);
  });

  it('puts signs anywhere in a room, and moves them along with it', () => {
    const { world, mistakes } = buildWorld({ ...arena(enemy('chaser', 1200, 900), wall(300, 0, 20, 200), sign(150, 150, 'on the teleport'), sign(325, 100, 'by the wall')) });
    expect(mistakes).toEqual([]);
    expect(world!.signs.map((p) => [p.x, p.text])).toEqual([[150, 'on the teleport'], [325, 'by the wall']]);
  });

  it('reports a practice room without enemies, or with a boss or waves', () => {
    const practice = (...objects: Parameters<typeof roomFile>[2]) =>
      mistakesOf({ ...arena(), den: roomFile(1920, 1280, [teleport('T1', 150, 150, 'hall/T1'), wall(900, 0, 20, 200), ...objects], mapProps({ practice: true })) });
    expect(practice(enemy('chaser', 1200, 900))).toEqual([]);
    expect(practice()).toEqual(['den: a practice room needs at least one enemy.']);
    expect(practice(enemy('wave-boss', 1200, 900))).toEqual(["den: the wave-boss at (1200, 900) can't be in a practice room."]);
    expect(practice(inWave(enemy('chaser', 1200, 900), 1))).toEqual(['den: the chaser at (1200, 900) can\'t be in a practice room with "wave".']);
  });
});

describe('Enemies and the way to the exit', () => {
  const shut = clearedDoor(1000, 0, 20, 1280);
  it('goes through a door for a cleared room when every enemy there can be reached', () => {
    expect(mistakesOf(one(shut, enemy('chaser', 600, 200), enemy('boss', 700, 900)))).toEqual([]);
  });

  it('reports an enemy behind the door it opens, and everything behind that door', () => {
    expect(mistakesOf(one(shut, enemy('chaser', 600, 200), enemy('chaser', 1300, 200)))).toEqual([
      'hall: nobody can reach the chaser at (1300, 200) from the start.',
      'hall: nobody can reach the exit from the start.',
    ]);
  });

  it('reports an enemy that is walled in, and a door in a room without enemies', () => {
    expect(mistakesOf(one(wall(1300, 0, 20, 220), wall(1300, 200, 620, 20), enemy('shooter', 1500, 100)))).toEqual(['hall: nobody can reach the shooter at (1500, 100) from the start.']);
    expect(mistakesOf(one(shut))).toContain('hall: the door at (1000, 0) opens when the room is cleared, but the room has no enemies.');
  });
});

describe('the walls of one room', () => {
  it('are the same list until a door of that room opens, and come back for the same doors', () => {
    const files = testRooms();
    files.hall = roomFile(1920, 1280, [start(300, 640), cracked(600, 0, 20, 100), cracked(700, 0, 20, 100), item('dynamite', 300, 900), teleport('T1', 1600, 640, 'cellar/T1'), teleport('T2', 1600, 1100)]);
    files.cellar = roomFile(960, 640, [teleport('T1', 200, 200, 'hall/T1'), teleport('T2', 200, 500, 'hall/T2'), exit(700, 400), cracked(500, 0, 20, 100)]);
    const world = buildWorld(files).world!;
    // Gate 0 is the cellar's, 1 and 2 the hall's.
    const closed = roomWallsWith(world, 1, []);
    expect(closed).toHaveLength(2);
    expect(roomWallsWith(world, 1, [0])).toBe(closed);
    expect(roomWallsWith(world, 1, [0, 2])).toHaveLength(1);
    expect(roomWallsWith(world, 1, [])).toBe(closed);
    expect(roomWallsWith(world, 0, [0])).toEqual([]);
  });
});

describe('Fight rooms and shops in the world', () => {
  /** `pit` with these things and a way back, and the hall where the adventure starts. */
  const withPit = (pit: Parameters<typeof roomFile>[2], hall: Parameters<typeof roomFile>[2] = []) => ({
    hall: roomFile(1920, 1280, [start(200, 640), exit(1700, 640), teleport('T1', 600, 200, 'pit/T1'), ...hall]),
    pit: roomFile(1920, 640, [teleport('T1', 150, 320, 'hall/T1'), ...pit]),
  });
  const chaser = (x: number, wave: number, y = 320) => inWave(enemy('chaser', x, y), wave);

  it('makes a room with waves a fight room, whose ways out are closed', () => {
    const { world, mistakes } = buildWorld(withPit([chaser(800, 1), chaser(900, 2), chaser(1000, 2), teleport('A', 1500, 200, 'pit/B'), teleport('B', 1700, 200)]));
    expect(mistakes).toEqual([]);
    expect(world!.rooms.map((r) => r.waves)).toEqual([0, 2]);
    expect(world!.teleports.map((t) => [t.key, t.closedBy])).toEqual([['hall/T1', null], ['pit/T1', 1], ['pit/A', null], ['pit/B', null]]);
  });

  it('reports a forgotten wave, a gap, a boss, a shop, the start and no way out', () => {
    expect(mistakesOf(withPit([chaser(800, 1), enemy('chaser', 900, 320)]))).toEqual(['pit: the chaser at (900, 320) needs the property "wave", as the others in this room have.']);
    expect(mistakesOf(withPit([chaser(800, 1), chaser(900, 3)]))).toEqual(['pit: wave 2 has no enemies, but there is a wave 3.']);
    expect(mistakesOf(withPit([chaser(800, 1), enemy('boss', 1300, 320)]))).toEqual(["pit: the boss at (1300, 320) can't be in a room whose enemies come in waves."]);
    expect(mistakesOf(withPit([chaser(800, 1), shop(1300, 320)]))).toEqual(["pit: the shop at (1300, 320) can't be in a room whose enemies come in waves."]);
    expect(mistakesOf(one(chaser(900, 1)))).toEqual(expect.arrayContaining(["hall: the start at (200, 640) can't be in a room whose enemies come in waves.", "hall: a room whose enemies come in waves needs a teleport that leads to another room, or players couldn't leave after the fight."]));
  });

  it('knows that nobody leaves a fight room before they can reach all its enemies', () => {
    const files = withPit([chaser(800, 1), chaser(1700, 1), door(1500, 0, 20, 640, 'Red key'), teleport('T2', 150, 500, 'attic/T1')]);
    const attic = roomFile(960, 640, [teleport('T1', 200, 200), item('key', 700, 300, 'Red key')]);
    const mistakes = mistakesOf({ ...files, attic });
    expect(mistakes).toContain('pit: nobody can reach the chaser at (1700, 320) from the start.');
    expect(mistakes.join('\n')).toMatch(/attic/);
  });

  it('places shops, and reports one that is too close to something, in an arena, or walled in', () => {
    const { world, mistakes } = buildWorld(one(shop(900, 640), shop(900, 1000)));
    expect(mistakes).toEqual([]);
    expect(world!.shops).toEqual([{ x: 900, y: 640 }, { x: 900, y: 1000 }]);
    expect(mistakesOf(one(shop(900, 70)))).toEqual(['hall: the shop at (900, 70) must be at least 80 away from every wall and room edge.']);
    expect(mistakesOf(one(shop(900, 640), wall(970, 600, 20, 80)))).toHaveLength(1);
    expect(mistakesOf(one(shop(290, 640)))).toEqual(['hall: the shop and the start must be at least 100 apart.']);
    expect(mistakesOf(one(shop(900, 640), teleport('A', 900, 730)))).toHaveLength(1);
    expect(mistakesOf(one(shop(900, 640), enemy('chaser', 1090, 640)))).toEqual(['hall: the chaser at (1090, 640) must be at least 200 away from the shop.']);
    expect(mistakesOf(withPit([enemy('laser-boss', 1300, 320), shop(700, 320)]))).toEqual(["pit: the shop can't be in the room of the laser-boss, which nobody can leave during the fight."]);
    expect(mistakesOf(one(shop(900, 1000), wall(700, 800, 400, 20), wall(700, 1200, 400, 20), wall(700, 800, 20, 420), wall(1080, 800, 20, 420)))).toEqual(['hall: nobody can reach the shop at (900, 1000) from the start.']);
  });
});

describe('Ground', () => {
  it('cuts breaking ice into plates, and moves everything along with its room', () => {
    const { world, mistakes } = buildWorld({ ...testRooms(), cellar: roomFile(960, 640, [teleport('T1', 200, 200, 'hall/T1'), teleport('T2', 200, 500, 'hall/T2'), exit(700, 400), ground('ice', 300, 0, 100, 100)]),
      hall: roomFile(1920, 1280, [start(300, 640), teleport('T1', 1600, 640, 'cellar/T1'), teleport('T2', 1600, 1100), ground('thin-ice', 600, 200, 240, 160), ground('snow', 840, 200, 100, 160)]) });
    expect(mistakes).toEqual([]);
    const hall = world!.rooms[1]!;
    expect(world!.rooms.map((r) => r.icy)).toEqual([true, false]);
    expect(world!.ground.map((g) => [g.kind, g.x - (g.kind === 'ice' ? 0 : hall.x)])).toEqual([['ice', 300], ['thin-ice', 600], ['snow', 840]]);
    expect(world!.plates).toHaveLength(6);
    expect(world!.plates[4]).toMatchObject({ x: hall.x + 680, y: 280, w: 80, h: 80 });
  });

  it('reports two that overlap with both places, and breaking ice near a teleport, the start, the exit or a shop', () => {
    expect(mistakesOf(one(ground('snow', 400, 200, 100, 100), ground('ice', 490, 250, 100, 100)))).toEqual(['hall: the snow at (400, 200) and the ice at (490, 250) overlap.']);
    expect(mistakesOf(one(ground('thin-ice', 800, 200, 80, 80), teleport('A', 840, 240)))).toEqual(['hall: the teleport "A" at (840, 240) must be at least 20 away from the thin-ice at (800, 200).']);
    expect(mistakesOf(one(ground('thin-ice', 800, 200, 80, 80), teleport('A', 900, 240)))).toEqual([]);
    expect(mistakesOf(one(ground('thin-ice', 250, 600, 80, 80)))).toEqual(['hall: the start at (200, 640) must be at least 80 away from the thin-ice at (250, 600).']);
    expect(mistakesOf(one(ground('thin-ice', 1560, 600, 80, 80)))).toHaveLength(1);
    expect(mistakesOf(one(ground('thin-ice', 800, 200, 80, 80), shop(950, 240)))).toHaveLength(1);
    // Snow and ice may be anywhere, also under walls, signs, items and enemies.
    expect(mistakesOf(one(ground('ice', 0, 0, 1920, 1280), wall(600, 0, 20, 400), enemy('chaser', 900, 640), item('speed', 300, 300)))).toEqual([]);
  });
});

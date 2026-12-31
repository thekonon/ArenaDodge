import { describe, expect, it } from 'vitest';
import { exit, roomFile, start, teleport, testRooms, wall } from './testRooms';
import { buildWorld, roomAt, ROOM_GAP } from './world';

const mistakesOf = (files: Record<string, string>) => buildWorld(files).mistakes;
/** One room with a start on the left and an exit on the right, and these things too. */
const one = (...more: Parameters<typeof roomFile>[2]) => ({ hall: roomFile(1920, 1280, [start(200, 640), exit(1700, 640), ...more]) });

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
    expect(world!.teleports.find((t) => t.key === 'hall/T1')).toEqual({ key: 'hall/T1', to: 'cellar/T1', x: hall!.x + 1600, y: 640 });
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

  it('checks 30 large rooms in under 5 seconds', () => {
    const files: Record<string, string> = {};
    for (let i = 0; i < 30; i++) {
      const walls = Array.from({ length: 100 }, (_, k) => wall(400 + (k % 10) * 850, 300 + Math.floor(k / 10) * 600, 400, 20));
      files[`r${i}`] = roomFile(9600, 6400, [...walls, teleport('in', 150, 150), ...(i < 29 ? [teleport('out', 9400, 6200, `r${i + 1}/in`)] : [exit(9400, 6200)]), ...(i === 0 ? [start(150, 3000)] : [])]);
    }
    // Nothing leads into the first room's "in", but it can be walked to.
    const before = performance.now();
    expect(mistakesOf(files)).toEqual([]);
    const took = performance.now() - before;
    console.log(`30 rooms of 10 × 10 screens: ${Math.round(took)} ms`);
    expect(took).toBeLessThan(5000);
  }, 20_000);
});

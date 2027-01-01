import { describe, expect, it } from 'vitest';
import { block, cracked, door, enemy, exit, gate, ground, inWave, item, lever, plate, puzzleDoor, roomFile, shop, spot, start, target, teleport, type TestObject, wall } from './testRooms';
import { buildWorld } from './world';

/** `yard` with these things, entered at its start or from `den` by T1; `den` has the exit. */
const mistakesOf = (...things: TestObject[]) =>
  buildWorld({
    den: roomFile(960, 640, [teleport('T1', 150, 150, 'yard/T1'), exit(800, 500)]),
    yard: roomFile(1920, 1280, [start(100, 1180), teleport('T1', 1820, 1180, 'den/T1'), ...things]),
  }).mistakes;
/** A closed corner at the top right behind a door at (1500, 200). */
const VAULT = [wall(1500, 0, 20, 200), wall(1500, 280, 20, 120), wall(1520, 380, 400, 20)];
const DOOR = puzzleDoor('p', 1500, 200, 20, 80);
const LOOT = item('speed', 1700, 200);

describe('Puzzles in a room file, parts that belong together', () => {
  it('reports a missing and a double number of plates', () => {
    expect(mistakesOf(...VAULT, DOOR, plate('p', 1, 300, 600), plate('p', 2, 500, 600), plate('p', 4, 700, 600))).toEqual(['yard: the puzzle "p" has no plate with "order" 3, but one with 4.']);
    expect(mistakesOf(...VAULT, DOOR, plate('p', 1, 300, 600), plate('p', 1, 500, 600))).toEqual(['yard: the puzzle "p" has 2 plates with "order" 1: (300, 600), (500, 600).']);
    expect(mistakesOf(...VAULT, DOOR, plate('p', 1, 300, 600))).toEqual(['yard: the puzzle "p" has only one plate, but it needs at least 2.']);
  });

  it('reports a puzzle without a door and a door without a puzzle', () => {
    expect(mistakesOf(target('p', 300, 300), target('p', 500, 300), target('p', 700, 300))).toEqual(['yard: the puzzle "p" needs a door with "puzzle" = "p".']);
    expect(mistakesOf(...VAULT, DOOR)[0]).toBe('yard: the door at (1500, 200) belongs to the puzzle "p", but the room has none with that name.');
  });

  it('reports a lever with an unknown gate, a gate without a lever, and more than 6 levers', () => {
    expect(mistakesOf(gate('a', 600, 0, 20, 80), lever('a, b', 500, 500))).toEqual(['yard: the lever at (500, 500) has the gate "b", but the room has no gate with that name.']);
    expect(mistakesOf(gate('a', 600, 0, 20, 80))).toEqual(['yard: no lever opens or closes the gate "a" at (600, 0).']);
    const levers = (n: number) => mistakesOf(gate('a', 600, 0, 20, 80), ...Array.from({ length: n }, (_, i) => lever('a', 200 + i * 100, 500)));
    expect(levers(6)).toEqual([]);
    expect(levers(7)).toEqual(['yard: a room can have 6 levers, but this one has 7.']);
  });

  it('reports too few blocks, blocks without any use, different times, and what lies too near to something', () => {
    expect(mistakesOf(...VAULT, DOOR, block('p', 600, 600), spot('p', 800, 600), spot('p', 800, 800))).toContain('yard: the puzzle "p" has 2 spots, but only 1 blocks.');
    expect(mistakesOf(...VAULT, DOOR, block('p', 600, 600))).toEqual(['yard: the puzzle "p" has blocks, but no spot for them, no plate and no target.']);
    expect(mistakesOf(...VAULT, DOOR, target('p', 300, 300, 4), target('p', 500, 300, 6), target('p', 700, 300))).toEqual(['yard: the targets of the puzzle "p" have different "seconds": 4, 6.']);
    for (const near of [wall(630, 600, 100, 20), shop(620, 660 - 5), ground('thin-ice', 560, 560, 80, 80), plate('p', 1, 585, 620), item('speed', 590, 590)]) {
      expect(mistakesOf(...VAULT, DOOR, block('p', 600, 600), spot('p', 800, 600), near).join()).toContain('the block at (600, 600)');
    }
    expect(mistakesOf(...VAULT, DOOR, target('p', 1490, 100))[0]).toContain('the target at (1490, 100) must be at least 20 away');
    expect(mistakesOf(...VAULT, DOOR, plate('p', 1, 300, 600), plate('p', 2, 350, 600))[0]).toContain('must be at least 60 apart');
    expect(mistakesOf(...VAULT, DOOR, block('p', 600, 600), spot('p', 800, 600), inWave(enemy('chaser', 1000, 900), 1))).toContain("yard: blocks can't be in a room with a boss or with enemies that come in waves.");
  });
});

describe('Puzzles that can be solved', () => {
  it('are fine, and what lies behind their doors can be reached', () => {
    expect(mistakesOf(...VAULT, DOOR, LOOT, plate('p', 1, 300, 600), plate('p', 2, 500, 600))).toEqual([]);
    expect(mistakesOf(...VAULT, DOOR, LOOT, target('p', 300, 300))).toEqual([]);
    expect(mistakesOf(...VAULT, DOOR, LOOT, block('p', 600, 600), spot('p', 840, 400), block('p', 400, 600), spot('p', 200, 840), target('p', 300, 300), target('p', 500, 300))).toEqual([]);
  });

  it('a plate that nobody gets to is reported, and everything behind the door', () => {
    expect(mistakesOf(...VAULT, DOOR, LOOT, plate('p', 1, 300, 600), plate('p', 2, 1700, 100))).toEqual([
      'yard: nobody can reach the speed item at (1700, 200) from the start.',
      'yard: nobody can reach the plate at (1700, 100) from the start.',
    ]);
  });

  it('a target that is walled in is reported, one behind a gap in a wall is fine', () => {
    const round = (gap: number) => [wall(400, 200, 200, 20), wall(400, 380, 200, 20), wall(400, 220, 20, 160), wall(580, 220, 20, 80 - gap / 2), wall(580, 300 + gap / 2, 20, 80 - gap / 2)];
    expect(mistakesOf(...VAULT, DOOR, ...round(0), target('p', 500, 300))).toEqual(['yard: nobody can hit the target at (500, 300) from where players can get to.']);
    expect(mistakesOf(...VAULT, DOOR, ...round(20), target('p', 500, 300))).toEqual([]);
  });

  it('a block in a corner is reported, as is one that nobody gets behind', () => {
    expect(mistakesOf(...VAULT, DOOR, block('p', 0, 0), spot('p', 400, 400))).toEqual(['yard: one player can\'t push blocks onto all spots of the puzzle "p".']);
    // Along the top wall it can only go left and right.
    expect(mistakesOf(...VAULT, DOOR, block('p', 400, 0), spot('p', 400, 400))).toHaveLength(1);
    expect(mistakesOf(...VAULT, DOOR, block('p', 400, 0), spot('p', 800, 0))).toEqual([]);
    const corridor = [wall(200, 180, 900, 20), wall(200, 240, 900, 20)];
    for (const x of [400, 800]) expect(mistakesOf(...VAULT, DOOR, ...corridor, block('p', 600, 200), spot('p', x, 200))).toEqual([]);
    // With one end closed nobody gets behind it. Nor does following it count: when it goes back, they would be shut in.
    for (const x of [400, 800]) expect(mistakesOf(...VAULT, DOOR, ...corridor, wall(180, 180, 20, 80), block('p', 600, 200), spot('p', x, 200))).toContain('yard: one player can\'t push blocks onto all spots of the puzzle "p".');
  });

  it('a block puzzle too large to be tried out is reported as such', () => {
    // The last one can never leave the top wall, but it takes too long to find that out.
    const blocks = [0, 1, 2, 3, 4].map((i) => block('p', 400 + i * 120, i < 4 ? 600 : 0));
    const spots = [0, 1, 2, 3, 4].map((i) => spot('p', 400 + i * 120, 800));
    expect(mistakesOf(...VAULT, DOOR, ...blocks, ...spots)).toEqual([expect.stringContaining('can lie in too many ways to try them all out')]);
    expect(mistakesOf(...VAULT, DOOR, ...blocks.slice(0, 4), ...spots.slice(0, 4))).toEqual([]);
  });

  it('spots that would close off a part of the room are reported', () => {
    const wallAcross = [wall(800, 0, 20, 600), wall(800, 640, 20, 640)];
    expect(mistakesOf(wall(1500, 380, 420, 20), wall(1500, 0, 20, 200), wall(1500, 280, 20, 120), DOOR, ...wallAcross.map((w) => ({ ...w, w: 40 })), block('p', 600, 600), spot('p', 800, 600))).toEqual(['yard: with blocks on all spots of the puzzle "p" a part of the room would be closed off.']);
  });

  it('a key behind the door of a puzzle whose plates are behind the door for that key is reported with them', () => {
    const second = [wall(900, 0, 20, 200), wall(900, 280, 20, 120), wall(900, 380, 400, 20), wall(1280, 0, 20, 400), door(900, 200, 20, 80, 'K')];
    const plates = [plate('p', 1, 1000, 100), plate('p', 2, 1100, 100)];
    expect(mistakesOf(...VAULT, DOOR, ...second, item('key', 1700, 200, 'K'), ...plates)).toEqual([
      'yard: nobody can reach the key "K" at (1700, 200) from the start.',
      'yard: nobody can reach the plate at (1000, 100) from the start.',
      'yard: nobody can reach the plate at (1100, 100) from the start.',
    ]);
    expect(mistakesOf(...VAULT, DOOR, ...second, item('key', 300, 200, 'K'), ...plates)).toEqual([]);
  });
});

describe('Nobody is locked in', () => {
  /** The vault with a gate instead of a door. */
  const A = gate('a', 1500, 200, 20, 80);

  it('a gate that a lever outside closes is reported, unless there is one inside too', () => {
    expect(mistakesOf(...VAULT, A, LOOT, lever('a', 600, 600))).toEqual([
      'yard: a player can be locked in behind the gate "a" (1500, 200): with some levers flipped there is no way to a teleport, and no lever in there that opens one.',
    ]);
    expect(mistakesOf(...VAULT, A, LOOT, lever('a', 600, 600), lever('a', 1600, 100))).toEqual([]);
    // Another way out does as well.
    expect(mistakesOf(...VAULT, A, LOOT, lever('a', 600, 600), teleport('T2', 1700, 300, 'den/T1'))).toEqual([]);
  });

  it('holds before any door is open, even if a door is a second way out later', () => {
    const things = [wall(1500, 0, 20, 200), wall(1500, 280, 20, 120), wall(1600, 380, 320, 20), A, lever('a', 600, 600), door(1520, 380, 80, 20, 'K'), item('key', 300, 300, 'K')];
    expect(mistakesOf(...things)).toHaveLength(1);
    expect(mistakesOf(...things, lever('a', 1600, 100))).toEqual([]);
  });

  it('finds the way through several settings, and reports what no setting opens', () => {
    // Two rooms in a row: the first gate is open at first, the second opens only when the first closes.
    const row = [wall(1000, 0, 20, 200), wall(1000, 280, 20, 120), wall(1000, 380, 500, 20), gate('b', 1000, 200, 20, 80, true)];
    const ok = [...VAULT, ...row, A, LOOT, lever('a,b', 1200, 100), lever('a,b', 1600, 100)];
    expect(mistakesOf(...ok)).toEqual([]);
    // Without a lever in the first of them, nobody gets on.
    expect(mistakesOf(...VAULT, ...row, A, LOOT, lever('a,b', 600, 600))).toContain('yard: nobody can reach the speed item at (1700, 200) from the start.');
    expect(mistakesOf(...VAULT, A, lever('a', 1600, 100))).toEqual(['yard: nobody can reach the lever at (1600, 100) from the start.']);
  });

  it('is quick with the most levers', () => {
    const before = performance.now();
    mistakesOf(...Array.from({ length: 6 }, (_, i) => [wall(300 + i * 200, 0, 20, 600), wall(300 + i * 200, 680, 20, 600), gate(`g${i}`, 300 + i * 200, 600, 20, 80), lever(`g${i},g${(i + 1) % 6}`, 200 + i * 200, 900)]).flat());
    expect(performance.now() - before).toBeLessThan(3000);
  });

  it('leaves cracked walls and doors as they were', () => {
    expect(mistakesOf(...VAULT, cracked(1500, 200, 20, 80), LOOT, item('dynamite', 300, 300))).toEqual([]);
  });
});

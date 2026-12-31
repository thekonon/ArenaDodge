import { describe, expect, it } from 'vitest';
import { readRoom } from './room';
import { exit, roomFile, start, teleport, wall } from './testRooms';

const mistakesOf = (text: string, id = 'cellar') => readRoom(id, text).mistakes;

describe('One Tiled file per room', () => {
  it('has the size of the map in tiles times the tile size', () => {
    const { room, mistakes } = readRoom('cellar', roomFile(0, 0, [], { width: 48, height: 32, tilewidth: 40, tileheight: 40 }));
    expect(mistakes).toEqual([]);
    expect(room).toMatchObject({ id: 'cellar', w: 1920, h: 1280 });
  });

  it('reports a room that is too small or too big, and allows one screen and 10 × 10 screens', () => {
    expect(mistakesOf(roomFile(800, 600, []))).toEqual(['cellar: the room is 800 × 600, but must be from 960 × 640 to 9600 × 6400.']);
    expect(mistakesOf(roomFile(9620, 640, []))).toHaveLength(1);
    expect(mistakesOf(roomFile(960, 640, []))).toEqual([]);
    expect(mistakesOf(roomFile(9600, 6400, []))).toEqual([]);
  });

  it('reports a file name with other characters', () => {
    expect(mistakesOf(roomFile(960, 640, []), 'My Room')[0]).toContain('My Room: the file name may only have');
  });

  it.each(['', 'not json', '[]', 'null', '{"layers":5}', '<map/>'])('reports text that is no map: %s', (text) => {
    const { room, mistakes } = readRoom('cellar', text);
    expect(room).toBeNull();
    expect(mistakes).toHaveLength(1);
    expect(mistakes[0]).toContain("cellar: the file can't be read");
  });

  it('reports an infinite and a non-orthogonal map', () => {
    expect(mistakesOf(roomFile(960, 640, [], { infinite: true }))[0]).toContain('fixed size');
    expect(mistakesOf(roomFile(960, 640, [], { orientation: 'hexagonal' }))[0]).toContain('orthogonal');
  });
});

describe('Room name', () => {
  it('is the title, or the id without one', () => {
    expect(readRoom('cellar', roomFile(960, 640, [], {}, 'The Cellar')).room?.title).toBe('The Cellar');
    expect(readRoom('cellar', roomFile(960, 640, [])).room?.title).toBe('cellar');
  });

  it('is at most 20 characters', () => {
    expect(mistakesOf(roomFile(960, 640, [], {}, 'x'.repeat(20)))).toEqual([]);
    expect(mistakesOf(roomFile(960, 640, [], {}, 'x'.repeat(21)))[0]).toContain('longer than 20');
  });
});

describe('Objects in a room', () => {
  it('reads walls, starts, teleports and exits', () => {
    const { room, mistakes } = readRoom('cellar', roomFile(1920, 1280, [wall(400, 200, 300, 20), start(100, 100), teleport('T1', 500, 600, 'hall/T1'), teleport('T2', 700, 600), exit(900, 900)]));
    expect(mistakes).toEqual([]);
    expect(room).toMatchObject({
      walls: [{ x: 400, y: 200, w: 300, h: 20 }],
      starts: [{ x: 100, y: 100 }],
      exits: [{ x: 900, y: 900 }],
      teleports: [{ name: 'T1', x: 500, y: 600, to: 'hall/T1' }, { name: 'T2', x: 700, y: 600, to: null }],
    });
  });

  it('accepts the class in `class` as well as `type`', () => {
    const { room, mistakes } = readRoom('cellar', roomFile(960, 640, [{ x: 100, y: 100, w: 50, h: 50, more: { class: 'wall' } }]));
    expect(mistakes).toEqual([]);
    expect(room?.walls).toHaveLength(1);
  });

  it('reports a misspelled class and a missing one, with the classes that exist', () => {
    expect(mistakesOf(roomFile(960, 640, [{ cls: 'tleport', x: 400, y: 300 }, { x: 10, y: 20 }]))).toEqual([
      'cellar: the object at (400, 300) has the class "tleport". Classes are: wall, start, teleport, exit.',
      'cellar: the object at (10, 20) has no class. Classes are: wall, start, teleport, exit.',
    ]);
  });

  it('reports walls that are rotated or no rectangles', () => {
    for (const more of [{ rotation: 45 }, { ellipse: true }, { polygon: [] }, { point: true }, { gid: 3 }, { width: 0 }]) {
      expect(mistakesOf(roomFile(960, 640, [{ ...wall(100, 100, 50, 50), more }]))[0]).toContain('must be a rectangle');
    }
  });

  it('cuts a wall off at the room edge, and reports one outside', () => {
    expect(readRoom('cellar', roomFile(960, 640, [wall(-50, 600, 100, 100)])).room?.walls).toEqual([{ x: 0, y: 600, w: 50, h: 40 }]);
    expect(mistakesOf(roomFile(960, 640, [wall(2000, 0, 10, 10)]))[0]).toContain('outside the room');
  });

  it('uses the centre of a shape for a start, teleport or exit', () => {
    const shape = (more: Record<string, unknown>) => readRoom('cellar', roomFile(960, 640, [{ cls: 'start', x: 100, y: 100, w: 40, h: 20, more: { point: undefined, ...more } }])).room!.starts[0]!;
    expect(shape({ ellipse: true })).toEqual({ x: 120, y: 110 });
    expect(shape({ gid: 1 })).toEqual({ x: 120, y: 90 });
    const turned = shape({ rotation: 90 });
    expect(turned.x).toBeCloseTo(90);
    expect(turned.y).toBeCloseTo(120);
  });

  it('counts hidden layers, groups and layer offsets, and skips tile and image layers', () => {
    const inner = { type: 'objectgroup', visible: false, offsetx: 10, offsety: 5, objects: [{ type: 'wall', x: 100, y: 100, width: 20, height: 20 }] };
    const layers = [{ type: 'tilelayer', data: [1, 2] }, { type: 'imagelayer', image: 'x.png' }, { type: 'group', offsetx: 100, layers: [inner] }];
    const { room, mistakes } = readRoom('cellar', roomFile(960, 640, [], { layers }));
    expect(mistakes).toEqual([]);
    expect(room?.walls).toEqual([{ x: 210, y: 105, w: 20, h: 20 }]);
  });

  it('reports a template object and teleports without a name or with the same one', () => {
    expect(mistakesOf(roomFile(960, 640, [{ cls: 'wall', x: 1, y: 2, more: { template: 'a.tj' } }]))[0]).toContain('template');
    expect(mistakesOf(roomFile(960, 640, [{ cls: 'teleport', x: 100, y: 100 }]))[0]).toContain('needs a name');
    expect(mistakesOf(roomFile(960, 640, [teleport('A', 100, 100), teleport('A', 300, 100)]))[0]).toContain('two teleports called "A"');
  });
});

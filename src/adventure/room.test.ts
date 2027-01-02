import { describe, expect, it } from 'vitest';
import { readRoom } from './room';
import { buildWorld } from './world';
import { appears, block, clearedDoor, cracked, door, enemy, exit, gate, ground, inWave, item, lever, mapProps, plate, puzzleDoor, roomFile, shop, sign, spot, start, target, teleport, wall } from './testRooms';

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
      'cellar: the object at (400, 300) has the class "tleport". Classes are: wall, door, cracked-wall, gate, block, spot, ground, start, teleport, exit, item, enemy, shop, craftsman, plate, target, lever, volcano, sign.',
      'cellar: the object at (10, 20) has no class. Classes are: wall, door, cracked-wall, gate, block, spot, ground, start, teleport, exit, item, enemy, shop, craftsman, plate, target, lever, volcano, sign.',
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

describe('Items in a room', () => {
  const inRoom = (...objects: Parameters<typeof roomFile>[2]) => readRoom('cellar', roomFile(960, 640, objects));

  it('reads every kind, and a name only where it means something', () => {
    const { room, mistakes } = inRoom(
      item('speed', 100, 100, 'my note'), item('attack-speed', 200, 100), item('key', 300, 100, 'Cellar key'), item('dynamite', 400, 100), item('turret', 500, 100),
    );
    expect(mistakes).toEqual([]);
    expect(room!.items.map((i) => [i.kind, i.name, i.x])).toEqual([['speed', '', 100], ['attack-speed', '', 200], ['key', 'Cellar key', 300], ['dynamite', '', 400], ['turret', '', 500]]);
  });

  it('reads a weapon, in a room with or without a boss', () => {
    const { room, mistakes } = inRoom(item('laser-bot', 100, 100), item('blast-wave', 200, 100), item('ring-cannon', 300, 100), item('dash', 400, 100), item('ricochet', 500, 100), item('frost-rounds', 600, 100));
    expect([mistakes, room!.items.map((i) => i.kind)]).toEqual([[], ['laser-bot', 'blast-wave', 'ring-cannon', 'dash', 'ricochet', 'frost-rounds']]);
  });

  it("keeps a letter's text exactly as written, with its lines and special characters", () => {
    const text = '  Dear friend,\n\n<b>Run!</b> & "hide" 🔑\n– A.';
    expect(inRoom(item('letter', 100, 100, 'Torn note', text)).room!.items[0]).toMatchObject({ kind: 'letter', name: 'Torn note', text });
    expect(inRoom(item('letter', 100, 100, '', 'one\r\ntwo')).room!.items[0]).toMatchObject({ name: 'Letter', text: 'one\ntwo' });
  });

  it('reports an unknown or missing kind with the kinds that exist', () => {
    expect(inRoom(item('axe', 100, 200), { cls: 'item', x: 10, y: 20 }).mistakes).toEqual([
      'cellar: the item at (100, 200) has the kind "axe". Kinds are: speed, attack-speed, key, dynamite, turret, letter, heart, piercing, shield, heavy-rounds, laser-bot, blast-wave, ring-cannon, dash, ricochet, frost-rounds, steel, crystal, feather, hide, iron, gem, shotgun, sniper-rifle, storm-staff, fire-staff, sword, spear, google-blaster, leather-cap, shoulder-pads, leather-vest, leather-boots.',
      'cellar: the item at (10, 20) has no property "kind". Kinds are: speed, attack-speed, key, dynamite, turret, letter, heart, piercing, shield, heavy-rounds, laser-bot, blast-wave, ring-cannon, dash, ricochet, frost-rounds, steel, crystal, feather, hide, iron, gem, shotgun, sniper-rifle, storm-staff, fire-staff, sword, spear, google-blaster, leather-cap, shoulder-pads, leather-vest, leather-boots.',
    ]);
  });

  it('reports a letter without text, a key without a name, and what is too long', () => {
    expect(inRoom(item('letter', 100, 100)).mistakes).toEqual(['cellar: the letter at (100, 100) needs the property "text" with what it says.']);
    expect(inRoom(item('letter', 100, 100, 'x', ' \n ')).mistakes).toHaveLength(1);
    expect(inRoom(item('key', 100, 100)).mistakes).toEqual(['cellar: the key at (100, 100) needs a name.']);
    expect(inRoom(item('key', 100, 100, 'x'.repeat(24)), item('letter', 200, 100, 'a', '🔑'.repeat(1000))).mistakes).toEqual([]);
    expect(inRoom(item('key', 100, 100, 'x'.repeat(25))).mistakes[0]).toContain('longer than 24');
    expect(inRoom(item('letter', 100, 100, 'a', 'x'.repeat(1001))).mistakes[0]).toContain('longer than 1000');
  });
});

describe('Doors and cracked walls in a room', () => {
  it('reads them as rectangles', () => {
    const { room, mistakes } = readRoom('cellar', roomFile(960, 640, [door(100, 0, 20, 80, 'Cellar key'), cracked(300, 600, 20, 80)]));
    expect(mistakes).toEqual([]);
    expect(room!.gates).toEqual([{ x: 100, y: 0, w: 20, h: 80, opens: 'key', key: 'Cellar key' }, { x: 300, y: 600, w: 20, h: 40, opens: 'blast', key: null }]);
  });

  it('reports a door without a key, and rotated ones', () => {
    expect(mistakesOf(roomFile(960, 640, [{ ...door(100, 0, 20, 80, ''), props: {} }]))).toEqual(['cellar: the door at (100, 0) needs the property "key" with the name of its key, "puzzle" with the name of a puzzle in this room, or "opens" with the value "cleared".']);
    expect(mistakesOf(roomFile(960, 640, [{ ...cracked(100, 0, 20, 80), more: { rotation: 10 } }]))[0]).toContain('the cracked wall at (100, 0) must be a rectangle');
  });

  it('reads a door for a cleared room, and reports both ways to open or an unknown one', () => {
    const { room, mistakes } = readRoom('cellar', roomFile(960, 640, [clearedDoor(100, 0, 20, 80)]));
    expect(mistakes).toEqual([]);
    expect(room!.gates).toEqual([{ x: 100, y: 0, w: 20, h: 80, opens: 'cleared', key: null }]);
    const withProps = (props: Record<string, string>) => mistakesOf(roomFile(960, 640, [{ ...door(100, 0, 20, 80, ''), props }]));
    expect(withProps({ key: 'Cellar key', opens: 'cleared' })).toEqual(['cellar: the door at (100, 0) has both "key" and "opens": remove one of them.']);
    expect(withProps({ opens: 'never' })).toEqual(['cellar: the door at (100, 0) has "opens" = "never", but only "cleared" is possible.']);
  });
});

describe('Enemies in a room', () => {
  const inRoom = (...objects: Parameters<typeof roomFile>[2]) => readRoom('cellar', roomFile(960, 640, objects));

  it('reads every kind with its hits, or the usual number without them', () => {
    const { room, mistakes } = inRoom(enemy('chaser', 100, 100, 4), enemy('shooter', 200, 100), enemy('boss', 300, 100), enemy('boss', 400, 100, 500), enemy('shooter', 500, 100, '2'));
    expect(mistakes).toEqual([]);
    expect(room!.enemies.map((e) => [e.kind, e.hits, e.x])).toEqual([['chaser', 4, 100], ['shooter', 1, 200], ['boss', 50, 300], ['boss', 500, 400], ['shooter', 2, 500]]);
  });

  it('reports too many hits and what is not a whole number, with what is allowed', () => {
    expect(inRoom(enemy('shooter', 100, 200, 9)).mistakes).toEqual(['cellar: the shooter at (100, 200) has "hits" 9, but it must be a whole number from 1 to 4.']);
    for (const hits of [0, -1, 1.5, 'two', true, null, 5]) expect(inRoom(enemy('chaser', 100, 200, hits)).mistakes, String(hits)).toHaveLength(1);
    expect(inRoom(enemy('boss', 100, 200, 501)).mistakes[0]).toContain('from 1 to 500');
  });

  it('reports an unknown or missing kind', () => {
    expect(inRoom(enemy('dragon', 100, 200), { cls: 'enemy', x: 10, y: 20 }).mistakes).toEqual([
      'cellar: the enemy at (100, 200) has the kind "dragon". Kinds are: chaser, shooter, sentry, bomber, runner, snowball, guard, mage, hound, spitter, golem, boss, laser-boss, wave-boss, charge-boss, main-boss, frost-king, volcano-king.',
      'cellar: the enemy at (10, 20) has no property "kind". Kinds are: chaser, shooter, sentry, bomber, runner, snowball, guard, mage, hound, spitter, golem, boss, laser-boss, wave-boss, charge-boss, main-boss, frost-king, volcano-king.',
    ]);
  });

  it('reads a heart as an item', () => {
    expect(inRoom(item('heart', 100, 100)).room!.items).toEqual([{ kind: 'heart', name: '', text: '', appears: false, x: 100, y: 100 }]);
  });

  it('reads the special bosses and what waits for a boss', () => {
    const { room, mistakes } = inRoom(enemy('laser-boss', 300, 100), enemy('wave-boss', 400, 100, 500), appears(enemy('chaser', 100, 100, 2), 'boss-half'), appears(item('key', 200, 200, 'K'), 'boss-defeated'), item('shield', 300, 300));
    expect(mistakes).toEqual([]);
    expect(room!.enemies.map((e) => [e.kind, e.hits, e.appears])).toEqual([['laser-boss', 1000, false], ['wave-boss', 500, false], ['chaser', 2, true]]);
    expect(room!.items.map((i) => [i.kind, i.appears])).toEqual([['key', true], ['shield', false]]);
  });

  it('reports the wrong value for "appears", and one for a boss', () => {
    expect(inRoom(appears(item('key', 200, 200, 'K'), 'boss-half'), appears(enemy('chaser', 100, 100), 'later'), appears(enemy('boss', 300, 200), 'boss-half')).mistakes).toEqual([
      'cellar: the key at (200, 200) has "appears" = "boss-half", but only "boss-defeated" is possible.',
      'cellar: the chaser at (100, 100) has "appears" = "later", but only "boss-half" is possible.',
      'cellar: the boss at (300, 200) can\'t have "appears": a boss is there from the start.',
    ]);
  });
});

describe('Waves, shops and heavy rounds in a room file', () => {
  it('reads the wave of a chaser or shooter, also as a text of digits', () => {
    const { room, mistakes } = readRoom('hall', roomFile(960, 640, [inWave(enemy('chaser', 100, 100), 1), inWave(enemy('shooter', 200, 100, 2), '5'), enemy('chaser', 300, 100)]));
    expect(mistakes).toEqual([]);
    expect(room!.enemies.map((e) => e.wave)).toEqual([1, 5, null]);
  });

  it('reports a wave that is no whole number from 1 to 5, and one of a boss', () => {
    for (const wave of [0, 6, 1.5, 'first']) {
      expect(mistakesOf(roomFile(960, 640, [inWave(enemy('chaser', 100, 100), wave)]))).toEqual([`cellar: the chaser at (100, 100) has "wave" ${JSON.stringify(wave)}, but it must be a whole number from 1 to 5.`]);
    }
    expect(mistakesOf(roomFile(960, 640, [inWave(enemy('boss', 300, 300), 1)]))).toEqual(['cellar: the boss at (300, 300) can\'t have "wave": a boss is there from the start.']);
  });

  it('reads a shop as a point, or the centre of a shape', () => {
    const { room, mistakes } = readRoom('hall', roomFile(960, 640, [shop(300, 300), { cls: 'shop', x: 500, y: 300, w: 40, h: 40 }]));
    expect(mistakes).toEqual([]);
    expect(room!.shops).toEqual([{ x: 300, y: 300 }, { x: 520, y: 320 }]);
  });

  it('allows heavy rounds only where a boss leaves them', () => {
    expect(mistakesOf(roomFile(960, 640, [appears(item('heavy-rounds', 300, 300), 'boss-defeated')]))).toEqual([]);
    expect(mistakesOf(roomFile(960, 640, [item('heavy-rounds', 300, 300)]))).toEqual(['cellar: the heavy-rounds at (300, 300) need "appears" = "boss-defeated": only bosses can leave them.']);
  });
});

describe('The kingdoms\' enemies in a room file', () => {
  it('allows each kind its own numbers of hits, and gives the usual one without them', () => {
    const limits: [string, number, number][] = [
      ...['chaser', 'shooter', 'sentry', 'bomber', 'runner', 'snowball', 'guard', 'mage'].map((k): [string, number, number] => [k, 4, 1]),
      ['boss', 500, 50], ['laser-boss', 5000, 1000], ['wave-boss', 5000, 1000], ['charge-boss', 5000, 1000], ['main-boss', 50000, 20000], ['frost-king', 50000, 20000],
    ];
    for (const [kind, most, usual] of limits) {
      const hits = (n?: number) => readRoom('den', roomFile(960, 640, [enemy(kind, 300, 300, n)]));
      expect([hits(1), hits(most), hits()].map((r) => [r.mistakes.length, r.room!.enemies[0]!.hits]), kind).toEqual([[0, 1], [0, most], [0, usual]]);
      expect(hits(most + 1).mistakes, kind).toEqual([`den: the ${kind} at (300, 300) has "hits" ${most + 1}, but it must be a whole number from 1 to ${most}.`]);
    }
  });

  it('lets each come in waves or be called, but no boss', () => {
    for (const kind of ['sentry', 'bomber', 'runner', 'snowball', 'guard', 'mage']) {
      expect(readRoom('den', roomFile(960, 640, [inWave(enemy(kind, 300, 300), 2)])).room!.enemies[0]).toMatchObject({ kind, wave: 2 });
      expect(readRoom('den', roomFile(960, 640, [appears(enemy(kind, 300, 300), 'boss-half')])).room!.enemies[0]).toMatchObject({ kind, appears: true });
    }
    expect(mistakesOf(roomFile(960, 640, [inWave(enemy('main-boss', 300, 300), 1)]))).toHaveLength(1);
    expect(mistakesOf(roomFile(960, 640, [appears(enemy('charge-boss', 300, 300), 'boss-half')]))).toHaveLength(1);
  });
});

describe('Signs in a room file', () => {
  it('reads the text as written, its width, size and colour', () => {
    const { room, mistakes } = readRoom('hall', roomFile(960, 640, [
      sign(300, 200, 'Move: {move}\n<b>Ž</b>'), { ...sign(100, 100, 'WELCOME', { size: 'large', color: '#ffFF8800' }), w: 200, h: 40 }, sign(5, 5, 'x', { color: '#00ff00' }),
    ]));
    expect(mistakes).toEqual([]);
    expect(room!.signs).toEqual([
      { x: 300, y: 200, text: 'Move: {move}\n<b>Ž</b>', w: 300, large: false, color: null },
      { x: 200, y: 120, text: 'WELCOME', w: 200, large: true, color: '#ff8800' },
      { x: 5, y: 5, text: 'x', w: 300, large: false, color: '#00ff00' },
    ]);
  });

  it('reports no text, too long a text, unknown controls, sizes and colours, and a place outside', () => {
    const of = (text?: string, props = {}) => mistakesOf(roomFile(960, 640, [sign(300, 200, text, props)]));
    expect(of()).toEqual(['cellar: the sign at (300, 200) needs the property "text" with what it says.']);
    expect(of('x'.repeat(200))).toEqual([]);
    expect(of('x'.repeat(201))[0]).toContain('longer than 200');
    expect(of('Press {bagg} or {shop}')).toEqual(['cellar: the sign at (300, 200) has {bagg} in its text, but only these are possible: {move}, {aim}, {shoot}, {bag}, {map}, {shop}, {craft}, {menu}, {dynamite}, {turret}, {blast}, {dash}, {skill}, {upgrade}, {swap}, {read}.']);
    expect(of('x', { size: 'huge' })[0]).toContain('only "large" is possible');
    expect(of('x', { color: 'red' })[0]).toContain('must be like #ff8800');
    expect(mistakesOf(roomFile(960, 640, [sign(1200, 200, 'x')]))).toEqual(['cellar: the sign at (1200, 200) is outside the room.']);
  });
});

describe('Ground in a room file', () => {
  const read = (...objects: Parameters<typeof roomFile>[2]) => readRoom('den', roomFile(1920, 1280, objects));

  it('is exactly where it was drawn', () => {
    expect(read(ground('snow', 400, 200, 300, 200))).toMatchObject({ mistakes: [], room: { ground: [{ kind: 'snow', x: 400, y: 200, w: 300, h: 200 }] } });
  });

  it('reports a wrong size of breaking ice, an unknown or missing kind, a point, and one that sticks out', () => {
    expect(read(appears(ground('thin-ice', 400, 200, 240, 160), 'boss-half'))).toMatchObject({ mistakes: [], room: { ground: [{ kind: 'thin-ice', appears: true }] } });
    expect(read(appears(ground('ice', 400, 200, 240, 160), 'later')).mistakes).toEqual(['den: the ice at (400, 200) has "appears" = "later", but only "boss-half" is possible.']);
    expect(read(ground('thin-ice', 400, 200, 250, 160)).mistakes).toEqual(['den: the thin-ice at (400, 200) is 250 × 160, but both must be multiples of 80, the size of a plate.']);
    expect(read(ground('mud', 400, 200, 80, 80)).mistakes).toEqual(['den: the ground at (400, 200) has the kind "mud". Kinds are: snow, ice, thin-ice, lava, water.']);
    expect(read({ cls: 'ground', x: 400, y: 200, w: 80, h: 80 }).mistakes).toEqual(['den: the ground at (400, 200) has no property "kind". Kinds are: snow, ice, thin-ice, lava, water.']);
    expect(read({ cls: 'ground', x: 400, y: 200, props: { kind: 'ice' } }).mistakes).toEqual(["den: the ground at (400, 200) must be a rectangle that isn't rotated."]);
    expect(read(ground('ice', 1800, 200, 300, 200)).mistakes).toEqual(['den: the ice at (1800, 200) must be inside the room.']);
  });
});

describe('Hot rooms', () => {
  const read = (hot: unknown, ...objects: Parameters<typeof roomFile>[2]) => buildWorld({ den: roomFile(1920, 1280, [start(200, 200), exit(1800, 200), ...objects], mapProps({ hot })) });
  const water = ground('water', 300, 400, 200, 200);

  it('read volcanoes, lava and water', () => {
    const { world, mistakes } = read(true, water, ground('lava', 500, 400, 200, 200), { cls: 'volcano', x: 1000, y: 600 });
    expect([mistakes, world!.rooms[0]!.hot, world!.volcanoes, world!.ground.map((g) => g.kind)]).toEqual([[], true, [{ x: 1000, y: 600, room: 0 }], ['water', 'lava']]);
  });

  it.each<[string, unknown, Parameters<typeof roomFile>[2], RegExp]>([
    ['a hot room without water', true, [ground('lava', 500, 400, 200, 200)], /needs "water"/],
    ['lava in a room that isn\'t hot', false, [ground('lava', 500, 400, 200, 200)], /lava at \(500, 400\) needs a hot room/],
    ['a cold volcano', false, [{ cls: 'volcano', x: 1000, y: 600 }], /volcano at \(1000, 600\) needs a hot room/],
    ['a volcano at a wall', true, [water, { cls: 'volcano', x: 1000, y: 600 }, wall(1060, 500, 20, 200)], /volcano/],
    ['the exit on lava', true, [water, ground('lava', 1700, 100, 200, 200)], /exit.*lies on lava/],
    ['lava over water', true, [water, ground('lava', 490, 400, 200, 200)], /overlap/],
    ['another value', 'yes', [water], /"hot" is "yes"/],
  ])('report %s', (_, hot, objects, what) => {
    const { mistakes } = read(hot, ...objects);
    expect(mistakes).toHaveLength(1);
    expect(mistakes[0]).toMatch(what);
  });
});

describe('Theme and practice room', () => {
  const props = (p: Record<string, unknown>) => readRoom('den', roomFile(960, 640, [], mapProps(p)));

  it('reads both, and neither without them', () => {
    expect(props({ theme: 'grass', practice: true })).toMatchObject({ mistakes: [], room: { theme: 'grass', practice: true } });
    expect(props({ practice: 'true' }).room).toMatchObject({ theme: null, practice: true });
    expect(props({ practice: false }).room).toMatchObject({ theme: null, practice: false });
    expect(props({}).room).toMatchObject({ theme: null, practice: false });
  });

  it('reports an unknown theme with those that exist, and another value than true or false', () => {
    expect(props({ theme: 'ice' }).mistakes).toEqual(['den: the theme "ice" doesn\'t exist. Themes are: laser, blast, grass, frost, fort, lava.']);
    expect(props({ practice: 'yes' }).mistakes).toEqual(['den: the map property "practice" is "yes", but it must be true or false.']);
  });
});

describe('Puzzles in a room file', () => {
  const read = (...objects: Parameters<typeof roomFile>[2]) => readRoom('yard', roomFile(1920, 1280, objects));

  it('reads plates, targets, blocks, spots, levers, gates and their doors', () => {
    const { room, mistakes } = read(plate('p', 1, 300, 300), target('p', 500, 300, 7), target('p', 600, 300), block('p', 400, 400), spot('p', 480, 400), puzzleDoor('p', 100, 0, 20, 80), gate('a', 200, 0, 20, 80), gate('b', 300, 0, 20, 80, true), lever('a, b,a', 700, 700));
    expect(mistakes).toEqual([]);
    expect(room).toMatchObject({
      plates: [{ x: 300, y: 300, puzzle: 'p', order: 1 }], targets: [{ x: 500, y: 300, puzzle: 'p', seconds: 7 }, { seconds: null }],
      blocks: [{ x: 400, y: 400, w: 40, h: 40, puzzle: 'p' }], spots: [{ x: 480, y: 400, puzzle: 'p' }], levers: [{ x: 700, y: 700, gates: ['a', 'b'] }],
      gates: [{ opens: 'puzzle', puzzle: 'p', key: null }, { opens: 'lever', name: 'a', open: false }, { name: 'b', open: true }],
    });
  });

  it('reports everything that is missing or wrong, with its place', () => {
    expect(read(block('p', 410, 200)).mistakes).toEqual(['yard: the block at (410, 200) must be 40 × 40 and lie on the grid of 40.']);
    expect(read({ ...spot('p', 400, 200), w: 80 }).mistakes).toHaveLength(1);
    expect(read(plate('p', 0, 300, 300), plate('p', 'two', 400, 300)).mistakes).toEqual([
      'yard: the plate at (300, 300) has "order" 0, but it must be a whole number from 1 to 20.',
      'yard: the plate at (400, 300) has "order" "two", but it must be a whole number from 1 to 20.',
    ]);
    expect(read({ cls: 'plate', x: 300, y: 300, props: { puzzle: 'p' } }).mistakes[0]).toContain('has "order" missing');
    for (const seconds of [1, 21, 'x']) expect(read(target('p', 300, 300, seconds)).mistakes[0]).toContain('must be a whole number from 2 to 20');
    expect(read(target('p', 300, 300, 2), target('p', 400, 300, 20)).mistakes).toEqual([]);
    for (const cls of ['plate', 'target', 'block', 'spot']) expect(read({ cls, x: 400, y: 400, w: 40, h: 40, props: { order: '1' } }).mistakes[0]).toContain(`yard: the ${cls} at`);
    expect(read(lever('', 300, 300)).mistakes[0]).toContain('needs the property "gates"');
    expect(read(gate('', 300, 0, 20, 80)).mistakes[0]).toContain('needs a name');
    expect(read(gate('a', 300, 0, 20, 80), gate('a', 400, 0, 20, 80)).mistakes).toEqual(['yard: there are two gates called "a".']);
  });

  it('allows a door only one way to open', () => {
    expect(read({ ...door(100, 0, 20, 80, 'K'), props: { key: 'K', puzzle: 'p' } }).mistakes).toEqual(['yard: the door at (100, 0) has both "key" and "puzzle": remove one of them.']);
    expect(read({ ...door(100, 0, 20, 80, 'K'), props: { opens: 'cleared', puzzle: 'p' } }).mistakes).toEqual(['yard: the door at (100, 0) has both "puzzle" and "opens": remove one of them.']);
  });
});

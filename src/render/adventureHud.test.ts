import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createAdventure } from '../adventure/adventure';
import { powerUpNumber } from '../adventure/carried';
import { gainExtraLife } from '../adventure/lives';
import { clearedDoor, cracked, door, enemy, exit, inWave, item, roomFile, start, teleport } from '../adventure/testRooms';
import { theWorld, useRooms } from '../adventure/theWorld';
import { addMember } from '../game/group';
import type { GameState, Vec } from '../game/types';
import { adventureHint, blastLine, createFightLine, dashLine, heartsOf, shieldLine } from './adventureHud';
import { BOSS_ARROW_COLOR, offscreenArrows } from './arrows';
import { createPickupNotices } from './pickupNotices';
import { playerLines, slotColor } from './players';
import { shopTapAction } from './shopLayout';

beforeAll(() =>
  useRooms({
    pit: roomFile(1920, 640, [teleport('T1', 150, 320, 'hall/T2'), enemy('laser-boss', 1700, 320)], {}, 'The Pit'),
    den: roomFile(1920, 640, [teleport('T1', 150, 320), enemy('boss', 1700, 320)], {}, 'The Den'),
    ring: roomFile(1920, 640, [teleport('T1', 150, 320, 'hall/T3'), inWave(enemy('chaser', 1500, 320), 1), inWave(enemy('chaser', 1700, 320), 2)], {}, 'The Ring'),
    hall: roomFile(1920, 1280, [
      teleport('T3', 450, 150, 'ring/T1'),
      start(150, 1150), exit(1800, 1180), teleport('T1', 150, 150, 'den/T1'), teleport('T2', 300, 150, 'pit/T1'), enemy('chaser', 700, 300), enemy('chaser', 700, 500),
      clearedDoor(1000, 0, 20, 600), door(1000, 600, 20, 680, 'Red key'), item('key', 400, 900, 'Red key'), item('heart', 500, 900), item('shield', 600, 900),
      cracked(960, 1100, 20, 100), item('dynamite', 700, 900),
    ], {}, 'The Hall'),
  }),
);
afterAll(() => useRooms(null));

const at = (x: number, y: number, id = 'hall'): Vec => ({ x: theWorld()!.rooms.find((r) => r.id === id)!.x + x, y });
let s: GameState;
beforeEach(() => {
  s = createAdventure(1, undefined, 'group');
  for (const name of ['Ana', 'Ben']) addMember(s, name);
});
const [ana, ben] = [() => s.players[0]!, () => s.players[1]!];
const die = (p: Vec) => Object.assign(ben(), p, { out: true, lives: 0 });

it('lives are hearts, the lost ones empty', () => {
  const shown = ([[2, 2], [1, 2], [0, 2], [2, 4], [6, 6], [2, 6], [2, 7], [7, 7]] as const).map(([lives, fullLives]) => heartsOf({ lives, fullLives }));
  expect(shown).toEqual(['♥♥', '♥♡', '♡♡', '♥♥♡♡', '♥♥♥♥♥♥', '♥♥♡♡♡♡', '♥ 2/7', '♥ 7/7']);
});

describe('what a player is told', () => {
  it('nothing most of the time', () => expect(adventureHint(s, ana())).toBeNull());

  it('what a closed door needs', () => {
    Object.assign(ana(), at(980, 1000));
    expect(adventureHint(s, ana())).toBe('Locked. It needs: Red key');
    Object.assign(ana(), at(980, 300));
    expect(adventureHint(s, ana())).toBe('Locked. It opens when all enemies in this room are defeated: 2 left');
  });

  it('that a hit in a practice room would have cost a life, for 3 seconds', () => {
    s.runTicks = 500;
    ana().sparedTick = 400;
    expect(adventureHint(s, ana())).toContain('would have cost a life');
    expect(adventureHint(s, ben())).toBeNull();
    s.runTicks = 580;
    expect(adventureHint(s, ana())).toBeNull();
  });

  it('that a heart brought them back, for 3 seconds', () => {
    s.runTicks = 500;
    ana().sparedTick = null;
    ana().savedTick = 400;
    expect(adventureHint(s, ana())).toBe('A heart brought you back with 1 life.');
    s.runTicks = 580;
    expect(adventureHint(s, ana())).toBeNull();
  });

  it('that a teleport out of an arena opens when its boss is defeated', () => {
    Object.assign(ana(), at(170, 320, 'pit'));
    expect(adventureHint(s, ana())).toBe('No way out: the teleport opens when the boss is defeated.');
    Object.assign(ana(), at(400, 320, 'pit'));
    expect(adventureHint(s, ana())).toBeNull();
    s.beaten = [theWorld()!.rooms.findIndex((r) => r.id === 'pit')];
    Object.assign(ana(), at(170, 320, 'pit'));
    expect(adventureHint(s, ana())).toBeNull();
  });

  it('that they are dead, and that a teammate needs a heart', () => {
    die(at(400, 1100));
    expect(adventureHint(s, ben())).toBe('You are dead, but keep your things. A teammate with a heart can bring you back.');
    Object.assign(ana(), at(420, 1100));
    expect(adventureHint(s, ana())).toBe('Ben is dead. You need a heart to bring them back.');
    ana().items = [1];
    expect(adventureHint(s, ana())).toBeNull();
  });
});

describe('at a cracked wall', () => {
  const plain = 'Cracked wall. Dynamite can blow it up.';
  const stick = powerUpNumber('dynamite');

  it('what opens it, and with dynamite of your own how to light it', () => {
    for (const m of [ana(), ben()]) Object.assign(m, at(940, 1150));
    ana().items = [stick];
    expect([adventureHint(s, ana()), adventureHint(s, ana(), true)]).toEqual(['Cracked wall. Press 1 to light your dynamite.', 'Cracked wall. Tap Dynamite to light it.']);
    expect([adventureHint(s, ben()), adventureHint(s, ben(), true)]).toEqual([plain, plain]);
    Object.assign(ben(), at(860, 1150));
    expect(adventureHint(s, ben())).toBeNull();
  });

  it('nothing while dynamite burns near it, and after that', () => {
    for (const m of [ana(), ben()]) Object.assign(m, at(940, 1150));
    s.fuses = [{ item: stick, ...at(760, 1150), ticks: 100 }];
    expect(adventureHint(s, ben())).toBe(plain);
    s.fuses = [{ item: stick, ...at(860, 1150), ticks: 100 }];
    expect([adventureHint(s, ana()), adventureHint(s, ben())]).toEqual([null, null]);
    s.fuses = [];
    s.opened = [theWorld()!.gates.findIndex((g) => g.opens === 'blast')];
    expect(adventureHint(s, ana())).toBeNull();
  });

  it('a locked door and a dead teammate beside it come first', () => {
    Object.assign(ana(), at(980, 1080));
    expect(adventureHint(s, ana())).toBe('Locked. It needs: Red key');
    Object.assign(ana(), at(940, 1150));
    die(at(920, 1150));
    expect(adventureHint(s, ana())).toContain('Ben is dead');
  });
});

describe('where the others are', () => {
  it('the player list says who is dead and where', () => {
    die(at(600, 320, 'den'));
    expect(playerLines(s, 1).map((l) => l.status)).toEqual(['The Hall', 'dead, The Den']);
  });

  it('an arrow points to a body in the same room, none to one in another', () => {
    die(at(1700, 200));
    expect(offscreenArrows(s, 1).map((a) => a.color)).toEqual([slotColor(2)]);
    die(at(600, 320, 'den'));
    expect(offscreenArrows(s, 1)).toEqual([]);
  });

  it('an arrow points to the boss once it is awake, in its room only', () => {
    Object.assign(ana(), at(200, 320, 'den'));
    expect(offscreenArrows(s, 1)).toEqual([]);
    s.bosses[0]!.awake = true;
    expect(offscreenArrows(s, 1).map((a) => a.color)).toEqual([BOSS_ARROW_COLOR]);
    Object.assign(ana(), at(200, 1100));
    expect(offscreenArrows(s, 1).map((a) => a.color)).not.toContain(BOSS_ARROW_COLOR);
  });
});

it('everyone sees for 3 seconds who died', () => {
  const n = createPickupNotices();
  n.update(s, ana());
  s.runTicks = 10;
  die(at(400, 1100));
  expect(n.update(s, ana())).toEqual([{ slot: 2, yours: false, item: false, text: 'Ben died' }]);
  expect(n.update(s, ben())[0]!.text).toBe('You died');
  s.runTicks = 189;
  expect(n.update(s, ana())).toHaveLength(1);
  s.runTicks = 190;
  expect(n.update(s, ana())).toEqual([]);
});

it('you see when a boss gave you a life, but not when you are brought back', () => {
  const n = createPickupNotices();
  n.update(s, ana());
  s.bosses = [];
  n.update(s, ana());
  s.players.forEach(gainExtraLife);
  expect(n.update(s, ana())).toEqual([{ slot: 1, yours: true, item: false, text: 'Boss defeated: 1 extra life' }]);
  expect(heartsOf(ana())).toBe('♥♥♥');
  const other = createPickupNotices();
  die(at(400, 1100));
  other.update(s, ben());
  Object.assign(ben(), { out: false, lives: 2 });
  expect(other.update(s, ben())).toEqual([]);
});

it('you see each power-up you take, also a second one of the same kind, and a life that is no boss\'s reward', () => {
  const n = createPickupNotices();
  const damage = powerUpNumber('damage');
  n.update(s, ana());
  ana().items = [damage];
  ben().items = [damage];
  expect(n.update(s, ana()).map((x) => x.text).sort()).toEqual(['Ben has a damage upgrade', 'You have a damage upgrade']);
  s.runTicks += 170;
  n.update(s, ana());
  ana().items = [damage, damage];
  n.update(s, ana());
  s.runTicks += 100;
  expect(n.update(s, ana()).map((x) => x.text)).toEqual(['You have a damage upgrade']);
  gainExtraLife(ana());
  expect(n.update(s, ana())[0]!.text).toBe('1 extra life');
});

it('you see that a shop gave your lives back, and an extra life right after it as what it is', () => {
  const n = createPickupNotices();
  Object.assign(ana(), { lives: 1, fullLives: 3 });
  n.update(s, ana());
  ana().lives = 3;
  expect(n.update(s, ana())).toEqual([{ slot: 1, yours: true, item: false, text: '2 lives back' }]);
  expect(createPickupNotices().update(s, ben())).toEqual([]);
  gainExtraLife(ana());
  expect(n.update(s, ana()).map((x) => x.text)).toEqual(['1 extra life', '2 lives back']);
  s.bosses = [];
  n.update(s, ana());
  gainExtraLife(ana());
  expect(n.update(s, ana())[0]!.text).toBe('Boss defeated: 1 extra life');
});

it('the shield says whether it is ready', () => {
  expect(shieldLine(ana())).toBeNull();
  const items = [theWorld()!.items.findIndex((i) => i.kind === 'shield')];
  expect(shieldLine({ items, shielded: true, shieldTicks: 0, worn: {}, merged: {} })).toBe('Shield ready');
  expect(shieldLine({ items, shielded: false, shieldTicks: 61, worn: {}, merged: {} })).toBe('Shield in 2 s');
});

it('a tap on the complete screen starts again, and one on the lost screen chooses nothing', () => {
  s.phase = 'lost';
  expect(shopTapAction(s, 1, { x: 10, y: 10 })).toEqual({});
  s.phase = 'complete';
  expect(shopTapAction(s, 1, { x: 10, y: 10 })).toEqual({ action: true });
});

describe('a fight', () => {
  const ring = () => theWorld()!.rooms.findIndex((r) => r.id === 'ring');

  it('tells at a closed teleport that all waves have to be defeated', () => {
    Object.assign(ana(), at(170, 320, 'ring'));
    expect(adventureHint(s, ana())).toBe('No way out: the teleport opens when all waves are defeated.');
  });

  it('shows the wave and its enemies in that room only, and for 3 seconds that it is won', () => {
    const here = createFightLine();
    const elsewhere = createFightLine();
    const both = () => [here.update(s, at(900, 320, 'ring')), elsewhere.update(s, at(300, 1100))];
    expect(both()).toEqual([null, null]);
    s.fights = [{ room: ring(), wave: 2 }];
    s.coming = [{ id: theWorld()!.enemies.findIndex((e) => e.wave === 2), ticks: 10 }];
    expect(both()).toEqual([{ wave: 'Wave 2 of 2', left: '1 left' }, null]);
    Object.assign(s, { fights: [], coming: [], beaten: [ring()], runTicks: 100 });
    expect(both()).toEqual([{ wave: 'All waves defeated', left: '' }, null]);
    s.runTicks = 279;
    expect(both()[0]).not.toBeNull();
    s.runTicks = 280;
    expect(both()[0]).toBeNull();
    // Coming in later is no news.
    expect(elsewhere.update(s, at(900, 320, 'ring'))).toBeNull();
    expect(elsewhere.update(s, at(900, 320, 'ring'))).toBeNull();
  });
});

it('tells whether the blast wave is ready', () => {
  expect(blastLine({ items: [], blastTicks: 0 })).toBeNull();
  const items = [powerUpNumber('blast-wave')];
  expect(blastLine({ items, blastTicks: 0 })).toBe('Blast wave ready');
  expect(blastLine({ items, blastTicks: 121 })).toBe('Blast wave in 3 s');
});

it('says whether Dash is ready, or in how many seconds, and nothing without it', () => {
  expect(dashLine({ items: [], dashWait: 0 })).toBeNull();
  const items = [powerUpNumber('dash')];
  expect(dashLine({ items, dashWait: 0 })).toBe('Dash ready');
  expect(dashLine({ items, dashWait: 181 })).toBe('Dash in 4 s');
});

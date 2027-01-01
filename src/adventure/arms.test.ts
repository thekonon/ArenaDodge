import { afterEach, describe, expect, it } from 'vitest';
import { TICKS_PER_SECOND } from '../game/constants';
import { addMember } from '../game/group';
import { step } from '../game/step';
import { input, member } from '../game/testUtils';
import type { GameState, InputState, PlayerRole, Vec } from '../game/types';
import { createAdventure } from './adventure';
import { ARMS, canUse, parseRole, ROLES, WEAPON_KINDS } from './arms';
import { powerUpNumber, type NumberedKind } from './carried';
import { useGear } from './gear';
import type { WeaponKind } from './room';
import { enemy, exit, puzzleDoor, roomFile, start, target, type TestObject, wall } from './testRooms';
import { theWorld, useRooms, worldMistakes } from './theWorld';

afterEach(() => useRooms(null));

const at = (x: number, y: number): Vec => ({ x: theWorld()!.rooms[0]!.x + x, y });
/** Someone of this class at (600, 600) with this weapon in hand and these upgrades in it, and things around them that stand still. */
function den(weapon: WeaponKind, things: TestObject[] = [], upgrades: NumberedKind[] = [], role: PlayerRole = ARMS[weapon].role ?? 'hunter'): GameState {
  useRooms({ den: roomFile(1920, 1280, [start(200, 1100), exit(1800, 1200), ...things]) });
  expect(worldMistakes()).toEqual([]);
  const s = createAdventure(1, undefined, 'solo', 'easy', role);
  const me = member(s, 0);
  Object.assign(me, at(600, 600), { lives: 99, fullLives: 99 });
  for (const b of s.bosses) Object.assign(b, { hp: 5000, maxHp: 5000 });
  if (weapon !== ROLES[role].first) me.items = [powerUpNumber(weapon as NumberedKind)];
  me.items = [...me.items, ...upgrades.map(powerUpNumber)];
  useGear(me, [`hold:${weapon}`, 'fit']);
  expect(me.weapon).toBe(weapon);
  return s;
}
const RIGHT = { x: 1, y: 0 };
const run = (s: GameState, keys: Partial<InputState> = {}, ticks = 1) => {
  for (let t = 0; t < ticks; t++) step(s, input(keys));
};
/** One attack to the right, and time for it to arrive. */
const once = (s: GameState, ticks = 60) => {
  run(s, { fire: true, aimDir: RIGHT });
  run(s, { aimDir: RIGHT }, ticks);
};
const boss = (x: number, y = 600, hits = 100) => enemy('boss', x, y, hits);
const lost = (s: GameState) => s.bosses[0]!.maxHp - s.bosses[0]!.hp;
/** Asleep and far from hurting anyone, so that only the attack counts. */
const still = (s: GameState) => {
  for (const foe of [...s.enemies, ...s.shooters, ...s.bosses]) foe.awake = false;
  return s;
};

describe('Classes', () => {
  it('everyone begins with the first weapon of their class, and warriors with two lives more', () => {
    const s = createAdventure(1, undefined, 'group');
    for (const [name, role] of [['Ana', 'mage'], ['Ben', 'warrior'], ['Cy', 'hunter'], ['Dee', undefined]] as const) addMember(s, name, role);
    expect(s.players.map((m) => [m.role, m.weapon, m.lives, m.fullLives])).toEqual([['mage', 'wand', 2, 2], ['warrior', 'knife', 4, 4], ['hunter', 'pistol', 2, 2], ['hunter', 'pistol', 2, 2]]);
  });

  it('starting again keeps the class, and only its first weapon', () => {
    const s = den('spear', [], ['damage']);
    Object.assign(s, { phase: 'lost', shopTicks: 1000 });
    run(s, { action: true });
    expect(member(s, 0)).toMatchObject({ role: 'warrior', weapon: 'knife', items: [], fitted: {}, worn: {}, lives: 4 });
  });

  it('each has three weapons and the Google blaster; an unknown class is a hunter', () => {
    for (const role of ['hunter', 'mage', 'warrior'] as const) expect(WEAPON_KINDS.filter((w) => canUse(role, w))).toHaveLength(4);
    expect([parseRole('mage'), parseRole('wizard'), parseRole(undefined)]).toEqual(['mage', 'hunter', 'hunter']);
  });
});

describe('Each weapon', () => {
  const HIT: [WeaponKind, number, number][] = [
    ['pistol', 1, 10], ['shotgun', 10, 60], ['sniper-rifle', 10, 50], ['wand', 4, 30], ['storm-staff', 9, 40],
    ['fire-staff', 9, 45], ['knife', 8, 20], ['sword', 14, 30], ['spear', 18, 30], ['google-blaster', 600, 120],
  ];
  it.each(HIT)('%s takes %i from a boss nearby with one attack, every %i ticks', (weapon, damage, every) => {
    const s = den(weapon, [boss(690, 600, 500)]);
    once(s, 20);
    expect(lost(s)).toBe(damage);
    member(s, 0).fireCooldownTicks = 0;
    const before = member(s, 0).shotsFired;
    run(s, { fire: true, aimDir: RIGHT }, every * 5);
    expect(member(s, 0).shotsFired - before).toBe(5);
  });

  it.each([['wand', 16], ['storm-staff', 36], ['knife', 32], ['shotgun', 40], ['google-blaster', 615]] as const)('%s with three upgrades takes %i', (weapon, damage) => {
    const s = den(weapon, [boss(690, 600, 500)], ['damage', 'damage', 'damage']);
    once(s, 20);
    expect(lost(s)).toBe(damage);
  });

  it('attack speed counts for all of them', () => {
    const s = den('knife');
    member(s, 0).items = Array(5).fill(powerUpNumber('attack-speed'));
    run(s, { fire: true, aimDir: RIGHT }, 10 * TICKS_PER_SECOND);
    expect(Math.abs(member(s, 0).shotsFired - 60)).toBeLessThanOrEqual(1);
  });

  it('a Power core makes every fourth attack three times as strong', () => {
    const s = den('spear', [boss(690, 600, 500)], ['power-core']);
    const each = [1, 2, 3, 4].map(() => {
      const before = lost(s);
      member(s, 0).fireCooldownTicks = 0;
      once(still(s), 2);
      return lost(s) - before;
    });
    expect(each).toEqual([18, 18, 18, 54]);
  });
});

describe('Balls', () => {
  it('of the wand fly on through four red chasers, and not the fifth', () => {
    const s = den('wand', [800, 840, 880, 920, 960].map((x) => enemy('chaser', x, 600)));
    once(s);
    expect(s.enemies.map((e) => e.id)).toEqual([4]);
  });

  it('of the Fire staff burst, and hurt everyone around', () => {
    const s = den('fire-staff', [enemy('chaser', 800, 600, 2), enemy('chaser', 830, 630, 2), enemy('chaser', 830, 570, 2), enemy('chaser', 800, 800, 2)]);
    once(s, 40);
    expect(s.enemies.map((e) => e.id)).toEqual([3]);
  });
});

describe('Google blaster', () => {
  it('500 for the one it hits, 100 for everyone around, each once', () => {
    const s = den('google-blaster', [enemy('golem', 900, 600, 400), enemy('golem', 960, 660, 400), enemy('hound', 920, 520, 120), enemy('golem', 1300, 600, 400)]);
    once(still(s), 50);
    expect(s.shooters.map((e) => [e.id, e.hp])).toEqual([[1, 300], [2, 20], [3, 400]]);
    expect([s.bullets, s.playerWaves]).toEqual([[], []]);
  });

  it('bursts at a wall, which protects who is behind it', () => {
    const s = den('google-blaster', [wall(900, 300, 20, 600), enemy('golem', 850, 670, 400), enemy('golem', 960, 600, 400)]);
    once(still(s), 70);
    expect(s.shooters.map((e) => e.hp)).toEqual([300, 400]);
  });

  it('bursts at the edge of the room, and hurts no player', () => {
    const s = den('google-blaster');
    Object.assign(member(s, 0), at(1870, 600), { invulnerableTicks: 0 });
    for (let t = 0; t < 20 && s.playerWaves.length === 0; t++) run(s, { fire: t === 0, aimDir: RIGHT });
    expect(s.playerWaves).toHaveLength(1);
    run(s, {}, 30);
    expect([member(s, 0).lives, s.playerWaves]).toEqual([99, []]);
  });

  it('a mage and a warrior can use it too', () => {
    for (const role of ['mage', 'warrior'] as const) {
      const s = den('google-blaster', [boss(800, 600, 500)], [], role);
      once(s);
      expect(lost(s)).toBe(600);
    }
  });
});

describe('Stabs', () => {
  it('hit everyone in front, and nobody behind', () => {
    const s = den('knife', [enemy('chaser', 650, 590, 3), enemy('chaser', 650, 615, 3), enemy('chaser', 550, 600, 3)]);
    once(still(s), 1);
    expect(s.enemies.map((e) => [e.id, e.tier])).toEqual([[2, 3]]);
  });

  it('reach as far as the weapon: to the edge of a boss', () => {
    for (const [weapon, damage] of [['knife', 0], ['sword', 0], ['spear', 18]] as const) {
      const s = den(weapon, [boss(760)]);
      once(still(s), 1);
      expect([weapon, lost(s)]).toEqual([weapon, damage]);
    }
  });

  it('not through a wall, nor through a shield from the front', () => {
    const s = den('spear', [wall(620, 500, 20, 200), enemy('golem', 665, 600, 400)]);
    once(still(s), 1);
    expect(s.shooters[0]!.hp).toBe(400);
    const guarded = den('knife', [enemy('guard', 650, 600, 3)]);
    Object.assign(guarded.shooters[0]!, { facing: Math.PI });
    once(guarded, 1);
    expect(guarded.shooters.map((e) => e.hp)).toEqual([3]);
  });

  it('take shots out of the air', () => {
    const s = den('knife');
    s.shooterShots = [{ ...at(650, 600), vx: -1, vy: 0 }, { ...at(540, 600), vx: -1, vy: 0 }];
    once(s, 1);
    expect(s.shooterShots.map((x) => Math.round(x.x - at(0, 0).x))).toEqual([540]);
  });

  it('reach a target across the room with their gust, which hurts nobody on its way', () => {
    const s = den('knife', [target('vault', 1000, 600, 6), puzzleDoor('vault', 1500, 0, 20, 100), wall(1500, 100, 20, 1180), enemy('chaser', 900, 600, 2)]);
    once(still(s), 60);
    expect([s.opened, s.enemies.map((e) => e.tier), s.bullets]).toEqual([[0], [2], []]);
  });

  it('are gone from the screen soon', () => {
    const s = den('sword');
    once(s, 1);
    expect(s.stabs).toHaveLength(1);
    run(s, {}, 12);
    expect(s.stabs).toEqual([]);
  });
});

/** Dropping items, and coins for a teammate. */
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { nextRandom } from '../game/rng';
import { addMember, removeMember, returnMember } from '../game/group';
import { currentPlayerSpeed } from '../game/player';
import { step } from '../game/step';
import { input, member } from '../game/testUtils';
import type { Drop, GameState, InputState, Member } from '../game/types';
import { createAdventure } from './adventure';
import { ARMOUR, isArmour, tierOf } from './armour';
import { ARMS, isWeapon } from './arms';
import { everyone } from './away';
import { countOf, isDroppable, itemOf, type NumberedKind, powerUpNumber } from './carried';
import { dropAtBody, giveBack, itemsOnGround } from './items';
import { revive, SHIELD_BACK_TICKS } from './lives';
import { ARMOUR_KINDS, CRAFTED_KINDS, FOUND_WEAPONS, type ItemKind, LEATHER_KINDS, MATERIALS } from './room';
import { door, exit, item, roomFile, shop, start, teleport } from './testRooms';
import { theWorld, useRooms } from './theWorld';

useRooms({
  hall: roomFile(1920, 1280, [start(300, 640), exit(1700, 1200), teleport('T1', 1000, 1000, 'tower/T1'), door(1800, 0, 20, 200, 'Cellar key'), item('key', 100, 100, 'Cellar key'), item('dynamite', 200, 100), item('letter', 300, 100, 'Note', 'x'), shop(1400, 200)]),
  tower: roomFile(960, 640, [teleport('T1', 200, 200, 'hall/T1')]),
});
afterAll(() => useRooms(null));

const KEY = 0;
const n = (kind: NumberedKind) => powerUpNumber(kind);
let s: GameState;
let ana: Member;
let ben: Member;
/** Ana at 600, 600 and Ben out of reach. */
beforeEach(() => {
  s = createAdventure(1, undefined, 'group');
  for (const name of ['Ana', 'Ben']) addMember(s, name);
  [ana, ben] = [member(s, 0), member(s, 1)];
  Object.assign(ana, { x: 600, y: 600 });
  Object.assign(ben, { x: 800, y: 600 });
});
const tick = (...inputs: Partial<InputState>[]) => step(s, s.players.map((_, i) => input(inputs[i] ?? {})));
const drop = (...what: Drop[]) => tick({ drop: what });
const give = (m: Member, ...items: number[]) => {
  m.items = [...m.items, ...items];
  s.taken = [...s.taken, ...items.filter((i) => i < 1000)];
};
const go = (m: Member, x: number, y = 600) => {
  Object.assign(m, { x, y });
  tick();
};
const lying = () => s.dropped.map((d) => itemOf(d.item)!.kind);

describe('Dropping items', () => {
  it('leaves one piece where the player stands, for the first teammate who comes', () => {
    give(ana, KEY);
    drop(KEY);
    expect([ana.items, s.dropped]).toEqual([[], [{ item: KEY, x: 600, y: 600, by: 1 }]]);
    go(ana, 1780, 300);
    go(ana, 1783, 100);
    expect(s.opened).toEqual([]);
    go(ben, 610);
    expect([ben.items, s.dropped]).toEqual([[KEY], []]);
    go(ben, 1783, 100);
    expect(s.opened).toEqual([0]);
  });

  it('drops as many as were asked for, and not more than there are', () => {
    give(ana, ...Array(6).fill(n('speed')));
    drop(n('speed'), n('speed'));
    expect([countOf(ana, 'speed'), lying()]).toEqual([4, ['speed', 'speed']]);
    drop(...Array(8).fill(n('speed')));
    expect([countOf(ana, 'speed'), lying().length]).toEqual([0, 6]);
  });

  it('a teammate next to them has it at once', () => {
    Object.assign(ben, { x: 620 });
    give(ana, n('heart'));
    drop(n('heart'));
    tick();
    expect([countOf(ana, 'heart'), countOf(ben, 'heart'), s.dropped]).toEqual([0, 1, []]);
  });

  it('works for every kind of item, which can be taken again, but not for materials and lives', () => {
    const all: NumberedKind[] = ['damage', 'attack-speed', 'speed', 'shield', 'heart', 'piercing', 'heavy-rounds', 'dynamite', 'turret', 'laser-bot', 'blast-wave', 'ring-cannon', 'ricochet', 'frost-rounds', 'dash', 'health-potion', 'mana-potion', ...CRAFTED_KINDS, ...LEATHER_KINDS, ...ARMOUR_KINDS, ...FOUND_WEAPONS];
    for (const kind of all) {
      Object.assign(ana, { items: [n(kind)], worn: {}, role: isArmour(kind) ? ARMOUR[kind].role : isWeapon(kind) ? (ARMS[kind].role ?? 'hunter') : 'hunter' });
      drop(n(kind));
      expect([kind, ana.items.length, lying()]).toEqual([kind, 0, [kind]]);
      go(ana, 660);
      go(ana, 600);
      expect([kind, ana.items, lying()]).toEqual([kind, [n(kind)], []]);
    }
    ana.items = [];
    for (const kind of [...MATERIALS, 'life'] as const) drop(n(kind));
    expect(lying()).toEqual([]);
  });

  it('does nothing with what they do not have, while dead, and alone not with coins', () => {
    drop(KEY, 999, 99999, n('speed'), 'coins');
    expect([s.dropped, s.coins]).toEqual([[], []]);
    give(ana, n('speed'));
    Object.assign(ana, { out: true, lives: 0, purse: 90 });
    drop(n('speed'), 'coins');
    expect([countOf(ana, 'speed'), ana.purse, s.dropped, s.coins]).toEqual([1, 90, [], []]);
    const alone = createAdventure(1);
    Object.assign(member(alone, 0), { items: [n('speed')], purse: 90 });
    step(alone, input({ drop: ['coins'] }));
    expect([member(alone, 0).purse, alone.coins]).toEqual([90, []]);
  });
});

describe('Playing alone', () => {
  it('what is dropped lies there until they come back for it', () => {
    const alone = createAdventure(1);
    const me = Object.assign(member(alone, 0), { items: [n('turret')], x: 600, y: 600 });
    step(alone, input({ drop: [n('turret')] }));
    expect([me.items, alone.dropped.map((d) => d.item)]).toEqual([[], [n('turret')]]);
    for (const x of [1200, 600]) {
      me.x = x;
      step(alone, input());
    }
    expect([me.items, alone.dropped]).toEqual([[n('turret')], []]);
  });
});

describe('Dropping gear and weapons', () => {
  const lives = (m: Member) => [m.lives, m.fullLives];

  it('worn gear comes off with its lives', () => {
    Object.assign(ana, { items: [n('plate-armour')], worn: { body: 'plate-armour' }, lives: 5, fullLives: 5 });
    drop(n('plate-armour'));
    expect([ana.worn, ana.items, lives(ana), lying()]).toEqual([{}, [], [3, 3], ['plate-armour']]);
  });

  it('what is only in the bag leaves what is worn', () => {
    Object.assign(ana, { items: [n('leather-boots'), n('winged-boots')], worn: { boots: 'winged-boots' } });
    drop(n('leather-boots'));
    expect([ana.worn, ana.items]).toEqual([{ boots: 'winged-boots' }, [n('winged-boots')]]);
  });

  it('a weapon leaves its upgrades in the bag, and the first one is in hand', () => {
    const upgrades = Array(3).fill(n('damage'));
    Object.assign(ana, { role: 'warrior', items: [n('sword')], weapon: 'sword', fitted: { sword: upgrades, knife: [n('piercing')] } });
    drop(n('sword'));
    expect([ana.weapon, ana.items, ana.fitted, lying()]).toEqual(['knife', upgrades, { knife: [n('piercing')] }, ['sword']]);
    // Also when another one is in hand.
    Object.assign(ana, { items: [n('sword'), n('spear')], weapon: 'spear', fitted: { sword: upgrades } });
    drop(n('sword'));
    expect([ana.weapon, ana.items, ana.fitted]).toEqual(['spear', [n('spear'), ...upgrades], {}]);
  });

  it('never fills lives by being dropped and taken again, but the first time for a teammate', () => {
    Object.assign(ana, { items: [n('plate-armour')], worn: { body: 'plate-armour' }, lives: 1, fullLives: 5 });
    for (let i = 0; i < 3; i++) {
      drop(n('plate-armour'));
      go(ana, 660);
      go(ana, 600);
      expect([ana.worn.body, lives(ana)]).toEqual(['plate-armour', [1, 5]]);
    }
    drop(n('plate-armour'));
    go(ana, 400);
    Object.assign(ben, { lives: 1, fullLives: 2 });
    go(ben, 600);
    expect([ben.worn.body, lives(ben)]).toEqual(['plate-armour', [3, 4]]);
  });

  it('nobody takes a second one or what their class can not use', () => {
    Object.assign(ana, { items: [n('winged-boots'), n('warrior-helm'), n('sword')] });
    Object.assign(ben, { role: 'mage', items: [n('winged-boots')] });
    drop(n('winged-boots'), n('warrior-helm'), n('sword'));
    go(ana, 400);
    go(ben, 600);
    expect([ben.items, lying()]).toEqual([[n('winged-boots')], ['winged-boots', 'warrior-helm', 'sword']]);
    Object.assign(ben, { role: 'warrior', items: [] });
    tick();
    expect([ben.items.length, ben.worn, lying()]).toEqual([3, { boots: 'winged-boots', head: 'warrior-helm' }, []]);
  });

  it('gems used on a piece count again once its owner has it back, and for nobody else', () => {
    Object.assign(ana, { items: [n('hunter-coat')], worn: { body: 'hunter-coat' }, crafted: ['hunter-coat'], gems: { 'hunter-coat': 2 } });
    const tier = tierOf(ana, 'hunter-coat');
    drop(n('hunter-coat'));
    go(ana, 400);
    go(ben, 600);
    expect([tierOf(ben, 'hunter-coat') < tier, ana.gems]).toEqual([true, { 'hunter-coat': 2 }]);
    drop();
    tick({}, { drop: [n('hunter-coat')] });
    go(ben, 800);
    go(ana, 600);
    expect([ana.worn.body, tierOf(ana, 'hunter-coat')]).toEqual(['hunter-coat', tier]);
  });
});

describe("Dropped pieces don't pile up", () => {
  const LETTER = 2;

  it('of a letter one copy lies somewhere, and the first stays at its place', () => {
    for (const x of [500, 700, 900]) {
      go(ana, 300, 100);
      expect(ana.items).toEqual([LETTER]);
      go(ana, x);
      drop(LETTER);
      expect([ana.items, s.dropped.map((d) => [d.item, d.x])]).toEqual([[], [[LETTER, x]]]);
    }
    go(ben, 900);
    expect([ben.items, s.dropped]).toEqual([[LETTER], []]);
    go(ana, 300, 100);
    expect(ana.items).toEqual([LETTER]);
  });

  it('given weapons, which lie nowhere else, all stay, and go to the first who can take them', () => {
    give(ana, n('shotgun'));
    give(ben, n('shotgun'));
    tick({ drop: [n('shotgun')] }, { drop: [n('shotgun')] });
    expect(lying()).toEqual(['shotgun', 'shotgun']);
    go(ana, 800);
    go(ben, 600);
    expect([ana.items, ben.items, s.dropped]).toEqual([[n('shotgun')], [n('shotgun')], []]);
  });

  it('in 1000 random drops and pick-ups there is never more than one of each', () => {
    const random = { rng: 5 } as GameState;
    const any = (k: number) => Math.floor(nextRandom(random) * k);
    let most = 0;
    for (let i = 0; i < 1000; i++) {
      for (const m of [ana, ben]) Object.assign(m, any(2) ? { x: 300, y: 100 } : { x: 400 + 50 * any(10), y: 600 });
      tick({ drop: any(2) ? [LETTER] : [] }, { drop: any(2) ? [LETTER] : [] });
      most = Math.max(most, s.dropped.length);
    }
    expect(most).toBe(1);
  });
});

describe('Who dropped it', () => {
  it('picks it up again only after going more than 30 units away', () => {
    give(ana, KEY);
    ana.purse = 50;
    drop(KEY, 'coins');
    for (const x of [600, 625, 600]) go(ana, x);
    expect([ana.items, ana.purse]).toEqual([[], 0]);
    go(ana, 631);
    expect([ana.items, ana.purse]).toEqual([[], 0]);
    go(ana, 629);
    expect([ana.items, ana.purse, s.dropped, s.coins]).toEqual([[KEY], 50, [], []]);
  });

  it('has also gone away after a teleport', () => {
    Object.assign(ana, { x: 975, y: 1000 });
    give(ana, KEY);
    drop(KEY);
    tick({ right: true });
    for (let t = 0; t < 10; t++) tick({ right: true });
    expect(ana.x).toBeGreaterThan(1920);
    expect(s.dropped[0]).not.toHaveProperty('by');
  });

  it('is forgotten when they leave, so the next one in their place picks it up', () => {
    give(ana, KEY);
    ana.purse = 50;
    drop(KEY, 'coins');
    removeMember(s, ana.slot);
    // The key that she could still need is anyone's now.
    expect(s.dropped.concat(s.coins as never).every((d) => d.by === undefined)).toBe(true);
    addMember(s, 'Cleo');
    const cleo = s.players.find((m) => m.name === 'Cleo')!;
    expect(cleo.slot).toBe(1);
    go(cleo, 600);
    expect([cleo.items, cleo.purse]).toEqual([[KEY], 50]);
  });
});

describe('Dropped buffs and powers', () => {
  it('work for the new owner instead of the old one', () => {
    give(ana, n('speed'));
    drop(n('speed'));
    go(ben, 600);
    expect([ana, ben].map((m) => Math.round(currentPlayerSpeed(s, m)))).toEqual([240, 264]);
  });

  it('a dropped shield protects nobody, and a used one is not ready sooner by passing it on', () => {
    give(ana, n('shield'));
    tick();
    expect(ana.shielded).toBe(true);
    drop(n('shield'));
    expect(ana.shielded).toBe(false);
    go(ana, 700);
    go(ana, 600);
    tick();
    expect(ana.shielded).toBe(true);
    Object.assign(ana, { shielded: false, shieldTicks: SHIELD_BACK_TICKS - 600 });
    drop(n('shield'));
    go(ana, 700);
    go(ana, 600);
    for (let t = 0; t < 60; t++) tick();
    expect([countOf(ana, 'shield'), ana.shielded]).toEqual([1, false]);
    expect(ana.shieldTicks).toBeGreaterThan(SHIELD_BACK_TICKS - 700);
  });

  it('with a second shield or a Guardian helmet the shield stays', () => {
    for (const other of ['shield', 'guardian-helmet'] as const) {
      Object.assign(ana, { items: [n('shield'), n(other)], worn: other === 'shield' ? {} : { head: other }, shielded: true });
      drop(n('shield'));
      expect([other, ana.shielded]).toEqual([other, true]);
    }
  });

  it('other dropped things leave the shield alone', () => {
    Object.assign(ana, { items: [n('speed'), n('shield')], shielded: true });
    drop(n('speed'));
    expect(ana.shielded).toBe(true);
  });

  it('potions go to a teammate one by one, also more than a shop sells', () => {
    Object.assign(ana, { items: [n('health-potion'), n('health-potion')] });
    Object.assign(ben, { items: Array(5).fill(n('health-potion')) });
    drop(n('health-potion'));
    go(ben, 600);
    expect([countOf(ana, 'health-potion'), countOf(ben, 'health-potion')]).toEqual([1, 6]);
  });

  it('a power that works only once stays for someone without it', () => {
    give(ana, n('heavy-rounds'));
    give(ben, n('heavy-rounds'));
    drop(n('heavy-rounds'));
    go(ben, 600);
    expect([countOf(ben, 'heavy-rounds'), lying()]).toEqual([1, ['heavy-rounds']]);
  });
});

describe('Dropping coins', () => {
  it('50 at a time in one pile, or the rest, for whoever comes first', () => {
    ana.purse = 130;
    drop('coins');
    expect([ana.purse, s.coins]).toEqual([80, [{ x: 600, y: 600, value: 50, by: 1 }]]);
    go(ben, 600);
    expect([ana.purse, ben.purse, s.coins]).toEqual([80, 50, []]);
    go(ben, 800);
    drop('coins');
    drop('coins');
    expect([ana.purse, s.coins.map((c) => c.value)]).toEqual([0, [80]]);
    drop('coins');
    expect(s.coins.map((c) => c.value)).toEqual([80]);
  });

  it('three times without moving makes one pile of 150, and after going away a new one', () => {
    ana.purse = 250;
    for (let i = 0; i < 3; i++) drop('coins');
    expect(s.coins.map((c) => c.value)).toEqual([150]);
    go(ana, 700);
    drop('coins');
    expect(s.coins.map((c) => [c.x, c.value])).toEqual([[600, 150], [700, 50]]);
  });
});

describe('Dying with one of everything', () => {
  const ALL: NumberedKind[] = ['speed', 'damage', 'shield', 'piercing', 'dash', 'ricochet', 'dynamite', 'turret', 'laser-bot', 'blast-wave', 'ring-cannon', 'heart', 'heart'];

  it('only the hearts lie there; a teammate gets those and nothing else, and one brings the owner back with the rest', () => {
    give(ben, KEY, ...ALL.map(n));
    ben.purse = 80;
    const kept = ben.items.filter((i) => i !== n('heart'));
    Object.assign(ben, { lives: 1, invulnerableTicks: 0, shielded: false, shieldTicks: 999 });
    s.shooterShots = [{ x: ben.x, y: ben.y, vx: 0.001, vy: 0 }];
    tick();
    expect([ben.out, ben.items, ben.purse, lying(), s.coins]).toEqual([true, kept, 80, ['heart', 'heart'], []]);
    go(ana, 800);
    tick();
    expect([ben.out, ben.items, ben.purse]).toEqual([false, kept, 80]);
    expect([ana.items, ana.purse, s.dropped]).toEqual([[n('heart')], 0, []]);
  });

  it('a dead player who leaves leaves key and dynamite, and has the rest when they join again', () => {
    give(ben, KEY, n('dynamite'), n('laser-bot'));
    Object.assign(ben, { out: true, lives: 0, purse: 80 });
    dropAtBody(s, ben);
    expect(s.dropped).toEqual([]);
    const mark = removeMember(s, ben.slot)!;
    expect(lying()).toEqual(['key', 'dynamite']);
    expect(returnMember(s, mark, 'Ben')).toMatchObject({ out: true, items: [n('laser-bot')], purse: 80 });
  });
});

describe('Nothing is lost or doubled', () => {
  it('in 1000 random drops, pick-ups, deaths, goings, returns and continues of six players', () => {
    for (const name of ['Cy', 'Dee']) addMember(s, name);
    const random = { rng: 11 } as GameState;
    const any = (k: number) => Math.floor(nextRandom(random) * k);
    const KINDS: ItemKind[] = ['speed', 'damage', 'shield', 'dynamite', 'laser-bot', 'heavy-rounds', 'turret', 'ricochet'];
    s.taken = [0, 1, 2];
    s.players.forEach((m, i) => Object.assign(m, { items: [i < 3 ? i : n('dynamite'), ...KINDS.flatMap((k) => [n(k as NumberedKind), ...(k === 'speed' ? [n('speed')] : [])]), ...Array(20).fill(n('heart'))], purse: 500 }));
    // Every item there is, carried or lying, and all coins. One heart is used up for each of the dead who is brought back with it.
    const all = () => [...everyone(s).flatMap((m) => m.items), ...itemsOnGround(s).map((d) => d.item)].sort((a, b) => a - b);
    const coins = () => everyone(s).reduce((sum, m) => sum + m.purse, 0) + s.coins.reduce((sum, c) => sum + c.value, 0);
    let there = all();
    let [dropped, left, died, back, went, used] = [0, 0, 0, 0, 0, 0];
    const marks: number[] = [];
    for (let i = 0; i < 1000; i++) {
      const m = s.players[any(s.players.length)]!;
      const what = any(20);
      if (what === 0 && !m.out) {
        Object.assign(m, { out: true, lives: 0 });
        dropAtBody(s, m);
        died++;
      } else if (what === 1) {
        marks.push(removeMember(s, m.slot, any(2) === 0)!);
        left++;
        // Up to six people come and go; whoever isn't here may have been before.
        if (s.players.length + marks.length < 6) addMember(s, `New ${i}`);
      } else if (what === 2 && marks.length > 0 && s.players.length < 4) {
        const [mark] = marks.splice(any(marks.length), 1);
        expect(returnMember(s, mark!, 'Back')).not.toBeNull();
        back++;
      } else if (what === 3 && any(4) === 0) {
        // As when everyone goes on from a checkpoint.
        giveBack(s);
        for (const d of everyone(s)) if (d.out) revive(d, 2);
        went++;
      } else if (what < 6) Object.assign(m, { x: 500 + any(6) * 40, y: 600 });
      if (s.players.length === 0) returnMember(s, marks.shift()!, 'Back');
      for (const d of s.players) if (d.out && any(10) === 0) revive(d, 2);
      const before = s.dropped.length;
      const dead = s.players.filter((p) => p.out);
      step(s, s.players.map((p) => input({ right: any(3) === 0, left: any(3) === 0, drop: any(3) ? [] : [any(4) ? (p.items[any(p.items.length || 1)] ?? 7) : 'coins', any(2) ? 'coins' : n('speed')] })));
      if (s.dropped.length > before) dropped++;
      for (const d of dead) {
        if (d.out) continue;
        there.splice(there.indexOf(n('heart')), 1);
        used++;
      }
      expect(all(), `step ${i}`).toEqual(there);
      expect(coins(), `step ${i}`).toBe(2000);
    }
    expect([dropped > 100, left > 20, died > 20, back > 15, went > 5, used > 10], `${[dropped, left, died, back, went, used]}`).toEqual([true, true, true, true, true, true]);
    expect(theWorld()!.items.every((x, i) => isDroppable(i) === (x.kind !== 'life'))).toBe(true);
  });
});

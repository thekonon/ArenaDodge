/** Saving an adventure and going on with it. */
import { afterEach, describe, expect, it } from 'vitest';
import { addMember, removeMember, returnMember } from '../game/group';
import { nextRandom } from '../game/rng';
import { step } from '../game/step';
import { input, member } from '../game/testUtils';
import type { GameState } from '../game/types';
import { createAdventure } from './adventure';
import { powerUpNumber } from './carried';
import { giveAll } from './gifts';
import { isUsable, packAdventure, parseSummary, SAVE_VERSION, summaryOf, unpackAdventure } from './save';
import { sendTo } from './sendTo';
import { testRooms } from './testRooms';
import { theWorld, useRooms, worldPrint } from './theWorld';

afterEach(() => useRooms(null));

/** As from a file. */
const saved = (s: GameState) => JSON.parse(JSON.stringify(packAdventure(s))) as ReturnType<typeof packAdventure>;
/** Where nobody is, the order of enemies means nothing. */
const sorted = (s: GameState) => {
  const byId = <T extends { id?: number }>(list: T[]) => [...list].sort((a, b) => (a.id ?? 0) - (b.id ?? 0));
  return JSON.parse(JSON.stringify({ ...s, enemies: byId(s.enemies), shooters: byId(s.shooters) })) as GameState;
};

it('the saved fields are those of version 7', () => {
  // When this fails: saved adventures have other fields now. Raise SAVE_VERSION and change the lists.
  const s = createAdventure(1);
  const names = (o: object) => Object.keys(o).sort().join(' ');
  expect(SAVE_VERSION).toBe(7);
  expect(names(s)).toMatchInlineSnapshot(`"away bankedScore beaten blasts boss bossBonus bossShots bosses botShots builtWalls bullets chosenMapId coins coming continues cracks difficulty dropped enemies explored facing fights frost fuses game grenades hits iceWalls laserBeams lastRunCoins levers mapId mode nextFoe opened paid paused phase pickup pickupTimerTicks playerWaves players progress progressRevision puzzles reached rng roundedUp runPlayerCount runTicks score shooterShots shooters shopTicks stabs stock taken teleportMode teleportTo thrown turrets walls wave waveTicks waves"`);
  expect(names(member(s, 0))).toMatchInlineSnapshot(`"aimDir arrivedOn blastTicks botTicks crafted dash dashWait denied dragCannon dragChanged fireCooldownTicks fitted fullLives gems glide grenades heat inRun invulnerableTicks items killsTowardLife lasers layoutOpen level lives mana mapMenuOpen merged name out outTick placing pointerWasDown points purse pushing rank rapidFireTicks ready resetArmed ringTicks role savedTick shed shieldTicks shielded shotsFired skillTicks slot sparedTick speedBoostTicks turrets wallVertical wavesTowardLife weapon worn x y"`);
});

describe('A saved adventure', () => {
  // One run through all rooms, with a test for each, as together they take too long for one: each goes on where the one before ended.
  describe('goes on exactly like the one that was not saved', () => {
    const { rooms } = theWorld()!;
    const s = createAdventure(5, undefined, 'solo', 'hard');
    giveAll(s, member(s, 0));
    const random = { rng: 3 } as GameState;
    const any = (k: number) => Math.floor(nextRandom(random) * k);
    const keys = () => input({ up: !any(2), down: !any(3), left: !any(2), right: !any(2), fire: true, aimDir: { x: any(3) - 1, y: any(2) || 1 }, laser: !any(9), dash: !any(9), grenade: !any(60) });
    let visited = 0;
    let largest = 0;
    let fought = 0;

    it.each(rooms.map(({ id }, room) => [id, room] as const))('in %s', (_id, room) => {
      Object.assign(member(s, 0), { lives: 90, fullLives: 90 });
      sendTo(s, member(s, 0), { room });
      for (let t = 0; t < 120; t++) step(s, keys());
      const save = saved(s);
      largest = Math.max(largest, JSON.stringify(save).length);
      const other = unpackAdventure(save)!;
      expect(other).not.toBeNull();
      expect(sorted(other)).toEqual(sorted(s));
      if (s.bosses.some((b) => b.awake)) fought++;
      const inputs = Array.from({ length: room % 3 < 2 ? 600 : 60 }, keys);
      for (const i of inputs) {
        step(s, i);
        step(other, i);
      }
      expect(sorted(other)).toEqual(sorted(s));
      if (s.phase !== 'playing') s.phase = 'playing';
      visited++;
    }, 20_000);

    it('with boss fights among them, and small enough to be saved on closing the page', (test) => {
      // Of a run through only some rooms, this says nothing.
      if (visited < rooms.length) test.skip();
      expect(fought).toBeGreaterThan(4);
      // Browsers send a last save on closing the page only up to 64 KB.
      expect(largest).toBeLessThan(48_000);
    });
  });

  it('keeps those who are here and those who are gone', () => {
    const s = createAdventure(1, undefined, 'group', 'medium');
    for (const name of ['Ana', 'Ben']) addMember(s, name);
    member(s, 0).purse = 70;
    const gear = { role: 'mage', items: (['fire-staff', 'damage', 'leather-cap'] as const).map(powerUpNumber), weapon: 'fire-staff', worn: { head: 'leather-cap' }, fitted: { 'fire-staff': ['damage'] } } as const;
    Object.assign(member(s, 0), structuredClone(gear));
    const mark = removeMember(s, 1, true)!;
    const other = unpackAdventure(saved(s))!;
    expect(other.players.map((m) => m.name)).toEqual(['Ben']);
    expect(returnMember(other, mark, 'Ana')).toMatchObject({ name: 'Ana', purse: 70, ...gear });
  });

  it('is summed up by its difficulty, room and time', () => {
    useRooms(testRooms());
    const s = createAdventure(1, undefined, 'solo', 'hard');
    Object.assign(member(s, 0), { x: theWorld()!.exit.x, y: 300 });
    s.runTicks = 750 * 60 + 30;
    expect(summaryOf(s)).toEqual({ version: SAVE_VERSION, world: worldPrint(), difficulty: 'hard', room: 'Cellar', seconds: 750 });
    expect(parseSummary(JSON.parse(JSON.stringify(summaryOf(s))))).toEqual(summaryOf(s));
  });
});

describe('A save that can not be used', () => {
  it('is from other rooms or another version', () => {
    useRooms(testRooms());
    const save = saved(createAdventure(1));
    expect([isUsable(save), unpackAdventure(save) !== null]).toEqual([true, true]);
    expect(unpackAdventure({ ...save, version: SAVE_VERSION + 1 })).toBeNull();
    const rooms = testRooms();
    useRooms({ ...rooms, cellar: rooms.cellar!.replace('700', '701') });
    expect([isUsable(save), unpackAdventure(save)]).toEqual([false, null]);
    // The same rooms in another order and with other line ends are the same world.
    useRooms(Object.fromEntries(Object.entries(testRooms()).reverse()));
    expect(isUsable(save)).toBe(true);
  });

  it('unless it is of version 5, which had neither the last boss met nor dropped gear', () => {
    useRooms(testRooms());
    const s = createAdventure(1, undefined, 'group', 'hard');
    for (const name of ['Ana', 'Ben']) addMember(s, name);
    removeMember(s, 2, true);
    const now = saved(s);
    const old = structuredClone(now) as unknown as { version: number; state: Record<string, unknown> & { players: Record<string, unknown>[]; away: { member: Record<string, unknown> }[] } };
    old.version = 5;
    delete old.state.facing;
    for (const m of [...old.state.players, ...old.state.away.map((a) => a.member)]) {
      delete m.shed;
      delete m.merged;
    }
    expect(unpackAdventure(old)).toEqual(unpackAdventure(now));
    expect(unpackAdventure({ ...old, version: 4 })).toBeNull();
    for (const change of [{ players: [null] }, { players: 3 }, { away: [{}] }, { away: [null] }]) expect(unpackAdventure({ ...old, state: { ...old.state, ...change } })).toBeNull();
  });

  it('unless it is of version 6, in which nothing was merged', () => {
    useRooms(testRooms());
    const s = createAdventure(1, undefined, 'group', 'hard');
    for (const name of ['Ana', 'Ben']) addMember(s, name);
    member(s, 0).shed = ['plate-armour'];
    removeMember(s, 2, true);
    const now = saved(s);
    const old = structuredClone(now) as unknown as { version: number; state: { players: Record<string, unknown>[]; away: { member: Record<string, unknown> }[] } };
    old.version = 6;
    for (const m of [...old.state.players, ...old.state.away.map((a) => a.member)]) delete m.merged;
    expect(unpackAdventure(old)).toEqual(unpackAdventure(now));
    expect(unpackAdventure({ ...old, version: 7 })).toBeNull();
  });

  it('is damaged or incomplete', () => {
    useRooms(testRooms());
    const save = saved(createAdventure(1));
    const without = (key: string) => ({ ...save, state: { ...save.state, [key]: undefined } });
    for (const raw of [null, 1, 'x', [], {}, { ...save, state: null }, without('players'), without('waiting'), without('puzzles'), without('away')]) expect(unpackAdventure(raw)).toBeNull();
    for (const change of [{ players: [{ x: 1 }] }, { players: [null] }, { enemies: {} }, { bosses: [null] }, { game: 'survival' }, { away: [{}] }, { dropped: [null] }]) {
      expect(unpackAdventure({ ...save, state: { ...save.state, ...change } }), JSON.stringify(change)).toBeNull();
    }
  });

  it('has a summary that is none', () => {
    const good = { version: 1, world: 'x', difficulty: 'easy', room: 'Hall', seconds: 3 };
    expect(parseSummary(good)).toEqual(good);
    for (const bad of [null, [], { ...good, seconds: -1 }, { ...good, seconds: 1.5 }, { ...good, room: 'x'.repeat(61) }, { ...good, world: 5 }, { ...good, version: '1' }]) expect(parseSummary(bad)).toBeNull();
  });
});

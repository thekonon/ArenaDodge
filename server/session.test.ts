import { describe, expect, it } from 'vitest';
import { SHOP_INPUT_GUARD_TICKS, WAVE_DURATION_TICKS } from '../src/game/constants';
import { cameraFor, cameraOf, inView, MAPS, viewOf } from '../src/game/maps';
import { DEFAULT_PROGRESS } from '../src/game/state';
import { NO_INPUT, type GameState } from '../src/game/types';
import { toSnapshot } from '../src/net/messages';
import { GroupSession, identityOfAccount, MAX_AWAY } from './session';

const session = (coins = 0) => new GroupSession('g1', 'Friday', { ...DEFAULT_PROGRESS, cannons: [], coins }, 7);

function passGuard(s: GroupSession) {
  for (let i = 0; i < SHOP_INPUT_GUARD_TICKS; i++) s.tick();
}

describe('GroupSession', () => {
  it('reports its lobby info', () => {
    const s = session();
    s.addMember('Ana');
    expect(s.info()).toEqual({ id: 'g1', name: 'Friday', members: 1, full: false, inRun: false, map: 'divide', game: 'survival', difficulty: 'easy' });
  });

  it('starts on the map it was created with, and a map switch in the shop is saved and in the snapshot', () => {
    const s = new GroupSession('g2', 'Keep', { ...DEFAULT_PROGRESS, cannons: [] }, 7, 'fortress');
    const slot = s.addMember('Ana')!;
    expect(s.info().map).toBe('fortress');
    expect(s.state.walls).toEqual(MAPS.fortress.walls);
    passGuard(s);
    s.takeProgressChange();
    // M and then 4 sent between ticks are each pressed once.
    s.setInput(slot, { ...NO_INPUT, mapMenu: true });
    s.setInput(slot, { ...NO_INPUT });
    s.tick();
    s.setInput(slot, { ...NO_INPUT, buy4: true });
    s.tick();
    expect(s.mapId).toBe('canyon');
    expect(s.info().map).toBe('canyon');
    expect(s.takeProgressChange()).toBe(true);
    expect(toSnapshot(s.state).mapId).toBe('canyon');
    expect(s.progress.cannons).toEqual([]);
  });

  it('one press of T switches teleport mode once and asks for a save; a teleport changes neither the saved map nor the lobby', () => {
    const s = new GroupSession('g2', 'Hop', { ...DEFAULT_PROGRESS, cannons: [] }, 7, 'canyon');
    const slot = s.addMember('Ana')!;
    passGuard(s);
    s.takeProgressChange();
    s.setInput(slot, { ...NO_INPUT, teleport: true });
    for (let i = 0; i < 5; i++) s.tick();
    expect(s.teleportMode).toBe(true);
    expect(s.takeProgressChange()).toBe(true);
    s.setInput(slot, { ...NO_INPUT, action: true });
    s.tick();
    s.state.teleportTo = 'ruins';
    s.state.waveTicks = WAVE_DURATION_TICKS - 1;
    s.tick();
    expect(s.state.mapId).toBe('ruins');
    expect([s.mapId, s.info().map]).toEqual(['canyon', 'canyon']);
    expect(new GroupSession('g3', 'Hop', s.progress, 7, s.mapId, s.teleportMode).state).toMatchObject({ mapId: 'canyon', teleportMode: true });
  });

  it('refuses a fifth member', () => {
    const s = session();
    for (const n of ['A', 'B', 'C', 'D']) expect(s.addMember(n)).not.toBeNull();
    expect(s.full).toBe(true);
    expect(s.addMember('E')).toBeNull();
  });

  it('a buy pressed between two ticks happens exactly once', () => {
    const s = session(400);
    const slot = s.addMember('Ana')!;
    passGuard(s);
    s.setInput(slot, { ...NO_INPUT, buy2: true });
    s.setInput(slot, { ...NO_INPUT }); // key-up state sent before the next tick
    s.tick();
    s.tick();
    expect(s.progress.speedLevel).toBe(1);
    expect(s.progress.coins).toBe(250);
    expect(s.takeProgressChange()).toBe(true);
    expect(s.takeProgressChange()).toBe(false);
  });

  it('a grenade pressed between two ticks is thrown exactly once', () => {
    const s = session();
    const slot = s.addMember('Ana')!;
    passGuard(s);
    s.setInput(slot, { ...NO_INPUT, action: true });
    s.tick();
    expect(s.state.phase).toBe('playing');
    s.state.players[0]!.grenades = 2;
    s.setInput(slot, { ...NO_INPUT, grenade: true });
    s.setInput(slot, { ...NO_INPUT });
    s.tick();
    s.tick();
    expect(s.state.players[0]!.grenades).toBe(1);
    expect(s.state.grenades).toHaveLength(1);
  });

  it("one member's grenade and its blast reach the other member's snapshots", () => {
    const s = session();
    const ana = s.addMember('Ana')!;
    const ben = s.addMember('Ben')!;
    passGuard(s);
    s.setInput(ana, { ...NO_INPUT, action: true });
    s.setInput(ben, { ...NO_INPUT, action: true });
    s.tick();
    expect(s.state.phase).toBe('playing');
    s.state.players[0]!.grenades = 1;
    s.setInput(ana, { ...NO_INPUT, grenade: true });
    s.tick();
    // What the server sends Ben (snapshots are the same for everyone; only `you` differs).
    const inFlight = JSON.parse(JSON.stringify(toSnapshot(s.state)));
    expect(inFlight.grenades).toHaveLength(1);
    expect(inFlight.players[0].grenades).toBe(0);
    for (let t = 0; t < 30; t++) s.tick();
    const after = JSON.parse(JSON.stringify(toSnapshot(s.state)));
    expect(after.grenades).toHaveLength(0);
    expect(after.blasts).toHaveLength(1);
  });

  it("the map's walls are in every snapshot, and Divide adds no random walls on wave 2", () => {
    const s = session();
    const ana = s.addMember('Ana')!;
    const ben = s.addMember('Ben')!;
    passGuard(s);
    s.setInput(ana, { ...NO_INPUT, action: true });
    s.setInput(ben, { ...NO_INPUT, action: true });
    s.tick();
    expect(s.state.phase).toBe('playing');
    const toWave = (wave: number) => {
      for (const m of s.state.players) m.invulnerableTicks = 1e9;
      s.state.wave = wave - 1;
      s.state.waveTicks = WAVE_DURATION_TICKS - 1;
      s.tick();
      expect(s.state.wave).toBe(wave);
      return JSON.parse(JSON.stringify(toSnapshot(s.state)));
    };
    expect(s.state.mapId).toBe('divide');
    const wave2 = toWave(2);
    expect(wave2.walls).toEqual(MAPS.divide.walls);
    expect(toWave(3).walls).toEqual(MAPS.divide.walls);
  });

  it("one member's laser clears the arena for everyone, and its beams are in the snapshot", () => {
    const s = session();
    const ana = s.addMember('Ana')!;
    const ben = s.addMember('Ben')!;
    passGuard(s);
    s.setInput(ana, { ...NO_INPUT, action: true });
    s.setInput(ben, { ...NO_INPUT, action: true });
    s.tick();
    expect(s.state.phase).toBe('playing');
    expect(s.state.enemies.length).toBeGreaterThan(0);
    s.state.players[1]!.lasers = 1;
    s.setInput(ben, { ...NO_INPUT, laser: true });
    s.tick();
    const snap = JSON.parse(JSON.stringify(toSnapshot(s.state)));
    expect(snap.enemies).toEqual([]);
    expect(snap.players[1].lasers).toBe(0);
    expect(snap.laserBeams).toHaveLength(1);
    expect(snap.laserBeams[0].targets.length).toBeGreaterThan(0);
    // A press is used once: the next tick fires nothing more.
    s.state.players[1]!.lasers = 1;
    s.tick();
    expect(s.state.players[1]!.lasers).toBe(1);
  });

  it("the snapshot carries the map and its walls, and each member's camera follows them", () => {
    const s = session();
    const ana = s.addMember('Ana')!;
    const ben = s.addMember('Ben')!;
    passGuard(s);
    s.setInput(ana, { ...NO_INPUT, action: true });
    s.setInput(ben, { ...NO_INPUT, action: true });
    s.tick();
    s.setInput(ana, { ...NO_INPUT, left: true });
    s.setInput(ben, { ...NO_INPUT, right: true });
    for (let i = 0; i < 120; i++) {
      for (const m of s.state.players) m.invulnerableTicks = 1e9;
      s.tick();
    }
    const snap = JSON.parse(JSON.stringify(toSnapshot(s.state))) as GameState;
    expect(snap.mapId).toBe('divide');
    expect(snap.walls).toEqual(MAPS.divide.walls);
    const [a, b] = snap.players;
    expect(a!.x).toBeLessThan(b!.x);
    for (const m of [a!, b!]) {
      expect(cameraOf(snap, m)).toEqual(cameraFor(MAPS.divide, m));
      expect(inView(viewOf(snap, m), m)).toBe(true);
    }
    expect(cameraOf(snap, a!).x).toBeLessThan(cameraOf(snap, b!).x);
  });

  it('a P sent between ticks pauses once, with no run end, and the snapshot carries the pause', () => {
    const s = session();
    const ana = s.addMember('Ana')!;
    const ben = s.addMember('Ben')!;
    passGuard(s);
    s.setInput(ana, { ...NO_INPUT, action: true });
    s.setInput(ben, { ...NO_INPUT, action: true });
    s.tick();
    for (let i = 0; i < 120; i++) {
      for (const m of s.state.players) m.invulnerableTicks = 1e9;
      s.tick();
    }
    expect(s.takeEndedRun()).toBeNull();
    s.setInput(ben, { ...NO_INPUT, pause: true });
    s.setInput(ben, { ...NO_INPUT }); // key-up sent before the next tick
    s.tick();
    expect(s.state.paused).toBe(true);
    expect(s.inRun).toBe(true);
    expect(s.takeEndedRun()).toBeNull();
    expect(JSON.parse(JSON.stringify(toSnapshot(s.state))).paused).toBe(true);
    // Held for a while: still paused, not toggled back.
    for (let i = 0; i < 60; i++) s.tick();
    expect(s.state.paused).toBe(true);
    expect(s.takeEndedRun()).toBeNull();
  });

  it('a member buys and places a turret and a wall, and every snapshot carries them', () => {
    const s = session(600);
    const ana = s.addMember('Ana')!;
    const ben = s.addMember('Ben')!;
    passGuard(s);
    // Presses sent between ticks, each followed by its key-up, still happen once.
    s.setInput(ben, { ...NO_INPUT, buy7: true });
    s.setInput(ben, { ...NO_INPUT });
    s.tick();
    expect(s.state.players[1]!.turrets).toBe(1);
    expect(s.state.progress.coins).toBe(300);
    s.setInput(ana, { ...NO_INPUT, action: true });
    s.setInput(ben, { ...NO_INPUT, action: true });
    s.tick();
    expect(s.state.phase).toBe('playing');
    s.setInput(ben, { ...NO_INPUT, turret: true });
    s.setInput(ben, { ...NO_INPUT });
    s.tick();
    expect(s.state.players[1]!.placing).toBe('turret');
    const benAt = s.state.players[1]!;
    s.setInput(ben, { ...NO_INPUT, place: true, aim: { x: benAt.x + 150, y: benAt.y } });
    s.setInput(ben, { ...NO_INPUT, aim: { x: benAt.x + 150, y: benAt.y } });
    s.tick();
    expect(s.state.turrets).toHaveLength(1);
    expect(s.state.players[1]!.turrets).toBe(0);

    s.setInput(ana, { ...NO_INPUT, pause: true });
    s.tick();
    passGuard(s);
    s.setInput(ana, { ...NO_INPUT, buy8: true });
    s.tick();
    expect(s.state.players[0]!.placing).toBe('wall');
    const anaAt = s.state.players[0]!;
    s.setInput(ana, { ...NO_INPUT, rotate: true });
    s.setInput(ana, { ...NO_INPUT, place: true, aim: { x: anaAt.x - 200, y: anaAt.y - 100 } });
    s.tick();
    expect(s.state.builtWalls).toEqual([expect.objectContaining({ w: 20, h: 160, hp: 10, owner: anaAt.slot })]);
    expect(s.state.progress.coins).toBe(100);
    const snap = JSON.parse(JSON.stringify(toSnapshot(s.state))) as GameState;
    expect(snap.turrets).toEqual(s.state.turrets);
    expect(snap.builtWalls).toEqual(s.state.builtWalls);
    expect(snap.players[0]!.placing).toBeNull();
  });

  it('one press of 9 revives exactly one player, however long until its key-up', () => {
    const s = session(0);
    const slots = ['Ana', 'Ben', 'Cy'].map((n) => s.addMember(n)!);
    passGuard(s);
    for (const slot of slots) s.setInput(slot, { ...NO_INPUT, action: true });
    s.tick();
    for (const i of [1, 2]) Object.assign(s.state.players[i]!, { out: true, outTick: i });
    s.setInput(slots[0]!, { ...NO_INPUT, pause: true });
    s.tick();
    s.state.progress.coins = 25_000;
    s.setInput(slots[0]!, { ...NO_INPUT, buy9: true });
    for (let i = 0; i < 5; i++) s.tick();
    expect(s.state.players.map((m) => m.out)).toEqual([false, false, true]);
    expect(s.state.progress.coins).toBe(15_000);
  });

  it('one press of 0 restores lives once, however long until its key-up', () => {
    const s = session(0);
    const slot = s.addMember('Ana')!;
    passGuard(s);
    s.setInput(slot, { ...NO_INPUT, action: true });
    s.tick();
    s.setInput(slot, { ...NO_INPUT, pause: true });
    s.tick();
    Object.assign(s.state.progress, { coins: 9_000, lifeLevel: 2 });
    s.setInput(slot, { ...NO_INPUT, buy0: true });
    s.tick();
    expect([s.state.players[0]!.lives, s.state.progress.coins]).toEqual([3, 7_000]);
    // Were the press still there, it would buy again.
    s.state.players[0]!.lives = 1;
    for (let i = 0; i < 5; i++) s.tick();
    expect([s.state.players[0]!.lives, s.state.progress.coins]).toEqual([1, 7_000]);
  });

  it('keeps held keys and the last aim between inputs', () => {
    const s = session();
    const slot = s.addMember('Ana')!;
    passGuard(s);
    s.setInput(slot, { ...NO_INPUT, action: true });
    s.tick();
    expect(s.inRun).toBe(true);
    const p = s.state.players[0]!;
    s.setInput(slot, { ...NO_INPUT, right: true, aim: { x: p.x + 400, y: p.y } });
    s.setInput(slot, { ...NO_INPUT, right: true, aim: null });
    const x = s.state.players[0]!.x;
    s.tick();
    expect(s.state.players[0]!.x).toBeGreaterThan(x);
    expect(s.state.players[0]!.aimDir.x).toBeCloseTo(1, 1);
  });

  it('ignores input for a slot that is not a member', () => {
    const s = session(400);
    s.addMember('Ana');
    passGuard(s);
    s.setInput(3, { ...NO_INPUT, buy1: true });
    s.tick();
    expect(s.progress.speedLevel).toBe(0);
  });

  it('when every member leaves mid-run, the run is banked and nobody is left to tick for', () => {
    const s = session();
    const a = s.addMember('Ana')!;
    const b = s.addMember('Ben')!;
    passGuard(s);
    s.setInput(a, { ...NO_INPUT, action: true });
    s.setInput(b, { ...NO_INPUT, action: true });
    s.tick();
    expect(s.inRun).toBe(true);
    for (let i = 0; i < 120; i++) s.tick();
    const score = s.state.score;
    expect(score).toBeGreaterThan(0);
    s.removeMember(a);
    s.removeMember(b);
    expect(s.inRun).toBe(false);
    expect(s.progress.coins).toBe(score);
    expect(s.memberCount).toBe(0);
    expect(s.takeProgressChange()).toBe(true);
  });
});

describe('touch sticks in a session', () => {
  it('holds auto-fire across ticks until the next input', () => {
    const s = session();
    const slot = s.addMember('Ana')!;
    passGuard(s);
    s.setInput(slot, { ...NO_INPUT, action: true });
    s.tick();
    const p = s.state.players[0]!;
    // In the player's view (auto-fire only aims at what is on screen), above and to the right.
    s.state.enemies = [{ x: p.x + 420, y: p.y - 280, tier: 4 }];
    s.setInput(slot, { ...NO_INPUT, autoFire: true });
    s.tick();
    s.tick();
    expect(p.shotsFired).toBe(1);
    for (let i = 0; i < 10; i++) s.tick();
    expect(p.shotsFired).toBe(2);
    s.setInput(slot, { ...NO_INPUT });
    for (let i = 0; i < 20; i++) s.tick();
    expect(p.shotsFired).toBe(2);
  });

  it('are held values: the latest input replaces them, and leaving them out clears them', () => {
    const s = session();
    const slot = s.addMember('Ana')!;
    passGuard(s);
    s.setInput(slot, { ...NO_INPUT, action: true });
    s.tick();
    s.state.enemies = [];
    const p = s.state.players[0]!;
    s.setInput(slot, { ...NO_INPUT, move: { x: 1, y: 0 }, aimDir: { x: 0, y: 1 } });
    const x = p.x;
    s.tick();
    s.tick();
    expect(p.x).toBeGreaterThan(x + 7);
    expect(p.aimDir).toEqual({ x: 0, y: 1 });
    s.setInput(slot, { ...NO_INPUT });
    const x2 = p.x;
    s.tick();
    expect(p.x).toBe(x2);
  });
});

describe('ranks and run ends', () => {
  it('a rank changes only between runs, and a run end is reported once with who played', () => {
    const s = session();
    const ana = s.addMember('Ana')!;
    const ben = s.addMember('Ben')!;
    s.setRank(ana, 3);
    expect(s.state.players[0]!.rank).toBe(3);
    passGuard(s);
    s.setInput(ana, { ...NO_INPUT, action: true });
    s.setInput(ben, { ...NO_INPUT, action: true });
    s.tick();
    expect(s.state.phase).toBe('playing');
    expect(s.takeEndedRun()).toBeNull();
    s.setRank(ana, 9);
    expect(s.state.players[0]!.rank).toBe(3);
    s.removeMember(ben);
    s.removeMember(ana);
    expect(s.state.phase).toBe('shop');
    const ended = s.takeEndedRun();
    expect(ended?.slots).toEqual([]);
    expect(s.takeEndedRun()).toBeNull();
  });
});

describe('Players gone from an adventure', () => {
  it('a ninth gives up the one gone longest, whose things lie there, but never the leader', () => {
    const s = new GroupSession('g1', 'Quest', { ...DEFAULT_PROGRESS, cannons: [] }, 7, undefined, false, 'adventure');
    s.leader = 'lea';
    const stays = s.addMember('Stays', 'guest:stays')!;
    const visit = (name: string, identity: string) => {
      const slot = s.addMember(name, identity)!;
      const m = s.state.players.find((p) => p.slot === slot)!;
      m.purse ||= 7;
      s.removeMember(slot, true);
    };
    visit('Lea', identityOfAccount('lea'));
    for (let i = 1; i < MAX_AWAY; i++) visit(`P${i}`, `guest:${i}`);
    const names = () => s.state.away.map((a) => a.member.name);
    const coins = () => s.state.coins.reduce((sum, c) => sum + c.value, 0);
    expect([names().length, coins()]).toEqual([8, 0]);
    visit('P8', 'guest:8');
    expect(names()).toEqual(['Lea', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8']);
    expect(coins()).toBe(7);
    const purseOf = (slot: number) => s.state.players.find((p) => p.slot === slot)!.purse;
    // P1 is somebody new; P2 is as they were.
    expect(purseOf(s.addMember('P1', 'guest:1')!)).toBe(0);
    expect(purseOf(s.addMember('P2', 'guest:2')!)).toBe(7);
    expect(s.slotOf('guest:stays')).toBe(stays);
  });
});

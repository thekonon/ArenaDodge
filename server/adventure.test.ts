/// <reference types="node" />
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { WebSocket } from 'ws';
import { roomTitle } from '../src/adventure/adventure';
import { ARMOUR } from '../src/adventure/armour';
import { ARMS, ROLES, WEAPON_KINDS } from '../src/adventure/arms';
import { countOf, extraDamage, itemOf, type NumberedKind, powerUpNumber, walkFactor } from '../src/adventure/carried';
import { gainCrafted } from '../src/adventure/crafting';
import { EXPLORE_CELL, explore } from '../src/adventure/explored';
import { useGear } from '../src/adventure/gear';
import { manaOf } from '../src/adventure/skills';
import { isHole } from '../src/adventure/ground';
import { FUSE_TICKS } from '../src/adventure/items';
import { bossNear, placeFoe } from '../src/adventure/enemies';
import { sentryFires } from '../src/adventure/kingdomEnemies';
import { laserStrips, lasersOn } from '../src/adventure/laserBoss';
import { ARMOUR_KINDS } from '../src/adventure/room';
import { appears, clearedDoor, cracked, door, enemy, exit, ground, inWave, item, mapProps, roomFile, shop, start as startAt, teleport, testRooms, wall } from '../src/adventure/testRooms';
import { theWorld, useRooms } from '../src/adventure/theWorld';
import { respawn } from '../src/adventure/respawn';
import { PLAYER_RADIUS } from '../src/game/constants';
import { addMember } from '../src/game/group';
import { noise } from '../src/game/recordedRun';
import { spawnWave } from '../src/game/enemies';
import { DEFAULT_PROGRESS, startRun } from '../src/game/state';
import type { Difficulty, GameState, Member, Vec } from '../src/game/types';
import { NO_INPUT } from '../src/game/types';
import { toSnapshot, type ServerMessage } from '../src/net/messages';
import { createPickupNotices } from '../src/render/pickupNotices';
import { runCommand } from './commands';
import { BROKEN_WORLD, startServer, type RunningServer } from './app';
import { FakeNetwork } from './fakeNetwork';
import { GroupSession } from './session';

beforeEach(() => useRooms(testRooms()));
afterEach(() => useRooms(null));

const quest = () => new GroupSession('q', 'Quest', { ...DEFAULT_PROGRESS, cannons: [] }, 7, 'ruins', false, 'adventure');
/** Everyone that the world's bosses would call is there and awake: more than may wait in one room. */
const callAll = (state: GameState) => {
  const world = theWorld()!;
  for (const [id, e] of world.enemies.entries()) if (e.appears) placeFoe(state, world, id, true);
  for (const b of state.bosses) b.called = true;
};
const pad = (key: string): Vec => theWorld()!.teleports.find((t) => t.key === key)!;

/** Every room seen, every gate open and plenty of materials: the longest lists an update can have. */
function knowEverything(state: GameState): void {
  const world = theWorld()!;
  state.explored = world.rooms.map((r) => 'f'.repeat(Math.ceil((Math.ceil(r.w / EXPLORE_CELL) * Math.ceil(r.h / EXPLORE_CELL)) / 4)));
  state.opened = world.gates.map((_, i) => i);
  state.stock = { steel: 9, crystal: 8, feather: 8, hide: 6, iron: 6, gem: 6 };
  // Everyone has every letter, armour of their class, and their gems in use.
  for (const m of state.players) {
    m.items = [...m.items, ...world.items.flatMap((item, i) => (item.kind === 'letter' ? [i] : []))];
    for (const kind of ARMOUR_KINDS) if (ARMOUR[kind].role === m.role) gainCrafted(m, kind);
    m.gems = { [m.weapon]: 3, [m.worn.body!]: 2, [m.worn.head!]: 1 };
  }
}

describe('an adventure group', () => {
  it('starts when its first member joins and is listed as an adventure', () => {
    const s = quest();
    expect(s.state.players).toHaveLength(0);
    expect(s.addMember('Ana')).toBe(1);
    s.tick();
    expect(s.state).toMatchObject({ phase: 'playing', runTicks: 1 });
    expect(s.info()).toMatchObject({ game: 'adventure', members: 1, inRun: true });
  });

  it('goes on when one of two leaves, and waits after everyone has left', () => {
    const s = quest();
    s.addMember('Ana');
    s.addMember('Ben');
    for (let i = 0; i < 100; i++) s.tick();
    s.removeMember(1);
    s.tick();
    expect(s.state).toMatchObject({ phase: 'playing', runTicks: 101 });
    s.removeMember(2);
    s.addMember('Ben');
    expect(s.state).toMatchObject({ phase: 'playing', runTicks: 101 });
  });

  it('never credits a score, and uses the rank of whoever joins', () => {
    const s = quest();
    s.addMember('Ana');
    s.setRank(1, 7);
    expect(s.state.players[0]!.rank).toBe(7);
    s.tick();
    expect(s.takeEndedRun()).toBeNull();
    Object.assign(s.state.players[0]!, theWorld()!.exit);
    s.tick();
    expect(s.state.phase).toBe('complete');
    expect(s.takeEndedRun()).toBeNull();
    expect(s.takeProgressChange()).toBe(false);
  });

  it('starts from the beginning after a restart', () => {
    const s = quest();
    s.addMember('Ana');
    for (let i = 0; i < 50; i++) s.tick();
    const again = new GroupSession(s.id, s.name, s.progress, 7, s.mapId, s.teleportMode, s.game);
    again.addMember('Ana');
    expect(again.state).toMatchObject({ game: 'adventure', runTicks: 0 });
  });

  it('keeps its difficulty when it is lost and starts again, and for whoever joins', () => {
    const s = new GroupSession('m', 'Medium', { ...DEFAULT_PROGRESS, cannons: [] }, 7, 'divide', false, 'adventure', 'medium');
    s.addMember('Ana');
    s.addMember('Ben');
    for (const m of s.state.players) m.out = true;
    s.tick();
    expect(s.state.phase).toBe('lost');
    for (let i = 0; i < 40; i++) s.tick();
    s.setInput(1, { ...NO_INPUT, action: true });
    s.tick();
    expect([s.state.phase, s.state.difficulty, s.info().difficulty]).toEqual(['playing', 'medium', 'medium']);
  });
});

describe('A group shares its map', () => {
  const index = (id: string) => theWorld()!.rooms.findIndex((r) => r.id === id);
  const explorers = () => {
    const n = new FakeNetwork(2, () => 6, 'divide', 7, 'adventure');
    n.run(30);
    return n;
  };

  it('what one explores is on both maps, 200 ms from the server, and stays when they leave', () => {
    const n = explorers();
    let first = -1;
    for (let t = 0; t < 700; t++) {
      n.tick((i) => ({ right: i === 0 }));
      const [ana, ben] = n.players.map((p) => p.prediction.state!);
      if (first < 0 && ana!.explored[index('cellar')]) {
        first = t;
        // On her own screen at once.
        expect(roomTitle(n.players[0]!.me())).toBe('Cellar');
        expect(ben!.explored[index('cellar')]).toBe('');
        expect(n.server.explored[index('cellar')]).toBe('');
      }
      // Once on her map it never goes away again.
      if (first >= 0) expect(ana!.explored[index('cellar')]).not.toBe('');
    }
    expect(first).toBeGreaterThan(0);
    for (const p of n.players) expect(p.prediction.state!.explored).toEqual(n.server.explored);
    n.session.removeMember(1);
    n.session.tick();
    expect(n.server.explored[index('cellar')]).not.toBe('');
    // A late friend has it too.
    n.session.addMember('Cy');
    n.session.tick();
    expect(toSnapshot(n.server).explored[index('cellar')]).not.toBe('');
  });

  it('is still known when everyone had left', () => {
    const s = quest();
    s.addMember('Ana');
    Object.assign(s.state.players[0]!, { x: theWorld()!.rooms[index('cellar')]!.x + 400, y: 300 });
    s.tick();
    expect(s.state.explored[index('cellar')]).not.toBe('');
    s.removeMember(1);
    s.addMember('Ben');
    s.tick();
    expect(s.state.explored[index('cellar')]).not.toBe('');
  });

  it('copes with an update of an older server that says nothing about it', () => {
    const n = explorers();
    const { explored: _none, ...old } = toSnapshot(n.server);
    n.players[0]!.prediction.receive({ t: 'snap', you: 1, ack: 0, at: 1e6, state: old as ReturnType<typeof toSnapshot> });
    n.players[0]!.prediction.tick(NO_INPUT);
    expect(n.players[0]!.prediction.state!.explored[index('hall')]).not.toBe('');
  });

  it('adds less than 1200 bytes to an update with the whole world explored', () => {
    useRooms(null);
    const s = quest();
    s.addMember('Ana');
    const me = s.state.players[0]!;
    for (const r of theWorld()!.rooms) {
      for (let x = r.x + 100; x < r.x + r.w; x += 400) {
        for (let y = 100; y < r.h; y += 300) {
          Object.assign(me, { x, y });
          explore(s.state);
        }
      }
    }
    expect(s.state.explored.every((seen) => /^f+[137f]?$/.test(seen))).toBe(true);
    const bytes = JSON.stringify(s.state.explored).length;
    console.log(`the whole world explored: ${bytes} bytes`);
    expect(bytes).toBeLessThan(1200);
  });
});

describe('A gift on a slow connection', () => {
  it('200 ms from the server: it arrives, stays, shows its message to everyone, and moves nobody back', async () => {
    const n = new FakeNetwork(2, () => 6, 'divide', 7, 'adventure');
    n.run(40);
    for (const p of n.players) p.worst = 0;
    const notices = n.players.map(() => createPickupNotices());
    const texts = n.players.map(() => new Set<string>());
    let had = false;
    const walk = (ticks: number) => {
      for (let t = 0; t < ticks; t++) {
        n.tick((i) => ({ right: i === 0, down: i === 1 }));
        n.players.forEach((p, i) => notices[i]!.update(p.prediction.state!, p.me() as Member).forEach((l) => texts[i]!.add(l.text)));
        const has = countOf(n.players[0]!.me() as Member, 'dynamite') === 1;
        if (had) expect(has).toBe(true);
        had ||= has;
      }
    };
    walk(20);
    expect(await runCommand('give dynamite P0', { resetPassword: async () => null }, [n.session])).toBe('P0 now has dynamite.');
    walk(60);
    expect(had).toBe(true);
    expect(texts.map((t) => [...t])).toEqual([['You have dynamite'], ['P0 has dynamite']]);
    expect(n.players.map((p) => p.worst)).toEqual([0, 0]);
  });
});

describe('Moved by command on a slow connection', () => {
  it('200 ms from the server: every screen shows the new place, and never the old one again', async () => {
    const n = new FakeNetwork(2, () => 6, 'divide', 7, 'adventure');
    n.run(40);
    const type = (line: string) => runCommand(line, { resetPassword: async () => null }, [n.session]);
    const shown = (i: number) => n.players[i]!.shown!.players[0]!;
    const walk = (ticks: number, there: (p: Vec) => boolean) => {
      const since: (number | null)[] = [null, null];
      for (let t = 0; t < ticks; t++) {
        n.tick((i) => ({ down: i === 0 }));
        for (const i of [0, 1]) {
          if (since[i] !== null) expect(there(shown(i))).toBe(true);
          else if (there(shown(i))) since[i] = t;
        }
      }
      for (const t of since) expect(t).toBeLessThan(25);
    };
    n.run(20, (i) => ({ down: i === 0 }));
    const inside = (id: string) => (p: Vec) => roomTitle(p) === id;
    expect(await type('teleport P0 cellar')).toContain('P0 is now in cellar');
    expect(roomTitle(shown(0))).toBe('The Hall');
    walk(50, inside('Cellar'));
    expect(shown(0).y).toBeGreaterThan(200);
    await type('teleport P0 hall');
    walk(60, inside('The Hall'));
    // Within one room, from well below the start point back to it.
    const far = n.server.players[0]!.y;
    expect(far).toBeGreaterThan(640 + 150);
    await type('teleport P0 hall');
    const settled: number[] = [];
    for (let t = 0; t < 40; t++) {
      n.tick();
      if (t > 25) settled.push(shown(0).y, shown(1).y);
    }
    for (const y of settled) expect(y).toBeLessThan(far - 100);
    expect(n.players[0]!.me()).toMatchObject({ x: n.server.players[0]!.x, y: n.server.players[0]!.y });
  });
});

describe('Leaving a fight room on Hard', () => {
  it('200 ms from the server: at once on the own screen, and never back', async () => {
    useRooms({
      hall: roomFile(960, 640, [startAt(200, 500), exit(860, 500), teleport('T1', 150, 150, 'pit/T1'), teleport('T2', 480, 150, 'pit/T2')]),
      pit: roomFile(960, 640, [teleport('T1', 150, 150, 'hall/T1'), teleport('T2', 480, 150, 'hall/T2'), inWave(enemy('chaser', 800, 550), 1)]),
    });
    const n = new FakeNetwork(2, () => 6, 'divide', 7, 'adventure', 'hard');
    n.run(40);
    await runCommand('teleport P0 pit', { resetPassword: async () => null }, [n.session]);
    n.run(20);
    // The command itself moved them far; from here on nothing may.
    for (const p of n.players) p.worst = 0;
    const own = () => roomTitle(n.players[0]!.shown!.players[0]!);
    const real = () => roomTitle(n.server.players[0]!);
    const inPit = own();
    expect(real()).toBe(inPit);
    let left: number | null = null;
    let leftThere: number | null = null;
    for (let t = 0; t < 180; t++) {
      n.tick((i) => ({ right: i === 0 && left === null }));
      if (left !== null) expect(own()).not.toBe(inPit);
      else if (own() !== inPit) left = t;
      if (leftThere === null && real() !== inPit) leftThere = t;
    }
    expect(left).not.toBeNull();
    expect(leftThere! - left!).toBeGreaterThanOrEqual(6);
    expect(n.players[0]!.worst).toBeLessThan(1);
  });
});

describe('Group adventures react at once', () => {
  const steady = (ticks: number) => () => ticks;
  const net = (players: number, delay: (t: number, i: number) => number) => {
    const n = new FakeNetwork(players, delay, 'divide', 7, 'adventure');
    n.run(40);
    for (const p of n.players) p.worst = 0;
    return n;
  };
  it('a minute of walking, shooting and teleporting back and forth, 200 ms from the server, is never corrected', () => {
    const n = net(1, steady(6));
    const p = n.players[0]!;
    let teleports = 0;
    let room = roomTitle(p.me());
    let outward = true;
    for (let t = 0; t < 3600; t++) {
      const me = p.me();
      // Right from the start to the first teleport; from then on 60 units away from each one and back onto it.
      if (teleports > 0 && me.x > pad(room === 'Cellar' ? 'cellar/T1' : 'hall/T1').x + 60) outward = false;
      const right = outward;
      n.tick(() => ({ right, left: !right, fire: true, aimDir: { x: noise(t >> 4) - 0.5, y: 1 } }));
      const now = roomTitle(p.me());
      if (now !== room) {
        teleports++;
        outward = true;
      }
      room = now;
      if (p.last!.corrected) expect(p.last!.corrected.bullets, `bullets at ${t}`).toEqual(p.prediction.state!.bullets);
    }
    expect(teleports).toBeGreaterThan(10);
    expect(p.worst).toBe(0);
  });

  it('shows your own teleport on the tick you walk onto it', () => {
    const n = net(1, steady(6));
    const p = n.players[0]!;
    let t = 0;
    while (roomTitle(p.me()) !== 'Cellar' && t++ < 600) n.tick(() => ({ right: true }));
    expect(p.shown!.players[0]).toMatchObject({ x: pad('cellar/T1').x, y: pad('cellar/T1').y });
    expect(roomTitle(n.server.players[0]!)).toBe('The Hall');
    n.run(60, () => ({}));
    expect(roomTitle(p.me())).toBe('Cellar');
    expect(roomTitle(n.server.players[0]!)).toBe('Cellar');
  });

  it("never draws a teammate between rooms, on a steady or an uneven connection", () => {
    for (const delay of [steady(6), (t: number, i: number) => 1 + Math.floor(noise(t * 7 + i) * 6)]) {
      const n = net(2, delay);
      const rooms = new Set<string>();
      for (let t = 0; t < 700; t++) {
        n.tick((i) => ({ right: i === 0 }));
        const ana = n.players[1]!.shown!.players[0]!;
        const title = roomTitle(ana);
        rooms.add(title);
        expect(title, `tick ${t}: ${ana.x}, ${ana.y}`).not.toBe('');
        if (title === 'Cellar') expect(ana.x).toBeGreaterThanOrEqual(pad('cellar/T1').x);
      }
      expect([...rooms]).toEqual(['The Hall', 'Cellar']);
    }
  });

  it('is complete on every screen once the server says so, and starts again for everyone', () => {
    const n = net(2, steady(3));
    for (const m of n.server.players) Object.assign(m, theWorld()!.exit);
    n.run(20);
    for (const p of n.players) expect(p.shown!.phase).toBe('complete');
    n.run(40);
    n.tick((i) => ({ action: i === 1 }));
    n.run(20);
    for (const p of n.players) expect(roomTitle(p.shown!.players[0]!)).toBe('The Hall');
    expect(n.server.runTicks).toBeLessThan(25);
  });

  it("sends no walls, and each browser fills in the world's", () => {
    const n = net(4, steady(1));
    n.run(300, (i, t) => ({ fire: true, aimDir: { x: noise(i * 99 + (t >> 5)) - 0.5, y: noise(i * 77 + (t >> 5)) - 0.5 } }));
    const snapshot = toSnapshot(n.server);
    expect(snapshot.walls).toEqual([]);
    expect(n.server.walls).toHaveLength(1);
    expect(n.players[0]!.prediction.state!.walls).toBe(theWorld()!.walls);
    console.log(`an adventure update with 4 players shooting (${n.server.bullets.length} bullets): ${JSON.stringify(snapshot).length} bytes`);
  });
});

describe('Items react at once in groups', () => {
  /** A corridor to the right: buffs, a key, its door, dynamite, a cracked wall, a turret and a letter. */
  const corridor = {
    hall: roomFile(3840, 640, [
      startAt(200, 320), exit(3700, 320), item('speed', 400, 320), item('attack-speed', 500, 320), item('key', 600, 320, 'K'), door(900, 0, 20, 640, 'K'),
      item('dynamite', 1100, 320), item('turret', 1200, 320), cracked(1500, 0, 20, 640), item('letter', 1700, 320, 'Note', 'x'.repeat(1000)),
    ]),
  };
  const net = (players: number, delay: number) => {
    useRooms(corridor);
    const n = new FakeNetwork(players, () => delay, 'divide', 7, 'adventure');
    n.run(40);
    for (const p of n.players) p.worst = 0;
    return n;
  };

  it('is never corrected while one player uses everything, 200 ms from the server', () => {
    const n = net(1, 6);
    const p = n.players[0]!;
    const me = () => p.prediction.state!.players[0]!;
    let doorAt = 0;
    let lit = 0;
    for (let t = 1; t < 900; t++) {
      const press = { grenade: t === 300, turretTap: t === 320 || t === 330 || t === 340 };
      n.tick(() => ({ right: true, fire: true, aimDir: { x: 1, y: 0 }, ...press }));
      if (press.grenade) lit = p.prediction.state!.fuses.length;
      if (!doorAt && p.prediction.state!.opened.length) {
        doorAt = t;
        expect(n.server.opened).toEqual([]);
      }
      const { corrected } = p.last!;
      if (!corrected) continue;
      const now = p.prediction.state!;
      for (const key of ['taken', 'dropped', 'opened', 'fuses', 'turrets', 'blasts'] as const) expect(corrected[key], `${key} at ${t}`).toEqual(now[key]);
      expect(corrected.players[0]!.items, `items at ${t}`).toEqual(me().items);
    }
    expect(p.worst).toBe(0);
    expect(doorAt).toBeGreaterThan(0);
    expect(lit).toBe(1);
    expect(n.server.opened).toHaveLength(2);
    expect(me().x).toBeGreaterThan(1700);
    expect(countOf(me(), 'letter')).toBe(1);
    expect(FUSE_TICKS).toBe(180);
  });

  it("puts it right when a teammate was first, and shows a teammate's key and door everywhere", () => {
    const n = net(2, 6);
    const [ana, ben] = n.server.players;
    Object.assign(ana!, { x: 520, y: 320 });
    Object.assign(ben!, { x: 690, y: 320 });
    n.run(30);
    // Ben sets out a moment before Ana, so the server gives him the key while on her screen it still lies on the ground.
    let anaHadIt = false;
    for (let t = 0; t < 60; t++) {
      n.tick((i) => (i === 0 ? { right: t >= 4 && t < 18 } : { left: t < 16 }));
      anaHadIt ||= n.players[0]!.prediction.state!.players[0]!.items.some((i) => itemOf(i)!.kind === 'key');
    }
    n.run(30);
    const has = (s: { players: { items: number[] }[] }) => s.players.map((m) => m.items.filter((i) => itemOf(i)!.kind === 'key').length);
    expect(anaHadIt).toBe(true);
    expect(has(n.server)).toEqual([0, 1]);
    for (const p of n.players) expect(has(p.prediction.state!)).toEqual(has(n.server));
  });

  it('leaves a key on the ground, but not when the last one leaves', () => {
    useRooms(corridor);
    const s = quest();
    s.addMember('Ana', 'ana');
    s.addMember('Ben', 'ben');
    Object.assign(s.state.players[0]!, { x: 600, y: 320 });
    s.tick();
    s.removeMember(1);
    expect(s.state.dropped).toHaveLength(1);
    Object.assign(s.state.players[0]!, { x: 600, y: 320 });
    s.tick();
    expect(countOf(s.state.players[0]!, 'key')).toBe(1);
    s.removeMember(2);
    s.addMember('Cy');
    expect([s.state.dropped, s.state.away.map((a) => countOf(a.member, 'key'))]).toEqual([[], [0, 1]]);
  });

  it('never sends the text of a letter', () => {
    const n = net(1, 1);
    Object.assign(n.server.players[0]!, { x: 1700, y: 320 });
    n.run(5);
    expect(countOf(n.server.players[0]!, 'letter')).toBe(1);
    expect(JSON.stringify(toSnapshot(n.server))).not.toContain('xxx');
  });
});

describe('over the real server', () => {
  let root: string;
  let server: RunningServer;
  const log: string[] = [];
  const start = () => startServer({ port: 0, host: '127.0.0.1', distDir: root, dataDir: join(root, 'data'), log: (m) => log.push(m), saveDebounceMs: 1 });
  beforeAll(async () => {
    useRooms(testRooms());
    root = mkdtempSync(join(tmpdir(), 'arena-adventure-'));
    server = await start();
  });
  afterAll(async () => {
    await server.close();
    rmSync(root, { recursive: true, force: true });
  });

  const client = async (name: string) => {
    const ws = new WebSocket(`ws://127.0.0.1:${server.port}/ws`);
    const messages: ServerMessage[] = [];
    ws.on('message', (d) => messages.push(JSON.parse(d.toString()) as ServerMessage));
    await new Promise((done) => ws.once('open', done));
    const send = (m: unknown) => ws.send(JSON.stringify(m));
    send({ t: 'hello', name });
    const wait = async <T extends ServerMessage['t']>(t: T, ok: (m: Extract<ServerMessage, { t: T }>) => boolean = () => true) => {
      for (let i = 0; i < 300; i++) {
        const m = messages.find((x): x is Extract<ServerMessage, { t: T }> => x.t === t && ok(x as Extract<ServerMessage, { t: T }>));
        if (m) return m;
        await new Promise((r) => setTimeout(r, 10));
      }
      throw new Error(`no ${t}`);
    };
    return { ws, send, wait, messages };
  };

  it('creates, lists, joins and saves an adventure group', async () => {
    const ana = await client('Ana');
    ana.send({ t: 'create', name: 'Quest', map: 'ruins', game: 'adventure', difficulty: 'hard' });
    const { groupId } = await ana.wait('joined');
    ana.send({ t: 'input', n: 1, input: { ...NO_INPUT, right: true } });
    await ana.wait('snap', (m) => m.state.game === 'adventure' && m.state.phase === 'playing' && m.ack === 1);
    const ben = await client('Ben');
    await ben.wait('lobby', (m) => m.groups.some((g) => g.id === groupId && g.game === 'adventure' && g.difficulty === 'hard'));
    ben.send({ t: 'join', groupId });
    const snap = await ben.wait('snap', (m) => m.state.players.length === 2);
    expect(snap.state.players.every((m) => m.inRun)).toBe(true);
    expect(snap.state.difficulty).toBe('hard');
    ana.ws.close();
    ben.ws.close();
    await ana.wait('lobby');
    await server.close();
    const saved = JSON.parse(readFileSync(join(root, 'data', 'groups.json'), 'utf8')) as { groups: { game: string; difficulty: string }[] };
    expect(saved.groups.map((g) => [g.game, g.difficulty])).toEqual([['adventure', 'hard']]);
    server = await start();
    const cy = await client('Cy');
    await cy.wait('lobby', (m) => m.groups.some((g) => g.name === 'Quest' && g.game === 'adventure' && g.difficulty === 'hard'));
    cy.ws.close();
  });

  it('refuses to create or join one while the world has mistakes, and Survival still works', async () => {
    useRooms({ hall: roomFile(960, 640, []) });
    await server.close();
    server = await start();
    expect(log).toContain('[world] The world has no exit.');
    const ana = await client('Ana');
    ana.send({ t: 'create', name: 'Broken', map: 'divide', game: 'adventure' });
    expect((await ana.wait('error')).message).toBe(BROKEN_WORLD);
    const quest = (await ana.wait('lobby', (m) => m.groups.length > 0)).groups[0]!;
    ana.messages.length = 0;
    ana.send({ t: 'join', groupId: quest.id });
    expect((await ana.wait('error')).message).toBe(BROKEN_WORLD);
    ana.send({ t: 'create', name: 'Fine', map: 'divide' });
    await ana.wait('snap', (m) => m.state.game === 'survival' && m.state.phase === 'shop');
    ana.ws.close();
  });
});

describe('Fighting in a group reacts at once', () => {
  const at = (x: number, y: number, id = 'hall'): Vec => ({ x: theWorld()!.rooms.find((r) => r.id === id)!.x + x, y });
  const fight = (hall: Parameters<typeof roomFile>[2], players: number, delay: (t: number, i: number) => number) => {
    useRooms({ hall: roomFile(1920, 1280, [startAt(150, 1150), exit(1800, 1180), ...hall]) });
    const n = new FakeNetwork(players, delay, 'divide', 7, 'adventure');
    n.run(80);
    return n;
  };
  /** Moves someone on the server, and waits until every browser has heard of it. */
  const place = (n: FakeNetwork, i: number, p: Vec) => {
    Object.assign(n.server.players[i]!, p);
    n.run(20);
  };

  it('a chaser 200 ms from the server disappears as soon as your bullet reaches it', () => {
    const n = fight([enemy('chaser', 700, 640), enemy('chaser', 1700, 200)], 1, () => 6);
    const p = n.players[0]!;
    place(n, 0, at(500, 640));
    const aimDir = { x: 1, y: 0 };
    let bullet = 0;
    for (; bullet < 60 && p.prediction.state!.enemies.length === 2; bullet++) n.tick(() => ({ fire: true, aimDir }));
    // The chaser comes closer meanwhile, so sooner than a bullet flies 200 units.
    expect(bullet).toBeLessThan(22);
    expect(n.server.enemies).toHaveLength(2);
    n.run(12);
    expect(n.server.enemies).toHaveLength(1);
    expect(p.prediction.state!.enemies).toHaveLength(1);
  });

  it('only the server decides hits, deaths, hearts and doors', () => {
    const n = fight([enemy('chaser', 700, 640), clearedDoor(1000, 0, 20, 1280), item('heart', 300, 100)], 2, () => 6);
    const [ana] = n.players;
    const copy = () => ana!.prediction.state!;
    // Touched only on her own screen.
    copy().enemies[0]!.x = ana!.me().x;
    copy().enemies[0]!.y = ana!.me().y;
    n.tick();
    expect(copy().players[0]!.lives).toBe(2);
    n.run(20);
    expect(n.server.players[0]!.lives).toBe(2);
    expect(copy().enemies[0]).toMatchObject(at(700, 640));
    // Gone only on her own screen: the door stays shut there.
    copy().enemies = [];
    n.tick();
    expect(copy().opened).toEqual([]);
    // Dead on the server: the browser hears of it, and that she is back.
    n.server.players[0]!.out = true;
    n.server.players[0]!.lives = 0;
    n.run(12);
    expect(copy().players[0]).toMatchObject({ out: true, lives: 0 });
    n.server.taken = [0];
    n.server.players[1]!.items = [0];
    Object.assign(n.server.players[1]!, { x: n.server.players[0]!.x, y: n.server.players[0]!.y });
    n.run(12);
    expect(copy().players[0]).toMatchObject({ out: false, lives: 2 });
    n.server.enemies = [];
    n.run(12);
    expect(copy().opened).toEqual([0]);
  });

  it('200 ms from the server, the key of a dead teammate opens a door for good, and only their heart is taken', () => {
    const n = fight([door(1000, 0, 20, 1280, 'Cellar key'), item('key', 300, 100, 'Cellar key')], 2, () => 6);
    const [ana, ben] = n.server.players;
    n.server.taken = [0];
    Object.assign(ben!, { items: [0, powerUpNumber('laser-bot'), powerUpNumber('heart')], purse: 80, lives: 1, invulnerableTicks: 0 });
    place(n, 0, at(900, 640));
    place(n, 1, at(700, 300));
    n.run(12);
    n.server.shooterShots.push({ x: ben!.x, y: ben!.y, vx: 0.001, vy: 0 });
    n.run(20);
    expect([ben!.out, n.server.dropped.length]).toEqual([true, 1]);
    const copies = n.players.map((p) => () => p.prediction.state!);
    for (const copy of copies) expect([copy().players[1]!.items, copy().players[1]!.purse]).toEqual([[0, powerUpNumber('laser-bot')], 80]);
    let shut = 0;
    let opened = false;
    for (let t = 0; t < 90; t++) {
      n.tick((i) => (i === 0 ? { right: true } : {}));
      const now = copies[0]!().opened.length > 0;
      if (opened && !now) shut++;
      opened ||= now;
    }
    expect([opened, shut, n.server.opened]).toEqual([true, 0, [0]]);
    expect(copies[0]!().players[0]!.x).toBeGreaterThan(at(1050, 0).x);
    place(n, 0, at(700, 300));
    n.run(20);
    for (const state of [n.server, ...copies.map((c) => c())]) {
      expect(state.players.map((m) => [m.out, m.items, m.purse])).toEqual([[false, [], 0], [false, [0, powerUpNumber('laser-bot')], 80]]);
      expect(state.dropped).toEqual([]);
    }
    expect(ana!.items).toEqual([]);
  });

  it('enemies glide on every screen, and both sides end up the same', () => {
    const uneven = (t: number, i: number) => 1 + Math.floor(noise(t * 7 + i) * 6);
    const n = fight([enemy('chaser', 900, 300, 4), enemy('chaser', 900, 900, 4), enemy('shooter', 1200, 640, 4), enemy('boss', 1500, 640, 200)], 2, uneven);
    place(n, 0, at(600, 500));
    place(n, 1, at(600, 800));
    const last = new Map<number, Vec>();
    let furthest = 0;
    let moved = 0;
    for (let t = 0; t < 400; t++) {
      for (const m of n.server.players) m.invulnerableTicks = 100;
      n.tick((i, k) => ({ left: noise((k >> 5) + i) < 0.5, right: noise((k >> 5) + i) >= 0.5, up: (k >> 6) % 2 === 0, down: (k >> 6) % 2 === 1 }));
      const shown = n.players[0]!.shown!;
      for (const foe of [...shown.enemies, ...shown.shooters, ...shown.bosses]) {
        const was = last.get(foe.id!);
        if (was) furthest = Math.max(furthest, Math.hypot(foe.x - was.x, foe.y - was.y));
        if (was && was.x !== foe.x) moved++;
        last.set(foe.id!, { x: foe.x, y: foe.y });
      }
    }
    expect(moved).toBeGreaterThan(500);
    // 2 units are a chaser's step; a correction adds a little.
    expect(furthest).toBeLessThan(12);
    n.run(60);
    const copy = n.players[0]!.prediction.state!;
    expect(copy.enemies.map((e) => [e.id, e.tier, e.awake])).toEqual(n.server.enemies.map((e) => [e.id, e.tier, e.awake]));
    expect(copy.bosses[0]!.hp).toBe(n.server.bosses[0]!.hp);
  });

  it('joining, dying, leaving and losing come out the same on both sides', () => {
    const n = fight([enemy('shooter', 1200, 200)], 2, () => 4);
    const s = n.server;
    const die = (i: number) => {
      Object.assign(s.players[i]!, { lives: 1, invulnerableTicks: 0 });
      s.shooterShots.push({ x: s.players[i]!.x, y: s.players[i]!.y, vx: 0.001, vy: 0 });
      n.run(12);
    };
    die(1);
    for (const p of n.players) expect(p.prediction.state!.players.map((m) => m.out)).toEqual([false, true]);
    // The dead player's screen shows the living one's room, and their own keys do nothing.
    n.run(20, (i) => (i === 1 ? { right: true, fire: true } : {}));
    expect(n.players[1]!.me()).toMatchObject({ x: s.players[1]!.x, y: s.players[1]!.y });
    expect(n.players[1]!.worst).toBe(0);
    die(0);
    for (const p of n.players) expect(p.prediction.state!.phase).toBe('lost');
    n.run(40);
    n.tick((i) => ({ action: i === 1 }));
    n.run(12);
    for (const p of n.players) expect(p.prediction.state).toMatchObject({ phase: 'playing', players: [{ out: false, lives: 2 }, { out: false, lives: 2 }] });
  });

  const bossRooms = (hall: Parameters<typeof roomFile>[2], den: Parameters<typeof roomFile>[2], players = 2) => {
    useRooms({
      den: roomFile(1920, 1280, [teleport('T1', 150, 1150, 'lobby/T2'), ...den]),
      hall: roomFile(1920, 1280, [teleport('T1', 150, 150, 'lobby/T1'), ...hall]),
      lobby: roomFile(960, 640, [startAt(150, 500), exit(800, 500), teleport('T1', 150, 150, 'hall/T1'), teleport('T2', 600, 150, 'den/T1')]),
    });
    expect(theWorld()).not.toBeNull();
    const n = new FakeNetwork(players, () => 6, 'divide', 7, 'adventure');
    n.run(80);
    return n;
  };

  it('with 200 ms to the server the strips are seen at least 0.8 seconds before the lasers, in the same place', () => {
    const n = bossRooms([enemy('laser-boss', 900, 640)], []);
    place(n, 0, at(600, 640));
    const copy = () => n.players[0]!.prediction.state!;
    let warned = 0;
    let marked = 0;
    for (let t = 0; t < 600; t++) {
      n.server.players[0]!.invulnerableTicks = 100;
      n.tick();
      const [boss] = copy().bosses;
      if (!boss?.attack) {
        warned = 0;
        continue;
      }
      if (lasersOn(boss)) {
        if (warned > 0) {
          expect(warned).toBeGreaterThanOrEqual(48);
          marked++;
        }
        warned = 0;
        continue;
      }
      warned++;
      // The server has marked the same strips: nothing here was made up.
      const real = n.server.bosses[0]!.attack;
      if (real) expect(boss.attack.angle).toBeCloseTo(real.angle, 2);
    }
    expect(marked).toBeGreaterThanOrEqual(2);
  });

  it('two players fight two bosses in two rooms, and each sees their own', () => {
    const n = bossRooms([enemy('laser-boss', 900, 640, 60)], [enemy('wave-boss', 900, 640, 60), wall(400, 1000, 200, 20)]);
    place(n, 0, at(600, 640));
    place(n, 1, at(600, 640, 'den'));
    const seen = [false, false];
    let furthest = 0;
    const last = new Map<number, Vec>();
    for (let t = 0; t < 500; t++) {
      for (const m of n.server.players) m.invulnerableTicks = 100;
      n.tick();
      seen[0] ||= n.server.bosses.some((b) => b.attack && b.x > at(0, 0).x);
      seen[1] ||= n.server.waves.length > 0;
      const [a, b] = n.players.map((p) => p.shown!);
      const mine = [bossNear(a!, a!.players[0]!), bossNear(b!, b!.players[1]!)];
      expect(mine.map((x) => theWorld()!.enemies[x!.id!]!.kind)).toEqual(['laser-boss', 'wave-boss']);
      for (const x of mine) {
        const was = last.get(x!.id!);
        if (was) furthest = Math.max(furthest, Math.hypot(x!.x - was.x, x!.y - was.y));
        last.set(x!.id!, { x: x!.x, y: x!.y });
      }
    }
    expect(seen).toEqual([true, true]);
    expect(furthest).toBeLessThan(6);
    // Both get the life, wherever they are.
    n.server.bosses[0]!.hp = 1;
    const target = n.server.bosses[0]!;
    n.server.bullets.push({ x: target.x - 50, y: target.y, vx: 600, vy: 0, damage: 1, owner: 1 });
    n.run(14);
    for (const p of n.players) expect(p.prediction.state!.players.map((m) => m.lives)).toEqual([3, 3]);
    for (const p of n.players) expect(p.prediction.state!.bosses).toHaveLength(1);
  });

  it('a browser running ahead decides no hits, calls or rewards', () => {
    const n = bossRooms([enemy('wave-boss', 900, 640, 60), wall(400, 1000, 200, 20), appears(enemy('chaser', 1500, 300), 'boss-half')], []);
    place(n, 0, at(600, 640));
    const copy = () => n.players[0]!.prediction.state!;
    copy().waves = [{ ...at(620, 640), radius: 10 }];
    copy().bosses[0]!.hp = 20;
    n.tick();
    expect([copy().players[0]!.lives, copy().coming.length]).toEqual([2, 0]);
    copy().bosses = [];
    n.tick();
    expect(copy().players[0]!.lives).toBe(2);
    n.server.bosses[0]!.hp = 30;
    n.run(12);
    expect(copy().coming).toHaveLength(1);
    n.run(60);
    expect(copy().enemies).toHaveLength(1);
  });

  it('200 ms away, two fight in an arena: nobody is taken out and put back, and new enemies and power-ups come from the server', () => {
    const n = bossRooms([enemy('laser-boss', 1200, 640), wall(700, 300, 20, 600)], []);
    place(n, 0, at(400, 1000));
    place(n, 1, at(150, 200));
    const lobby = theWorld()!.rooms.find((r) => r.id === 'lobby')!;
    const copies = () => n.players.map((p) => p.prediction.state!);
    const safe = () => n.server.players.forEach((m) => (m.invulnerableTicks = 100));
    const last = new Map<number, Vec>();
    let furthest = 0;
    let came = 0;
    let marked = 0;
    // Ben walks over the teleport again and again; his own copy must not let him out either.
    for (let t = 0; t < 1400; t++) {
      safe();
      n.tick((i) => (i === 1 ? (Math.floor(t / 30) % 2 ? { down: true } : { up: true }) : {}));
      for (const s of copies()) expect(s.players[1]!.x).toBeLessThan(lobby.x);
      expect(n.server.players[1]!.x).toBeLessThan(lobby.x);
      const shown = n.players[0]!.shown!;
      marked = Math.max(marked, shown.coming.length);
      came = Math.max(came, shown.enemies.length + shown.shooters.length);
      for (const e of [...shown.enemies, ...shown.shooters]) {
        const was = last.get(e.id!);
        if (was) furthest = Math.max(furthest, Math.hypot(e.x - was.x, e.y - was.y));
        last.set(e.id!, { x: e.x, y: e.y });
      }
    }
    expect([marked, came]).toEqual([10, 20]);
    // A few that have just appeared are corrected by up to about 50 units. That fades, 23% per tick, on top of their own 2.
    expect(furthest).toBeLessThan(15);

    // Damage only on a copy leaves nothing; on the server it does, for both.
    const [mine] = copies();
    mine!.bosses[0]!.dealt = 500;
    n.tick();
    expect(copies()[0]!.dropped).toEqual([]);
    n.run(12, () => ({}));
    n.server.bosses[0]!.dealt = 100;
    safe();
    n.run(12);
    expect(copies().map((s) => s.dropped.length)).toEqual([1, 1]);

    // A copy that thinks the boss is dead keeps the arena closed, until the server opens it.
    place(n, 1, at(150, 200));
    n.run(20);
    copies()[1]!.bosses = [];
    n.players[1]!.worst = 0;
    n.run(5, (i) => (i === 1 ? { up: true } : {}));
    expect(copies()[1]!.players[1]!.x).toBeLessThan(lobby.x);
    const target = n.server.bosses[0]!;
    target.hp = 1;
    n.server.bullets.push({ x: target.x - 50, y: target.y, vx: 600, vy: 0, damage: 1, owner: 1 });
    n.run(20);
    place(n, 1, at(150, 220));
    n.run(20);
    n.run(20, (i) => (i === 1 ? { up: true } : {}));
    expect(n.server.enemies).toEqual([]);
    expect(copies()[1]!.players[1]!.x).toBeGreaterThanOrEqual(lobby.x);
  });

  it('200 ms away, a third player comes into the arena where two fight, and stays', () => {
    const n = bossRooms([enemy('laser-boss', 1200, 640), wall(700, 300, 20, 600)], [], 3);
    const [hall, lobby] = ['hall', 'lobby'].map((id) => theWorld()!.rooms.find((r) => r.id === id)!);
    place(n, 0, at(400, 1000));
    place(n, 1, at(300, 1100));
    place(n, 2, { x: lobby!.x + 150, y: 230 });
    n.server.bosses[0]!.hp = 700;
    const inside = (p: Vec) => p.x >= hall!.x && p.x <= hall!.x + hall!.w;
    let entered = false;
    for (let t = 0; t < 240; t++) {
      n.server.players.forEach((m) => (m.invulnerableTicks = 100));
      // Up onto the teleport, then down and up over the closed one.
      n.tick((i) => (i !== 2 ? {} : entered && Math.floor(t / 30) % 2 ? { down: true } : { up: true }));
      const own = n.players[2]!.me();
      if (entered) expect(inside(own)).toBe(true);
      entered ||= inside(own);
    }
    n.run(20);
    expect(entered && inside(n.server.players[2]!)).toBe(true);
    expect(n.server.bosses[0]!.hp).toBeLessThan(1000);
    for (const p of n.players) expect(p.prediction.state!.bosses[0]!.awake).toBe(true);
  });

  it('stays small and quick with 150 enemies awake in one arena, its boss attacking and four players there', () => {
    const places = Array.from({ length: 149 }, (_, i) => ({ x: 1000 + (i % 30) * 28, y: 60 + Math.floor(i / 30) * 28 }));
    const n = bossRooms([enemy('wave-boss', 960, 640), ...[[660, 360], [660, 760], [1240, 360], [1240, 760]].map(([x, y]) => wall(x!, y!, 20, 160)), ...places.map(({ x, y }, i) => appears(enemy(i % 5 ? 'chaser' : 'shooter', x, y, 4), 'boss-half'))], []);
    const s = n.session;
    for (const name of ['Cy', 'Dee']) s.addMember(name);
    const { state } = s;
    callAll(state);
    const times: number[] = [];
    let size = 0;
    const room = theWorld()!.rooms.find((r) => r.id === 'hall')!;
    // Coins nobody takes: along the edge, where no player comes.
    state.coins = Array.from({ length: 100 }, (_, i) => ({ x: room.x + 5 + i * 19.1234, y: 1275.4321, value: 20 }));
    for (let t = 0; t < 900; t++) {
      state.players.forEach((m, i) => {
        if (t % 5 === 0) Object.assign(m, { x: room.x + 960 + 600 * Math.sin(t / 60 + (i * Math.PI) / 2), y: 640 + 500 * Math.cos(t / 60 + (i * Math.PI) / 2), arrivedOn: null });
        m.invulnerableTicks = 100;
        if (t % 10 === 0) state.bullets.push({ x: m.x, y: m.y, vx: 600, vy: 0, damage: 1, owner: m.slot });
      });
      const before = performance.now();
      s.tick();
      times.push(performance.now() - before);
      size = Math.max(size, JSON.stringify(toSnapshot(state)).length);
    }
    expect(state.enemies.length + state.shooters.length + state.bosses.length + state.coming.length).toBeGreaterThan(120);
    const average = times.reduce((a, b) => a + b) / times.length;
    expect(state.coins.length).toBeGreaterThanOrEqual(100);
    console.log(`[full arena] update up to ${size} bytes; tick ${average.toFixed(2)} ms on average, worst ${Math.max(...times).toFixed(1)} ms`);
    expect(average).toBeLessThan(5);
  });

  it('stays small and quick with 200 enemies on Hard, among them the crowd of a main boss that makes two attacks at once while four players deflect', () => {
    const places = Array.from({ length: 149 }, (_, i) => ({ x: 1000 + (i % 30) * 28, y: 60 + Math.floor(i / 30) * 28 }));
    const n = bossRooms([enemy('main-boss', 960, 640), ...[[660, 360], [660, 760], [1240, 360], [1240, 760]].map(([x, y]) => wall(x!, y!, 20, 160)), ...places.map(({ x, y }, i) => appears(enemy(i % 5 ? 'chaser' : 'shooter', x, y, 4), 'boss-half'))], []);
    const s = n.session;
    for (const name of ['Cy', 'Dee']) s.addMember(name);
    const { state } = s;
    state.difficulty = 'hard';
    callAll(state);
    // Ten more, so that the crowd fills it up to the limit.
    state.enemies.push(...state.enemies.slice(0, 10).map((e, i) => ({ ...e, id: 2000 + i, room: 1 })));
    const room = theWorld()!.rooms.find((r) => r.id === 'hall')!;
    state.coins = Array.from({ length: 100 }, (_, i) => ({ x: room.x + 5 + i * 19.1234, y: 1275.4321, value: 20 }));
    Object.assign(state.bosses[0]!, { hp: 12000, maxHp: 30000 });
    const times: number[] = [];
    let size = 0;
    let most = 0;
    let both = 0;
    let thrown = 0;
    for (let t = 0; t < 900; t++) {
      // Everyone sends out their blast wave as often as they can, each time at two rings.
      if (t % 300 === 0) {
        const { x, y } = state.bosses[0]!;
        state.waves.push({ x, y, radius: 300 }, { x, y, radius: 420 });
        for (const m of state.players) state.playerWaves.push({ x: m.x, y: m.y, radius: 14, owner: m.slot, hit: [], extra: 0 });
      }
      state.players.forEach((m, i) => {
        if (t % 5 === 0) Object.assign(m, { x: room.x + 960 + 600 * Math.sin(t / 60 + (i * Math.PI) / 2), y: 640 + 500 * Math.cos(t / 60 + (i * Math.PI) / 2), arrivedOn: null });
        m.invulnerableTicks = 100;
        if (t % 10 === 0) state.bullets.push({ x: m.x, y: 1270, vx: 600, vy: 0, damage: 1, owner: m.slot });
      });
      const before = performance.now();
      s.tick();
      times.push(performance.now() - before);
      size = Math.max(size, JSON.stringify(toSnapshot(state)).length);
      most = Math.max(most, state.enemies.length + state.shooters.length + state.bosses.length + state.coming.length);
      if (state.bosses[0]!.lasers && state.bosses[0]!.attack) both++;
      thrown = Math.max(thrown, state.thrown.length);
    }
    const average = times.reduce((a, b) => a + b) / times.length;
    console.log(`[200 enemies] up to ${most}; ${thrown} parts thrown back; update up to ${size} bytes; tick ${average.toFixed(2)} ms on average, worst ${Math.max(...times).toFixed(1)} ms`);
    expect(most).toBe(200);
    expect(both).toBeGreaterThan(80);
    expect(thrown).toBeGreaterThan(20);
    expect(size).toBeLessThan(45_000);
    // 1 ms in plain Node, as on the server; Vitest's vm pools take five times as long.
    expect(average).toBeLessThan(10);
  }, 20_000);

  it('stays small and quick with 150 enemies, three bosses attacking and four players in different rooms', () => {
    const kinds = [null, 'laser-boss', 'wave-boss', 'wave-boss'] as const;
    const files = Object.fromEntries(['a', 'b', 'c', 'd'].map((id, r, ids) => [id, roomFile(1920, 1280, [
      teleport('T', 150, 150, `${ids[(r + 1) % 4]}/U`), teleport('U', 150, 400),
      ...(r === 0 ? [startAt(150, 1100), exit(1800, 1180)] : []),
      ...[600, 900, 1200].map((x, i) => wall(x, i % 2 ? 0 : 400, 20, 880)),
      ...(kinds[r] ? [enemy(kinds[r], 1400, 640, 500)] : []),
      ...Array.from({ length: r > 0 ? 37 : 36 }, (_, i) => enemy(i % 4 ? 'chaser' : 'shooter', 660 + (i % 10) * 24, 100 + Math.floor(i / 10) * 40, 1 + (i % 4))),
    ])]));
    useRooms(files);
    expect(theWorld()!.enemies).toHaveLength(150);
    const s = quest();
    for (const name of ['Ana', 'Ben', 'Cy', 'Dee']) s.addMember(name);
    const { state } = s;
    for (const foe of [...state.enemies, ...state.shooters, ...state.bosses]) foe.awake = true;
    const times: number[] = [];
    let size = 0;
    let waves = 0;
    for (let t = 0; t < 900; t++) {
      state.players.forEach((m, i) => {
        const room = theWorld()!.rooms[i]!;
        if (t % 5 === 0) Object.assign(m, { x: room.x + 1500 + 300 * Math.sin(t / 90 + i), y: 640 + 400 * Math.cos(t / 90 + i), arrivedOn: null });
        m.invulnerableTicks = 100;
      });
      const before = performance.now();
      s.tick();
      times.push(performance.now() - before);
      size = Math.max(size, JSON.stringify(toSnapshot(state)).length);
      waves = Math.max(waves, state.waves.length);
    }
    expect(state.bosses).toHaveLength(3);
    expect(waves).toBeGreaterThanOrEqual(2);
    const average = times.reduce((a, b) => a + b) / times.length;
    console.log(`[three bosses] update up to ${size} bytes; tick ${average.toFixed(2)} ms on average, worst ${Math.max(...times).toFixed(1)} ms`);
    expect(average).toBeLessThan(5);
  });

  it('stays small and quick with 150 enemies and four players in four rooms', () => {
    const ids = ['a', 'b', 'c', 'd'];
    const files = Object.fromEntries(ids.map((id, r) => [id, roomFile(1920, 1280, [
      teleport('T', 150, 150, `${ids[(r + 1) % 4]}/U`), teleport('U', 150, 400),
      ...(r === 0 ? [startAt(150, 1100), exit(1800, 1180)] : []),
      ...[600, 900, 1200].map((x, i) => ({ cls: 'wall', x, y: i % 2 ? 0 : 400, w: 20, h: 880 })),
      ...Array.from({ length: r < 2 ? 38 : 37 }, (_, i) => enemy(i % 4 ? 'chaser' : 'shooter', 660 + (i % 10) * 24, 100 + Math.floor(i / 10) * 40, 1 + (i % 4))),
    ])]));
    useRooms(files);
    expect(theWorld()).not.toBeNull();
    const s = quest();
    for (const name of ['Ana', 'Ben', 'Cy', 'Dee']) s.addMember(name);
    const { state } = s;
    for (const foe of [...state.enemies, ...state.shooters]) foe.awake = true;
    const times: number[] = [];
    let size = 0;
    for (let t = 0; t < 900; t++) {
      state.players.forEach((m, i) => {
        const room = theWorld()!.rooms[i]!;
        // Round the far side of the room, always in reach and never caught.
        if (t % 5 === 0) Object.assign(m, { x: room.x + 1500 + 300 * Math.sin(t / 90 + i), y: 640 + 400 * Math.cos(t / 90 + i), arrivedOn: null });
        m.invulnerableTicks = 100;
      });
      const before = performance.now();
      s.tick();
      times.push(performance.now() - before);
      size = Math.max(size, JSON.stringify(toSnapshot(state)).length);
    }
    expect(state.enemies.length + state.shooters.length).toBe(150);
    const average = times.reduce((a, b) => a + b) / times.length;
    console.log(`[adventure fight] update up to ${size} bytes; tick ${average.toFixed(2)} ms on average, worst ${Math.max(...times).toFixed(1)} ms`);
    expect(average).toBeLessThan(5);
  });

  it('for comparison: a late Survival wave with four players', () => {
    const s = new GroupSession('s', 'Late', { ...DEFAULT_PROGRESS, cannons: [] }, 7, 'fortress');
    for (const name of ['Ana', 'Ben', 'Cy', 'Dee']) s.addMember(name);
    startRun(s.state);
    s.state.wave = 30;
    spawnWave(s.state);
    const times: number[] = [];
    for (let t = 0; t < 600; t++) {
      for (const m of s.state.players) m.invulnerableTicks = 100;
      const before = performance.now();
      s.tick();
      times.push(performance.now() - before);
    }
    const average = times.reduce((a, b) => a + b) / times.length;
    console.log(`[survival wave 30] update ${JSON.stringify(toSnapshot(s.state)).length} bytes with ${s.state.enemies.length + s.state.shooters.length} enemies; tick ${average.toFixed(2)} ms on average`);
  });
});

describe('Shops and fight rooms in groups, 200 ms from the server', () => {
  const net = (players: number) => {
    useRooms({
      hall: roomFile(1920, 640, [startAt(200, 320), exit(1800, 320), teleport('T1', 1500, 150, 'pit/T1'), shop(700, 320), enemy('chaser', 1200, 500)]),
      pit: roomFile(1920, 640, [teleport('T1', 150, 320, 'hall/T1'), inWave(enemy('chaser', 1700, 100), 1), inWave(enemy('chaser', 1700, 500), 2)]),
    });
    const n = new FakeNetwork(players, () => 6, 'divide', 7, 'adventure');
    n.run(40);
    return n;
  };
  const at = (x: number, y: number, room = 'hall'): Vec => ({ x: theWorld()!.rooms.find((r) => r.id === room)!.x + x, y });
  const place = (n: FakeNetwork, i: number, p: Vec) => Object.assign(n.server.players[i]!, p, { arrivedOn: null, invulnerableTicks: 1e6 });
  const copy = (n: FakeNetwork, i = 0) => n.players[i]!.prediction.state!;

  it('buying shows at once, and stays when the server replies', () => {
    const n = net(1);
    place(n, 0, at(700, 300));
    n.server.players[0]!.purse = 100;
    n.run(20);
    n.tick(() => ({ buy1: true }));
    const mine = () => copy(n).players[0]!;
    expect([mine().purse, mine().level, n.server.players[0]!.purse]).toEqual([50, 2, 100]);
    n.tick(() => ({ buy3: true }));
    for (let t = 0; t < 40; t++) {
      n.tick();
      expect([mine().purse, mine().level, countOf(mine(), 'mana-potion')]).toEqual([10, 2, 1]);
    }
    expect(n.server.players[0]).toMatchObject({ purse: 10, level: 2, items: [powerUpNumber('mana-potion')] });
  });

  it('a point spent on movement speed works at once, without a jump, and wrong ones do nothing', () => {
    const n = net(1);
    place(n, 0, at(300, 300));
    n.server.players[0]!.level = 3;
    n.run(40);
    n.players[0]!.worst = 0;
    n.tick(() => ({ right: true, gear: ['learn:speed'] }));
    expect([walkFactor(copy(n).players[0]!), walkFactor(n.server.players[0]!)]).toEqual([1.05, 1]);
    n.run(40, () => ({ right: true }));
    expect(n.players[0]!.worst).toBeLessThan(1e-6);
    n.run(3, () => ({ gear: ['learn:speed', 'learn:speed', 'learn:purse', 'learn', 'drink:health', 'drink:items', 'gem:pistol'] }));
    n.run(30);
    expect(n.server.players[0]).toMatchObject({ level: 3, points: { attacks: 0, speed: 2, mana: 0, lives: 0 }, gems: {} });
  });

  it.each(['hunter', 'mage', 'warrior'] as const)('the skill of a %s shows at once and once, uses mana once, and others see it', (role) => {
    const n = net(2);
    place(n, 0, at(700, 300));
    place(n, 1, at(740, 300));
    Object.assign(n.server.players[0]!, { role, weapon: ROLES[role].first, items: [powerUpNumber('mana-potion')] });
    n.run(40);
    const made = (s: GameState) => s.bullets.length + s.playerWaves.length + s.stabs.length;
    const count = role === 'hunter' ? 9 : 1;
    n.tick((i) => (i === 0 ? { skill: true } : {}));
    expect([made(copy(n)), made(n.server), manaOf(copy(n).players[0]!)]).toEqual([count, 0, 60]);
    let [most, seen] = [0, 0];
    for (let t = 0; t < 30; t++) {
      n.tick();
      most = Math.max(most, made(copy(n)));
      seen = Math.max(seen, made(copy(n, 1)));
    }
    expect([most, seen]).toEqual([count, count]);
    // Her screen is ahead by the time of the connection.
    const ahead = copy(n).players[0]!.mana - n.server.players[0]!.mana;
    expect([ahead >= 0 && ahead <= 12, n.server.players[1]!.lives]).toEqual([true, n.server.players[1]!.fullLives]);
    n.tick((i) => (i === 0 ? { gear: ['drink:mana'] } : {}));
    expect(manaOf(copy(n).players[0]!)).toBe(100);
    n.run(40);
    expect([n.server.players[0]!.items, manaOf(n.server.players[0]!)]).toEqual([[], 100]);
  });

  it('using gear shows at once, and stays when the server replies', () => {
    const n = net(1);
    place(n, 0, at(700, 300));
    n.server.players[0]!.items = (['leather-cap', 'shotgun', 'damage', 'damage'] as const).map(powerUpNumber);
    n.run(20);
    n.tick(() => ({ gear: ['hold:shotgun', 'fit', 'wear:leather-cap'] }));
    const seen = (m: Member) => [m.weapon, extraDamage(m), m.worn];
    for (let t = 0; t < 40; t++) {
      expect(seen(copy(n).players[0]!)).toEqual(['shotgun', 2, { head: 'leather-cap' }]);
      n.tick();
    }
    expect(seen(n.server.players[0]!)).toEqual(['shotgun', 2, { head: 'leather-cap' }]);
  });

  it.each(['wand', 'fire-staff', 'spear', 'google-blaster', 'sniper-rifle'] as const)('attacking with the %s while walking is never corrected', (weapon) => {
    const n = net(1);
    place(n, 0, at(700, 300));
    Object.assign(n.server.players[0]!, { role: ARMS[weapon].role ?? 'hunter', weapon, items: weapon === 'wand' ? [] : [powerUpNumber(weapon)] });
    n.run(40);
    n.players[0]!.worst = 0;
    let most = 0;
    for (let t = 0; t < 400; t++) {
      n.tick(() => ({ fire: true, aimDir: { x: 1, y: 0 }, right: t % 60 < 30, left: t % 60 >= 30 }));
      most = Math.max(most, copy(n).bullets.length + copy(n).stabs.length);
    }
    expect(most).toBeGreaterThan(0);
    expect(n.players[0]!.worst).toBeLessThan(1e-6);
  });

  it('restoring lives shows at once, stays, and two quick presses pay once', () => {
    const n = net(1);
    place(n, 0, at(700, 300));
    Object.assign(n.server.players[0]!, { purse: 1200, lives: 6, fullLives: 7 });
    n.run(20);
    const mine = () => copy(n).players[0]!;
    for (let t = 0; t < 50; t++) {
      n.tick(() => ({ buy4: t === 0 || t === 4 }));
      expect([mine().lives, mine().fullLives, mine().purse]).toEqual([7, 7, 1100]);
      if (t === 0) expect(n.server.players[0]!.lives).toBe(6);
    }
    expect(n.server.players[0]).toMatchObject({ lives: 7, fullLives: 7, purse: 1100, items: [] });
  });

  it('walking over coins shows at once', () => {
    const n = net(1);
    n.server.coins = [{ ...at(400, 320), value: 10 }];
    n.run(20);
    let at20 = 0;
    for (let t = 0; t < 120 && !at20; t++) {
      n.tick(() => ({ right: true }));
      if (copy(n).players[0]!.purse) at20 = n.server.players[0]!.purse === 0 ? 1 : 2;
    }
    expect(at20).toBe(1);
    for (let t = 0; t < 30; t++) {
      n.tick();
      expect([copy(n).players[0]!.purse, copy(n).coins]).toEqual([10, []]);
    }
  });

  it('sells nothing for coins that a teammate took first', () => {
    const n = net(2);
    place(n, 0, at(700, 300));
    place(n, 1, at(600, 300));
    n.server.players[0]!.purse = 40;
    n.run(20);
    // Only the server's Ben is there already: a pile that Ana's screen still shows, and gives to her.
    copy(n).coins = [{ ...at(700, 300), value: 10 }];
    n.tick((i) => (i === 0 ? { buy1: true } : {}));
    // As her screen had it, also when an update has just put it right.
    expect((n.players[0]!.last!.corrected ?? copy(n)).players[0]!.level).toBe(2);
    n.run(30);
    expect([copy(n).players[0]!.purse, copy(n).players[0]!.level, n.server.players[0]!.purse]).toEqual([40, 1, 40]);
  });

  it('sells nothing in a room without a shop, whatever a browser asks for', () => {
    const n = net(1);
    place(n, 0, at(900, 300, 'pit'));
    Object.assign(n.server.players[0]!, { purse: 1000, lives: 1, fullLives: 3 });
    n.run(20);
    n.run(10, () => ({ buy1: true, buy2: true, buy3: true, buy4: true, buy5: true }));
    n.run(20);
    expect(n.server.players[0]).toMatchObject({ purse: 1000, items: [], level: 1, lives: 1 });
  });

  it('leaves coins, waves and the end of a fight to the server, and nobody is taken out and put back', () => {
    const n = net(1);
    place(n, 0, at(150, 400, 'pit'));
    n.run(20);
    const pit = theWorld()!.rooms.find((r) => r.id === 'pit')!;
    const inPit = (p: Vec) => p.x >= pit.x && p.x <= pit.x + pit.w;
    // Defeated on the copy only: no coins, no next wave, no way out.
    n.run(70);
    expect(copy(n).enemies).toHaveLength(2);
    const [target] = n.server.enemies.filter((e) => inPit(e));
    copy(n).bullets.push({ x: target!.x - 25, y: target!.y, vx: 600, vy: 0, damage: 1, owner: 1 });
    n.tick();
    expect([copy(n).coins, copy(n).fights[0]?.wave]).toEqual([[], 1]);
    n.server.enemies = n.server.enemies.filter((e) => !inPit(e));
    let left = false;
    for (let t = 0; t < 600; t++) {
      if (n.server.fights[0]?.wave === 2 && t > 300) n.server.enemies = n.server.enemies.filter((e) => !inPit(e));
      n.server.players[0]!.invulnerableTicks = 100;
      n.tick(() => (left ? {} : Math.floor(t / 20) % 2 ? { down: true } : { up: true }));
      const [here, there] = [inPit(n.players[0]!.me()), inPit(n.server.players[0]!)];
      if (!n.server.beaten.length) expect([here, there]).toEqual([true, true]);
      if (left) expect(here).toBe(false);
      left ||= !here;
    }
    expect([left, n.server.beaten.length, inPit(n.server.players[0]!)]).toEqual([true, 1, false]);
  });
});

describe('The kingdoms in groups, 200 ms from the server', () => {
  const at = (x: number, y: number, room = 'den'): Vec => ({ x: theWorld()!.rooms.find((r) => r.id === room)!.x + x, y });
  const net = (den: Parameters<typeof roomFile>[2], players = 1, props: Record<string, unknown> = {}, difficulty: Difficulty = 'easy') => {
    useRooms({
      den: roomFile(1920, 1280, [teleport('T1', 150, 150, 'hall/T1'), wall(100, 1200, 100, 20), ...den], mapProps(props)),
      hall: roomFile(960, 640, [startAt(150, 500), exit(800, 500), teleport('T1', 150, 150, 'den/T1')]),
    });
    expect(theWorld()).not.toBeNull();
    const n = new FakeNetwork(players, () => 6, 'divide', 7, 'adventure', difficulty);
    n.run(80);
    return n;
  };
  const place = (n: FakeNetwork, i: number, p: Vec) => {
    Object.assign(n.server.players[i]!, p, { arrivedOn: null });
    n.run(20);
  };
  type State = FakeNetwork['server'];

  /** For how many ticks a browser shows each warning before the attack. */
  const warnings = (n: FakeNetwork, ticks: number, warns: (s: State) => boolean, hurts: (s: State) => boolean) => {
    const seen: number[] = [];
    let warned = 0;
    for (let t = 0; t < ticks; t++) {
      n.server.players.forEach((m) => (m.invulnerableTicks = 100));
      n.tick();
      const copy = n.players[0]!.prediction.state!;
      if (warns(copy)) warned++;
      else {
        if (warned > 0 && hurts(copy)) seen.push(warned);
        warned = 0;
      }
    }
    return seen;
  };

  it("a sentry's strip, a swelling bomber and a marked charge are seen at least 0.8 seconds before they hurt", () => {
    const sentry = net([enemy('sentry', 900, 640)]);
    place(sentry, 0, at(600, 640));
    const lasers = warnings(sentry, 700, (s) => s.shooters.some((e) => e.attack && !sentryFires(e)), (s) => s.shooters.some(sentryFires));
    expect(lasers.length).toBeGreaterThanOrEqual(2);

    const bomber = net([enemy('bomber', 900, 640)]);
    place(bomber, 0, at(600, 640));
    const rings = warnings(bomber, 400, (s) => s.shooters.some((e) => e.attack), (s) => s.waves.length > 0);
    expect(rings).toHaveLength(1);

    const beast = net([enemy('charge-boss', 1300, 640)]);
    place(beast, 0, at(600, 900));
    const charges = warnings(beast, 1100, (s) => s.bosses[0]!.attack?.stage === 'marked', (s) => s.bosses[0]!.attack?.stage === 'running');
    expect(charges.length).toBeGreaterThanOrEqual(2);
    for (const warned of [...lasers, ...rings, ...charges]) expect(warned).toBeGreaterThanOrEqual(48);
  });

  it('on Hard each strip, each charge in a row and the lasers beside another attack are seen at least 0.8 seconds before they hurt, and no boss jumps', () => {
    /** Ends in the same way as `warnings`, and notes how far the boss on the screen moves in a tick. */
    const fight = (kind: string, ticks: number, warns: (b: State['bosses'][0]) => boolean, hurts: (b: State['bosses'][0]) => boolean) => {
      const n = net([enemy(kind, 1300, 640), wall(300, 1000, 200, 20)], 1, {}, 'hard');
      place(n, 0, at(600, 900));
      const boss = n.server.bosses[0]!;
      Object.assign(boss, { hp: boss.maxHp * 0.45, crowded: true });
      let was: Vec | null = null;
      let furthest = 0;
      let most = 0;
      const note = (b: State['bosses'][0]) => {
        const shown = n.players[0]!.shown!.bosses[0]!;
        if (was) furthest = Math.max(furthest, Math.hypot(shown.x - was.x, shown.y - was.y));
        was = { x: shown.x, y: shown.y };
        most = Math.max(most, laserStrips(b, theWorld()!.rooms[0]!, n.server.walls, 5).length);
        return warns(b);
      };
      const seen = warnings(n, ticks, (s) => note(s.bosses[0]!), (s) => hurts(s.bosses[0]!));
      return { seen, furthest, most };
    };
    const lasers = fight('laser-boss', 900, (b) => !!b.attack && !lasersOn(b), lasersOn);
    const charges = fight('charge-boss', 1500, (b) => b.attack?.stage === 'marked', (b) => b.attack?.stage === 'running');
    const both = fight('main-boss', 1500, (b) => !!b.lasers && !lasersOn(b), (b) => !!b.lasers && lasersOn(b));
    expect([lasers.most, both.most]).toEqual([5, 5]);
    expect(lasers.seen.length).toBeGreaterThanOrEqual(5);
    expect(charges.seen.length).toBeGreaterThanOrEqual(6);
    expect(both.seen.length).toBeGreaterThanOrEqual(3);
    for (const warned of [...lasers.seen, ...charges.seen, ...both.seen]) expect(warned).toBeGreaterThanOrEqual(48);
    // 17 a tick while it runs.
    for (const { furthest } of [lasers, charges, both]) expect(furthest).toBeLessThan(25);
    console.log(`[hard bosses] warned for at least ${[lasers, charges, both].map((f) => Math.min(...f.seen))} ticks; moved at most ${[lasers, charges, both].map((f) => f.furthest.toFixed(1))}`);
  });

  it('a charging beast never jumps on the screen, and ends where the server has it', () => {
    const n = net([enemy('charge-boss', 1300, 640)]);
    place(n, 0, at(600, 900));
    let was: Vec | null = null;
    let furthest = 0;
    let ran = 0;
    for (let t = 0; t < 900; t++) {
      n.server.players[0]!.invulnerableTicks = 100;
      n.tick();
      const b = n.players[0]!.shown!.bosses[0]!;
      if (was) furthest = Math.max(furthest, Math.hypot(b.x - was.x, b.y - was.y));
      if (b.attack?.stage === 'running') ran++;
      was = { x: b.x, y: b.y };
    }
    expect(ran).toBeGreaterThan(40);
    // 12 a tick while it runs.
    expect(furthest).toBeLessThan(20);
  });

  it('a blast wave starts at once, and whoever it pushes, and the shots of a bot and a ring cannon, never jump', () => {
    const n = net([enemy('chaser', 900, 640, 4), enemy('shooter', 800, 800, 4), enemy('boss', 1300, 640, 500)]);
    n.server.players[0]!.items = (['laser-bot', 'blast-wave', 'ring-cannon'] as const).map(powerUpNumber);
    place(n, 0, at(800, 640));
    const p = n.players[0]!;
    p.worst = 0;
    n.tick(() => ({ laser: true }));
    expect(p.prediction.state!.playerWaves).toHaveLength(1);
    const was = new Map<number, Vec>();
    let furthest = 0;
    let rings = 0;
    let waves = 1;
    let sending = true;
    for (let t = 0; t < 900; t++) {
      n.server.players[0]!.invulnerableTicks = 100;
      // Full strength again and again: this is about where they are.
      for (const e of n.server.enemies) e.tier = 4;
      for (const e of n.server.shooters) e.hp = 4;
      n.tick(() => ({ laser: t % 60 === 0, fire: true, aimDir: { x: 0, y: -1 } }));
      for (const e of [...p.shown!.enemies, ...p.shown!.shooters]) {
        const old = was.get(e.id!);
        if (old) furthest = Math.max(furthest, Math.hypot(e.x - old.x, e.y - old.y));
        was.set(e.id!, { x: e.x, y: e.y });
      }
      const sent = p.prediction.state!.playerWaves.length > 0;
      if (sent && !sending) waves++;
      sending = sent;
      if (p.prediction.state!.botShots.length > 0) rings++;
    }
    // One every 5 seconds: no wave is seen twice.
    expect([3, 4]).toContain(waves);
    expect(rings).toBeGreaterThan(60);
    expect(furthest).toBeLessThan(30);
    expect(p.worst).toBe(0);
    expect(n.server.bosses[0]?.hp ?? 0).toBeLessThan(500);
  });

  it('a deflected ring has its gap at once and keeps it, 200 ms from the server, and only the server takes health from the boss', () => {
    for (const press of [true, false]) {
      const n = net([enemy('wave-boss', 900, 640, 1000)], 2);
      n.server.players[0]!.items = [powerUpNumber('blast-wave')];
      place(n, 0, at(1300, 640));
      place(n, 1, at(1420, 640));
      for (const m of n.server.players) m.invulnerableTicks = 0;
      const boss = n.server.bosses[0]!;
      const calm = () => Object.assign(boss, { shotTicks: 9999, attack: null });
      calm();
      const lives = n.server.players.map((m) => m.lives);
      n.server.waves = [{ x: boss.x, y: boss.y, radius: 100 }];
      for (let t = 0; t < 40; t++) {
        calm();
        n.tick();
      }
      const copy = () => n.players[0]!.prediction.state!;
      const gone = (s: State) => s.waves.reduce((sum, w) => sum + (w.gone ?? []).reduce((k, [a, b]) => k + b - a + 1, 0), 0);
      expect(copy().waves).toHaveLength(1);
      let widest = 0;
      let first = -1;
      let firstOnServer = -1;
      let thrown = 0;
      for (let t = 0; t < 150; t++) {
        calm();
        n.tick((i) => ({ laser: press && i === 0 && t === 0 }));
        const now = gone(copy());
        if (copy().waves.length > 0) expect(now, `gap at ${t}`).toBeGreaterThanOrEqual(widest);
        widest = Math.max(widest, now);
        if (now > 0 && first < 0) first = t;
        if (gone(n.server) > 0 && firstOnServer < 0) firstOnServer = t;
        thrown = Math.max(thrown, copy().thrown.length);
        // 1 is the blast wave's own hit.
        expect(copy().bosses[0]!.hp).toBeGreaterThanOrEqual(boss.hp - 1);
      }
      n.run(12);
      expect(n.server.players.map((m, i) => lives[i]! - m.lives)).toEqual(press ? [0, 0] : [1, 1]);
      expect([widest > 10, thrown > 0, boss.hp]).toEqual(press ? [true, true, 980] : [false, false, 1000]);
      if (press) expect(first).toBeLessThan(firstOnServer);
      expect([copy().thrown, copy().bosses[0]!.hp]).toEqual([[], boss.hp]);
    }
  });

  it("a laser bot on Easy shows each of its shots once, 200 ms from the server", () => {
    const n = net([enemy('boss', 900, 640, 500)]);
    n.server.players[0]!.items = [powerUpNumber('laser-bot')];
    place(n, 0, at(700, 640));
    n.run(40);
    const p = n.players[0]!;
    let [shown, was] = [0, 0];
    const hp = n.server.bosses[0]!.hp;
    for (let t = 0; t < 600; t++) {
      n.server.players[0]!.invulnerableTicks = 100;
      Object.assign(n.server.bosses[0]!, at(900, 640), { shotTicks: 9999 });
      n.tick();
      const now = p.prediction.state!.botShots.length;
      expect(now).toBeLessThanOrEqual(1);
      if (now > was) shown++;
      was = now;
    }
    const fired = (hp - n.server.bosses[0]!.hp) / 5;
    expect([10, 11]).toContain(fired);
    expect(Math.abs(shown - fired)).toBeLessThanOrEqual(1);
  });

  it('a respawned player can walk as soon as they see it, and no screen goes back, 200 ms from the server', () => {
    for (const everyone of [false, true]) {
      const n = net([enemy('chaser', 1800, 1200, 4)], 2);
      place(n, 0, at(600, 300));
      place(n, 1, at(600, 800));
      const [ana, ben] = n.server.players;
      for (const m of everyone ? [ana!, ben!] : [ana!]) Object.assign(m, { out: true, outTick: n.server.runTicks, lives: 0 });
      n.run(40);
      const shows = () => n.players.map((p) => `${p.shown!.phase} ${p.shown!.players[0]!.out}`);
      const before = everyone ? 'lost true' : 'playing true';
      expect(shows()).toEqual([before, before]);
      expect(respawn(n.server, ana!, 'Ana')).toContain('Ana is back');
      const seen: string[][] = [[], []];
      let from: number | null = null;
      for (let t = 0; t < 120; t++) {
        // Right all the time, but only from when they see it.
        const back = !n.players[0]!.shown!.players[0]!.out;
        if (back && from === null) {
          from = n.players[0]!.me().x;
          n.players[0]!.worst = 0;
        }
        n.tick((i) => ({ right: i === 0 && back }));
        if (from !== null && t % 10 === 9) expect(n.players[0]!.me().x).toBeGreaterThan(from);
        shows().forEach((now, i) => seen[i]!.at(-1) !== now && seen[i]!.push(now));
      }
      for (const list of seen) expect(list).toEqual([before, 'playing false']);
      expect(n.players[0]!.worst).toBeLessThan(1);
      n.run(20);
      expect(n.players[0]!.me().x).toBeCloseTo(ana!.x, 3);
      expect(ben!.out).toBe(everyone);
    }
  });

  it('a group continues from a checkpoint without anyone gliding or going back, and who joined meanwhile comes along', () => {
    const n = net([enemy('chaser', 1800, 1200, 4)], 2);
    const arena = theWorld()!.rooms.findIndex((r) => r.id === 'den');
    // As if the den were an arena that is won, with its checkpoint in the hall.
    theWorld()!.rooms[arena]!.checkpoint = 'hall/T1';
    place(n, 0, at(600, 300));
    place(n, 1, at(600, 800));
    n.server.beaten = [arena];
    for (const m of n.server.players) Object.assign(m, { out: true, outTick: n.server.runTicks, lives: 0 });
    n.run(60);
    expect(n.players.map((p) => p.shown!.phase)).toEqual(['lost', 'lost']);
    addMember(n.server, 'Cleo');
    const pad = theWorld()!.teleports.find((t) => t.key === 'hall/T1')!;
    const seen: Set<string>[] = [new Set(), new Set()];
    n.tick((i) => ({ action: i === 1 }));
    for (let t = 0; t < 60; t++) {
      n.tick();
      n.players.forEach((p, i) => p.shown!.players.slice(0, 2).forEach((m) => seen[i]!.add(`${m.slot} ${p.shown!.phase} ${Math.round(m.x)},${Math.round(m.y)}`)));
    }
    const places = [at(600, 300), at(600, 800)].map((p, i) => `${i + 1} lost ${p.x},${p.y}`);
    for (const list of seen) expect([...list].sort()).toEqual([places[0], `1 playing ${pad.x},${pad.y}`, places[1], `2 playing ${pad.x},${pad.y}`].sort());
    expect(n.server).toMatchObject({ phase: 'playing', continues: 1 });
    expect(n.server.players[2]).toMatchObject({ x: pad.x, y: pad.y, lives: 2, out: false });
    for (const p of n.players) p.worst = 0;
    const from = n.players[1]!.me().x;
    for (let t = 0; t < 60; t++) n.tick(() => ({ right: true }));
    expect(n.players[1]!.me().x).toBeGreaterThan(from + 100);
    expect(Math.max(...n.players.map((p) => p.worst))).toBeLessThan(1);
  });

  it('an update of an older server that knows no weapons is fine too', () => {
    const n = net([enemy('chaser', 900, 640, 4)]);
    const { playerWaves: _w, botShots: _b, thrown: _t, ...old } = toSnapshot(n.server);
    for (const m of old.players as Partial<Member>[]) {
      delete m.botTicks;
      delete m.blastTicks;
      delete m.ringTicks;
    }
    const p = n.players[0]!;
    p.prediction.receive({ t: 'snap', you: 1, ack: 0, at: 1e6, state: old as ReturnType<typeof toSnapshot> });
    for (let t = 0; t < 30; t++) p.prediction.tick({ ...NO_INPUT, fire: true, laser: true });
    expect([p.prediction.state!.playerWaves, p.prediction.state!.botShots, p.prediction.state!.thrown]).toEqual([[], [], []]);
  });

  it('a browser running ahead decides no attack, no practice hit and nobody who is back', () => {
    const n = net([enemy('sentry', 900, 640), enemy('chaser', 1500, 1000)], 2, { practice: true });
    place(n, 0, at(700, 640));
    const copy = () => n.players[0]!.prediction.state!;
    copy().shooters[0]!.shotTicks = 1;
    copy().shooters[0]!.attack = null;
    n.tick();
    expect(copy().shooters[0]!.attack ?? null).toBeNull();
    // Defeated on the server; it is back once the last one has left, on every screen.
    const target = n.server.enemies[0]!;
    n.server.bullets.push({ x: target.x - 24, y: target.y, vx: 600, vy: 0, damage: 1, owner: 1 });
    n.run(12);
    expect([n.server.enemies.length, copy().enemies.length]).toEqual([0, 0]);
    for (let t = 0; t < 600 && n.server.players[0]!.sparedTick === null; t++) n.tick();
    n.run(12);
    expect(n.server.players[0]).toMatchObject({ lives: 2 });
    expect(copy().players[0]!.sparedTick).toBe(n.server.players[0]!.sparedTick);
    place(n, 0, at(200, 500, 'hall'));
    expect([n.server.enemies.length, copy().enemies.length]).toEqual([1, 1]);
    expect(n.server.coins).toEqual([]);
  });

  it("stays small and quick while four fight the main boss with sentries, bombers and runners, and 60 others wait elsewhere", () => {
    const waiting = Array.from({ length: 60 }, (_, i) => enemy(['chaser', 'shooter', 'sentry', 'bomber', 'runner'][i % 5]!, 100 + (i % 20) * 40, 100 + Math.floor(i / 20) * 40, 1 + (i % 4)));
    const own = Array.from({ length: 59 }, (_, i) => enemy(['sentry', 'bomber', 'runner', 'chaser'][i % 4]!, 1000 + (i % 20) * 28, 60 + Math.floor(i / 20) * 28, 4));
    useRooms({
      den: roomFile(1920, 1280, [teleport('T1', 150, 150, 'hall/T1'), enemy('main-boss', 960, 640), ...[[660, 360], [660, 760], [1240, 360], [1240, 760]].map(([x, y]) => wall(x!, y!, 20, 160)), ...own]),
      hall: roomFile(960, 640, [startAt(150, 500), exit(800, 500), teleport('T1', 150, 150, 'den/T1'), teleport('T2', 600, 500, 'far/T1')]),
      far: roomFile(1920, 1280, [teleport('T1', 1700, 1100, 'hall/T2'), ...waiting]),
    });
    expect(theWorld()).not.toBeNull();
    const s = quest();
    for (const name of ['Ana', 'Ben', 'Cy', 'Dee']) s.addMember(name);
    const { state } = s;
    const room = theWorld()!.rooms.find((r) => r.id === 'den')!;
    for (const foe of [...state.enemies, ...state.shooters]) if (foe.x >= room.x && foe.x <= room.x + room.w) foe.awake = true;
    state.coins = Array.from({ length: 100 }, (_, i) => ({ x: room.x + 5 + i * 19.1234, y: 1275.4321, value: 20 }));
    const times: number[] = [];
    let size = 0;
    for (let t = 0; t < 900; t++) {
      state.bosses[0]!.hp = 9000;
      state.players.forEach((m, i) => {
        if (t % 5 === 0) Object.assign(m, { x: room.x + 960 + 600 * Math.sin(t / 60 + (i * Math.PI) / 2), y: 640 + 500 * Math.cos(t / 60 + (i * Math.PI) / 2), arrivedOn: null });
        m.invulnerableTicks = 100;
      });
      const before = performance.now();
      s.tick();
      times.push(performance.now() - before);
      size = Math.max(size, JSON.stringify(toSnapshot(state)).length);
    }
    const average = times.reduce((a, b) => a + b) / times.length;
    console.log(`[main boss] ${state.enemies.length + state.shooters.length + state.coming.length} enemies; update up to ${size} bytes; tick ${average.toFixed(2)} ms on average, worst ${Math.max(...times).toFixed(1)} ms`);
    expect(average).toBeLessThan(5);
    expect(size).toBeLessThan(32 * 1024);
  });
});

describe('Ground in groups', () => {
  const uneven = (t: number, i: number) => 1 + Math.floor(noise(t * 7 + i) * 6);
  /** Two players in a large room full of ice, or of breaking ice with a border, who have heard of it. */
  const on = (kind: 'ice' | 'thin-ice', delay: (t: number, i: number) => number) => {
    useRooms({ lake: roomFile(4800, 3200, [startAt(100, 100), exit(4700, 100), kind === 'ice' ? ground('ice', 0, 200, 4800, 3000) : ground('thin-ice', 1200, 1000, 1600, 1280)]) });
    const n = new FakeNetwork(2, delay, 'divide', 7, 'adventure');
    n.run(30);
    n.session.state.players.forEach((m, i) => Object.assign(m, { x: 2000 + i * 300, y: 1640, glide: null }));
    n.run(30);
    for (const p of n.players) p.worst = 0;
    return n;
  };
  const wander = (i: number, t: number) => {
    const turn = Math.floor(noise(1000 * i + Math.floor(t / 25)) * 9);
    return { up: turn % 3 === 0, down: turn % 3 === 1, left: turn < 3, right: turn >= 6 };
  };

  it.each([['steady', () => 6], ['uneven', uneven]] as const)('10 seconds of gliding and turning, 200 ms from the server, are never corrected by more than 2 units (%s delays)', (_, delay) => {
    const n = on('ice', delay);
    let fastest = 0;
    for (let t = 0; t < 600; t++) {
      const was = { ...n.players[1]!.me() };
      n.tick((i) => wander(i, t));
      fastest = Math.max(fastest, Math.hypot(n.players[1]!.me().x - was.x, n.players[1]!.me().y - was.y));
    }
    expect(Math.max(...n.players.map((p) => p.worst))).toBeLessThan(2);
    expect(fastest).toBeGreaterThan(3);
    expect(fastest).toBeLessThan(6);
  });

  it('a teammate glides smoothly on your screen', () => {
    const n = on('ice', () => 6);
    let worst = 0;
    let last: Vec | null = null;
    for (let t = 0; t < 600; t++) {
      n.tick((i) => (i === 1 ? wander(1, t) : {}));
      const now = n.players[0]!.shown!.players[1]!;
      if (last && t > 60) worst = Math.max(worst, Math.hypot(now.x - last.x, now.y - last.y));
      last = { x: now.x, y: now.y };
    }
    expect(worst).toBeLessThan(6);
  });

  it.each([['steady', () => 6], ['uneven', uneven]] as const)('your own plates crack at once, and holes never throw you back by more than 2 units (%s delays)', (_, delay) => {
    const n = on('thin-ice', delay);
    n.tick((i) => ({ right: i === 0 }));
    // Under both from the start; the next one only once Ana gets there, and then on her screen in the same tick.
    let first = -1;
    const known = n.players[0]!.prediction.state!.cracks.map((c) => c.plate);
    for (let t = 0; t < 40 && first < 0; t++) {
      n.tick((i) => ({ right: i === 0 }));
      const fresh = n.players[0]!.prediction.state!.cracks.find((c) => !known.includes(c.plate));
      if (fresh) {
        first = t;
        expect(n.server.cracks.some((c) => c.plate === fresh.plate)).toBe(false);
      }
    }
    expect(first).toBeGreaterThanOrEqual(0);
    for (let t = 0; t < 1200; t++) n.tick(wander);
    expect(n.server.cracks.some(isHole)).toBe(true);
    expect(Math.max(...n.players.map((p) => p.worst))).toBeLessThan(2);
  });

  it('a plate that two step on together breaks once, at the same time for both', () => {
    const n = on('thin-ice', () => 6);
    // Side by side in the middle of a plate, then up to the next one.
    n.session.state.players.forEach((m, i) => Object.assign(m, { x: 2020 + i * 40, y: 1700 }));
    n.server.cracks = [];
    const seen: string[][] = [[], []];
    for (let t = 0; t < 200; t++) {
      n.tick(() => ({ up: t < 60 }));
      n.players.forEach((p, i) => seen[i]!.push(JSON.stringify(p.prediction.state!.cracks.filter(isHole).map((c) => c.plate).sort())));
    }
    expect(new Set(n.server.cracks.map((c) => c.plate)).size).toBe(n.server.cracks.length);
    expect(n.server.cracks.some(isHole)).toBe(true);
    expect(seen[0]!.filter((s, t) => s !== seen[1]![t]).length).toBeLessThanOrEqual(2);
  });

  it('an update of an older server that knows no ground is fine too', () => {
    const n = on('ice', () => 6);
    const { cracks: _c, ...old } = toSnapshot(n.server);
    for (const m of old.players as Partial<Member>[]) delete m.glide;
    const p = n.players[0]!;
    p.prediction.receive({ t: 'snap', you: 1, ack: 0, at: 1e6, state: old as ReturnType<typeof toSnapshot> });
    for (let t = 0; t < 30; t++) p.prediction.tick({ ...NO_INPUT, right: true });
    expect(p.prediction.state!.cracks).toEqual([]);
  });

  it('updates stay small and quick with four on breaking ice in a full arena', () => {
    useRooms({
      den: roomFile(1920, 1280, [
        teleport('T1', 60, 60, 'hall/T1'), enemy('main-boss', 960, 640), ...[[660, 360], [660, 760], [1240, 360], [1240, 760]].map(([x, y]) => wall(x!, y!, 20, 160)),
        ground('thin-ice', 0, 160, 1920, 1120), ...Array.from({ length: 140 }, (_, i) => appears(enemy(['shooter', 'bomber', 'runner', 'chaser'][i % 4]!, 400 + (i % 35) * 40, 40 + Math.floor(i / 35) * 30, 4), 'boss-half')),
      ]),
      hall: roomFile(960, 640, [startAt(150, 500), exit(800, 500), teleport('T1', 150, 150, 'den/T1')]),
    });
    expect(theWorld()).not.toBeNull();
    const s = quest();
    for (const name of ['Ana', 'Ben', 'Cy', 'Dee']) s.addMember(name);
    const { state } = s;
    const room = theWorld()!.rooms.find((r) => r.id === 'den')!;
    state.coins = Array.from({ length: 100 }, (_, i) => ({ x: room.x + 5 + i * 19.1234, y: 1275.4321, value: 20 }));
    callAll(state);
    state.players.forEach((m, i) => Object.assign(m, { x: room.x + 300 + i * 440, y: 1000, arrivedOn: null }));
    const times: number[] = [];
    let [size, cracks] = [0, 0];
    for (let t = 0; t < 900; t++) {
      for (const b of state.bosses) b.hp = 9000;
      for (const m of state.players) {
        Object.assign(m, { invulnerableTicks: 100 });
        s.setInput(m.slot, { ...NO_INPUT, ...wander(m.slot, t) });
      }
      const before = performance.now();
      s.tick();
      times.push(performance.now() - before);
      size = Math.max(size, JSON.stringify(toSnapshot(state)).length);
      cracks = Math.max(cracks, state.cracks.length);
    }
    const average = times.reduce((a, b) => a + b) / times.length;
    console.log(`[breaking ice] up to ${cracks} cracks and ${state.enemies.length + state.shooters.length} enemies; update up to ${size} bytes; tick ${average.toFixed(2)} ms on average`);
    expect(cracks).toBeGreaterThan(20);
    expect(average).toBeLessThan(5);
    expect(size).toBeLessThan(32 * 1024);
  });
});

describe('The frozen kingdom in groups, 200 ms from the server', () => {
  /** Ana and Ben in a large room with these things, where nobody can die. */
  const inRoom = (ana: Vec, ben: Vec, ...things: Parameters<typeof roomFile>[2]) => {
    useRooms({ keep: roomFile(2880, 1280, [startAt(100, 100), exit(2800, 100), ...things]) });
    const n = new FakeNetwork(2, () => 6, 'divide', 7, 'adventure');
    n.run(30);
    for (const [i, p] of [ana, ben].entries()) Object.assign(n.server.players[i]!, { ...p, lives: 50, fullLives: 50, invulnerableTicks: 0, glide: null });
    return n;
  };

  it.each([40, 41, 42])('a circle is on the screen for 0.8 seconds before it strikes, and someone who leaves it then is not hurt (marked after %i ticks)', (wait) => {
    const n = inRoom({ x: 1000, y: 600 }, { x: 200, y: 1200 }, enemy('mage', 1450, 600, 4));
    Object.assign(n.server.shooters[0]!, { awake: true, shotTicks: wait });
    const own = () => n.players[0]!.prediction.state!;
    let seen = -1;
    let struck = -1;
    for (let t = 0; t < 140 && struck < 0; t++) {
      n.tick((i) => ({ left: i === 0 && seen >= 0 && t > seen + 3 }));
      if (seen < 0 && own().frost.length > 0) seen = t;
      if (own().frost.some((c) => c.ticks >= 60)) struck = t;
    }
    expect(seen).toBeGreaterThan(0);
    expect(struck - seen).toBeGreaterThanOrEqual(48);
    n.run(20);
    expect(n.server.players[0]!.lives).toBe(50);
  });

  it('someone who stays is hurt once, and the small snowballs are the same on both screens', () => {
    const n = inRoom({ x: 1000, y: 600 }, { x: 700, y: 200 }, enemy('mage', 1450, 600, 4), enemy('snowball', 700, 560, 1));
    Object.assign(n.server.shooters[0]!, { awake: true, shotTicks: 20 });
    n.tick((i) => ({ fire: i === 1, aimDir: { x: 0, y: 1 } }));
    for (let t = 0; t < 110; t++) n.tick((i) => ({ fire: i === 1 && t < 5, aimDir: { x: 0, y: 1 } }));
    expect(n.server.players[0]!.lives).toBeLessThan(50);
    const small = n.players.map((p) => p.prediction.state!.enemies.map((e) => [e.id, e.kind]));
    expect(small[0]).toEqual(n.server.enemies.map((e) => [e.id, e.kind]));
    expect(small[1]).toEqual(small[0]);
  });

  it("a guard's shield stops your bullets on your screen at once", () => {
    const n = inRoom({ x: 1000, y: 600 }, { x: 200, y: 1200 }, enemy('guard', 1300, 600, 4));
    Object.assign(n.server.shooters[0]!, { awake: true, facing: Math.PI });
    n.run(20);
    let fired = 0;
    for (let t = 0; t < 120; t++) {
      n.tick((i) => ({ fire: i === 0, aimDir: { x: 1, y: 0 } }));
      const { bullets, shooters } = n.players[0]!.prediction.state!;
      fired = Math.max(fired, bullets.length);
      for (const b of bullets) expect(b.x).toBeLessThan(shooters[0]!.x);
      expect(shooters[0]!.hp).toBe(4);
    }
    expect(fired).toBeGreaterThan(1);
  });

  it('updates stay small and quick with four in the last wave of the Frost Keep', () => {
    useRooms(Object.fromEntries(readdirSync('world').filter((f) => f.endsWith('.tmj')).map((f) => [f.slice(0, -4), readFileSync(join('world', f), 'utf8')])));
    const s = quest();
    for (const name of ['Ana', 'Ben', 'Cy', 'Dee']) s.addMember(name);
    const { state } = s;
    const index = theWorld()!.rooms.findIndex((r) => r.id === 'ice-4');
    const room = theWorld()!.rooms[index]!;
    state.beaten = theWorld()!.rooms.flatMap((r, i) => (r.checkpoint || (r.waves > 0 && i !== index) ? [i] : []));
    state.fights = [{ room: index, wave: 2 }];
    state.progress.cannons = [90];
    const powers = (['laser-bot', 'blast-wave', 'ring-cannon', 'dash', 'ricochet', 'frost-rounds', 'heavy-rounds', 'shield'] as const).map(powerUpNumber);
    state.players.forEach((m, i) => Object.assign(m, { x: room.x + 400 + i * 300, y: 640, arrivedOn: null, items: [...powers] }));
    const times: number[] = [];
    let [size, most, circles] = [0, 0, 0];
    // Nobody is defeated, so that the wave stays.
    for (let t = 0; t < 900; t++) {
      for (const e of state.enemies) if (e.kind !== 'small-snowball') e.tier = 200 as never;
      for (const e of state.shooters) e.hp = 200;
      for (const m of state.players) {
        Object.assign(m, { invulnerableTicks: 100 });
        s.setInput(m.slot, { ...NO_INPUT, fire: true, laser: true, dash: true, aimDir: { x: Math.cos(t / 20 + m.slot), y: Math.sin(t / 20 + m.slot) }, right: (t >> 5) % 2 === 0, left: (t >> 5) % 2 === 1 });
      }
      const before = performance.now();
      s.tick();
      times.push(performance.now() - before);
      size = Math.max(size, JSON.stringify(toSnapshot(state)).length);
      most = Math.max(most, state.enemies.filter((e) => e.x > room.x && e.x < room.x + room.w).length + state.shooters.filter((e) => e.x > room.x && e.x < room.x + room.w).length);
      circles = Math.max(circles, state.frost.length);
    }
    const average = times.reduce((a, b) => a + b) / times.length;
    console.log(`[frost keep] up to ${most} enemies there, ${circles} circles, ${state.enemies.length + state.shooters.length} in the world; update up to ${size} bytes; tick ${average.toFixed(2)} ms on average`);
    expect(most).toBeGreaterThan(7);
    expect(circles).toBeGreaterThan(0);
    expect(average).toBeLessThan(5);
    expect(size).toBeLessThan(32 * 1024);
  });

  it('a dash begins on your screen in the same tick, no update moves it back, and teammates see it as a quick move', () => {
    const n = inRoom({ x: 600, y: 600 }, { x: 600, y: 900 }, wall(1400, 300, 20, 700), ground('ice', 1600, 200, 800, 900));
    for (const m of n.server.players) m.items = [powerUpNumber('dash')];
    n.run(30);
    for (const p of n.players) p.worst = 0;
    const x = n.players[0]!.me().x;
    n.tick((i) => ({ right: i === 0, dash: i === 0 }));
    expect(n.players[0]!.me().x - x).toBeCloseTo(1000 / 60);
    expect(n.server.players[0]!.dash).toBeNull();
    let last: Vec = { ...n.players[1]!.shown!.players[0]! };
    let step = 0;
    let way = 0;
    for (let t = 1; t < 1500; t++) {
      const turn = Math.floor(noise(Math.floor(t / 40)) * 8);
      n.tick((i) => (i === 0 ? { dash: t % 30 === 0, right: turn < 4, left: turn >= 5, up: turn % 2 === 0, down: turn % 4 === 1 } : {}));
      const now = n.players[1]!.shown!.players[0]!;
      step = Math.max(step, Math.hypot(now.x - last.x, now.y - last.y));
      way += Math.hypot(now.x - last.x, now.y - last.y);
      last = { x: now.x, y: now.y };
    }
    expect(Math.max(...n.players.map((p) => p.worst))).toBeLessThan(2);
    expect(step).toBeGreaterThan(8);
    expect(step).toBeLessThan(25);
    expect(way).toBeGreaterThan(2000);
  });
});

describe('The Frost King in groups, 200 ms from the server', () => {
  const inArena = (ana: Vec, ben: Vec) => {
    useRooms({
      arena: roomFile(1920, 1280, [teleport('T1', 150, 150, 'hall/T1'), enemy('frost-king', 960, 640)]),
      hall: roomFile(960, 640, [startAt(200, 500), exit(860, 500), teleport('T1', 150, 150, 'arena/T1')]),
    });
    const n = new FakeNetwork(2, () => 6, 'divide', 7, 'adventure');
    n.run(30);
    const { x } = theWorld()!.rooms.find((r) => r.id === 'arena')!;
    for (const [i, p] of [ana, ben].entries()) Object.assign(n.server.players[i]!, { x: x + p.x, y: p.y, arrivedOn: null, lives: 50, fullLives: 50, invulnerableTicks: 0, glide: null });
    // Everyone is there, and the king does nothing by himself.
    n.server.bosses[0]!.shotTicks = 1e6;
    n.run(30);
    for (const p of n.players) p.worst = 0;
    return { n, left: x };
  };

  it('an ice wall stops you and your bullets on your own screen at once, and you are not moved back', () => {
    const { n, left } = inArena({ x: 300, y: 1000 }, { x: 1700, y: 1100 });
    n.server.iceWalls = [{ x: left + 500, y: 940, w: 20, h: 120, ticks: 0 }];
    n.run(90);
    expect(n.players[0]!.prediction.state!.iceWalls).toHaveLength(1);
    let fired = 0;
    for (let t = 0; t < 120; t++) {
      n.tick((i) => ({ right: i === 0, fire: i === 0, aimDir: { x: 1, y: 0 } }));
      const own = n.players[0]!;
      expect(own.me().x).toBeLessThanOrEqual(left + 500 - PLAYER_RADIUS + 1e-6);
      const bullets = own.prediction.state!.bullets;
      fired = Math.max(fired, bullets.length);
      for (const b of bullets) expect(b.x).toBeLessThan(left + 520);
    }
    expect(n.players[0]!.me().x).toBeCloseTo(left + 500 - PLAYER_RADIUS, 1);
    expect(fired).toBeGreaterThan(0);
    expect(n.players[0]!.worst).toBeLessThan(0.1);
  });

  it.each([0, 1].flatMap((next) => [40, 41, 42].map((wait) => [next ? 'circle' : 'wall', next, wait] as const)))('a marked %s is on the screen for 0.8 seconds before it is there (%i, after %i ticks)', (_what, next, wait) => {
    const { n } = inArena({ x: 500, y: 1000 }, { x: 1500, y: 300 });
    Object.assign(n.server.bosses[0]!, { shotTicks: wait, next });
    const own = () => n.players[0]!.prediction.state!;
    let seen = -1;
    let there = -1;
    for (let t = 0; t < 200 && there < 0; t++) {
      n.tick();
      const marks = next ? own().frost : own().iceWalls;
      if (seen < 0 && marks.length > 0) seen = t;
      if (marks.some((c) => c.ticks >= 60)) there = t;
    }
    expect(seen).toBeGreaterThan(0);
    expect(there - seen).toBeGreaterThanOrEqual(48);
  });

  it('both see the same walls, shards and circles as the server, and the shield once he is at half his health', () => {
    const { n } = inArena({ x: 500, y: 1000 }, { x: 1500, y: 300 });
    Object.assign(n.server.bosses[0]!, { shotTicks: 10, next: 0, hp: n.server.bosses[0]!.maxHp / 2 });
    let [walls, shards, circles] = [0, 0, 0];
    for (let t = 0; t < 900; t++) {
      n.tick();
      for (const p of n.players) {
        const s = p.prediction.state!;
        walls = Math.max(walls, s.iceWalls.length);
        shards = Math.max(shards, s.shooterShots.filter((b) => b.shard).length);
        circles = Math.max(circles, s.frost.length);
      }
    }
    expect(walls).toBe(4);
    expect(shards).toBe(32);
    expect(circles).toBeGreaterThanOrEqual(8);
    for (const p of n.players) expect(p.prediction.state!.bosses[0]).toMatchObject({ weakened: true, facing: expect.any(Number) });
  });

  it('updates stay small and quick with four in the last wave of the Great Hall, with everything crafted', () => {
    useRooms(Object.fromEntries(readdirSync('world').filter((f) => f.endsWith('.tmj')).map((f) => [f.slice(0, -4), readFileSync(join('world', f), 'utf8')])));
    const s = new GroupSession('g', 'Net', { ...DEFAULT_PROGRESS, cannons: [90], lifeLevel: 3 }, 7, 'divide', false, 'adventure', 'hard');
    for (const name of ['Ana', 'Ben', 'Cy', 'Dee']) s.addMember(name);
    const { state } = s;
    const index = theWorld()!.rooms.findIndex((r) => r.id === 'fort-5');
    const room = theWorld()!.rooms[index]!;
    const there = (p: Vec) => p.x > room.x && p.x < room.x + room.w;
    const powers = (['laser-bot', 'blast-wave', 'ring-cannon', 'dash', 'ricochet', 'frost-rounds', 'heavy-rounds', 'shield', 'master-rounds', 'power-core', 'winged-boots', 'snowshoes', 'plate-armour', 'guardian-helmet'] as const).map(powerUpNumber);
    state.players.forEach((m, i) => Object.assign(m, { x: room.x + 600 + i * 500, y: 300, arrivedOn: null, items: [...powers] }));
    knowEverything(state);
    state.fights = [{ room: index, wave: 3 }];
    const times: number[] = [];
    let [size, most, shots] = [0, 0, 0];
    // Nobody is defeated, so that the wave stays.
    for (let t = 0; t < 1800; t++) {
      for (const e of state.enemies) e.tier = 200 as never;
      for (const e of state.shooters) e.hp = 200;
      for (const m of state.players) {
        m.invulnerableTicks = 100;
        s.setInput(m.slot, { ...NO_INPUT, fire: true, laser: true, dash: true, aimDir: { x: Math.cos(t / 20 + m.slot), y: Math.sin(t / 20 + m.slot) }, right: (t >> 6) % 4 === 0, down: (t >> 6) % 4 === 1, left: (t >> 6) % 4 === 2, up: (t >> 6) % 4 === 3 });
      }
      const before = performance.now();
      s.tick();
      times.push(performance.now() - before);
      size = Math.max(size, JSON.stringify(toSnapshot(state)).length);
      most = Math.max(most, state.enemies.filter(there).length + state.shooters.filter(there).length);
      shots = Math.max(shots, state.bullets.length);
    }
    const average = times.reduce((a, b) => a + b) / times.length;
    console.log(`[great hall] up to ${most} enemies there, ${shots} shots; update up to ${size} bytes; tick ${average.toFixed(2)} ms on average, worst ${Math.max(...times).toFixed(1)} ms`);
    expect(state.fights).toEqual([{ room: index, wave: 4 }]);
    // Twelve come; some are defeated in the tick in which they appear.
    expect(most).toBeGreaterThan(8);
    expect(average).toBeLessThan(5);
    expect(size).toBeLessThan(32 * 1024);
  });

  it("updates stay small and quick with four in the king's second half on Hard, with his crowd", () => {
    useRooms(Object.fromEntries(readdirSync('world').filter((f) => f.endsWith('.tmj')).map((f) => [f.slice(0, -4), readFileSync(join('world', f), 'utf8')])));
    const s = new GroupSession('g', 'Net', { ...DEFAULT_PROGRESS, cannons: [90], lifeLevel: 3 }, 7, 'divide', false, 'adventure', 'hard');
    for (const name of ['Ana', 'Ben', 'Cy', 'Dee']) s.addMember(name);
    const { state } = s;
    const index = theWorld()!.rooms.findIndex((r) => r.id === 'ice-arena');
    const room = theWorld()!.rooms[index]!;
    const there = (p: Vec) => p.x > room.x && p.x < room.x + room.w;
    const powers = (['laser-bot', 'blast-wave', 'ring-cannon', 'dash', 'ricochet', 'frost-rounds', 'heavy-rounds', 'shield'] as const).map(powerUpNumber);
    state.players.forEach((m, i) => Object.assign(m, { x: room.x + 300 + i * 400, y: 200, arrivedOn: null, items: [...powers] }));
    knowEverything(state);
    const king = state.bosses.find(there)!;
    const times: number[] = [];
    let [size, most, walls, circles, shards, cracks] = [0, 0, 0, 0, 0, 0];
    for (let t = 0; t < 1800; t++) {
      king.hp = king.maxHp * 0.4;
      for (const e of state.enemies) e.tier = 4;
      for (const e of state.shooters) e.hp = 4;
      for (const m of state.players) {
        m.invulnerableTicks = 100;
        s.setInput(m.slot, { ...NO_INPUT, fire: true, laser: true, dash: true, aimDir: { x: Math.cos(t / 20 + m.slot), y: Math.sin(t / 20 + m.slot) }, right: (t >> 6) % 4 === 0, down: (t >> 6) % 4 === 1, left: (t >> 6) % 4 === 2, up: (t >> 6) % 4 === 3 });
      }
      const before = performance.now();
      s.tick();
      times.push(performance.now() - before);
      size = Math.max(size, JSON.stringify(toSnapshot(state)).length);
      most = Math.max(most, state.enemies.filter(there).length + state.shooters.filter(there).length);
      [walls, circles, shards, cracks] = [Math.max(walls, state.iceWalls.length), Math.max(circles, state.frost.length), Math.max(shards, state.shooterShots.filter((b) => b.shard).length), Math.max(cracks, state.cracks.length)];
    }
    const average = times.reduce((a, b) => a + b) / times.length;
    console.log(`[frost king] up to ${most} enemies there, ${walls} walls, ${circles} circles, ${shards} shards, ${cracks} cracks; update up to ${size} bytes; tick ${average.toFixed(2)} ms on average, worst ${Math.max(...times).toFixed(1)} ms`);
    expect(walls).toBe(6);
    expect(circles).toBeGreaterThanOrEqual(12);
    expect(shards).toBeGreaterThan(30);
    expect(most).toBeGreaterThan(10);
    expect(average).toBeLessThan(5);
    expect(size).toBeLessThan(32 * 1024);
  });
});

describe('The volcano kingdom in groups, 200 ms from the server', () => {
  /** Ana and Ben in a large hot room with these things, where nobody can die. */
  const inRoom = (ana: Vec, ben: Vec, ...things: Parameters<typeof roomFile>[2]) => {
    useRooms({ keep: roomFile(2880, 1280, [startAt(100, 100), exit(2800, 100), ground('water', 600, 400, 300, 300), ...things], mapProps({ hot: true })) });
    const n = new FakeNetwork(2, () => 6, 'divide', 7, 'adventure');
    n.run(30);
    for (const [i, p] of [ana, ben].entries()) Object.assign(n.server.players[i]!, { ...p, lives: 50, fullLives: 50, invulnerableTicks: 0, heat: 80 });
    return n;
  };

  it('the bar sinks in the tick in which someone walks into water, and never jumps back', () => {
    const n = inRoom({ x: 560, y: 500 }, { x: 560, y: 900 });
    n.run(30);
    let last = n.players[0]!.me() as Member;
    let was = last.heat;
    let sinking = 0;
    for (let t = 0; t < 90; t++) {
      n.tick((i) => ({ right: i === 0 }));
      last = n.players[0]!.me() as Member;
      if (last.x > 601 && last.x < 899) {
        expect(last.heat).toBeLessThan(was);
        sinking++;
      }
      was = last.heat;
    }
    expect(sinking).toBeGreaterThan(60);
    expect((n.players[1]!.me() as Member).heat).toBeGreaterThan(80);
  });

  it('circles and fireballs are the same for both, and overheating costs one life', () => {
    const n = inRoom({ x: 1500, y: 600 }, { x: 1500, y: 700 }, { cls: 'volcano', x: 1900, y: 640 }, enemy('spitter', 1750, 450), teleport('T1', 100, 1200, 'keep/T2'), teleport('T2', 400, 1200, 'keep/T1'));
    let [circles, fireballs] = [0, 0];
    for (let t = 0; t < 900; t++) {
      n.tick();
      const [a, b] = n.players.map((p) => p.prediction.state!);
      circles = Math.max(circles, a!.frost.length);
      fireballs = Math.max(fireballs, a!.shooterShots.filter((s) => s.fire).length);
      expect(a!.frost).toEqual(b!.frost);
      expect(a!.shooterShots.map((s) => Math.round(s.x))).toEqual(b!.shooterShots.map((s) => Math.round(s.x)));
    }
    expect([circles, fireballs >= 5]).toEqual([3, true]);
    const ana = n.server.players[0]!;
    Object.assign(ana, { x: 300, y: 1200, lives: 20, heat: 99.9, invulnerableTicks: 0 });
    n.run(60);
    expect([ana.lives, n.players[0]!.prediction.state!.players[0]!.lives]).toEqual([19, 19]);
  });

  it.each(['pistol', 'shotgun', 'storm-staff', 'fire-staff', 'spear', 'google-blaster'] as const)("updates stay small and quick with four in the Volcano King's second half on Hard, with his crowd and the %s", (weapon) => {
    useRooms(Object.fromEntries(readdirSync('world').filter((f) => f.endsWith('.tmj')).map((f) => [f.slice(0, -4), readFileSync(join('world', f), 'utf8')])));
    const s = new GroupSession('g', 'Net', { ...DEFAULT_PROGRESS, cannons: [90], lifeLevel: 3 }, 7, 'divide', false, 'adventure', 'hard');
    for (const name of ['Ana', 'Ben', 'Cy', 'Dee']) s.addMember(name);
    const { state } = s;
    const index = theWorld()!.rooms.findIndex((r) => r.id === 'lava-arena');
    const room = theWorld()!.rooms[index]!;
    const there = (p: Vec) => p.x > room.x && p.x < room.x + room.w;
    const powers = (['laser-bot', 'blast-wave', 'ring-cannon', 'dash', 'ricochet', 'frost-rounds', 'heavy-rounds', 'shield', 'master-rounds', 'power-core', 'winged-boots', 'snowshoes', 'plate-armour', 'guardian-helmet', 'heat-cloak', 'obsidian-boots', ...WEAPON_KINDS.filter((k) => k !== 'pistol' && k !== 'wand' && k !== 'knife'), 'leather-cap', 'shoulder-pads', 'leather-vest', 'leather-boots'] as const).map((k) => powerUpNumber(k as NumberedKind));
    state.players.forEach((m, i) => {
      Object.assign(m, { x: room.x + 300 + i * 400, y: 200, arrivedOn: null, role: ARMS[weapon].role ?? 'mage', items: [...powers] });
      useGear(m, [`hold:${weapon}`, 'fit', 'wear:guardian-helmet', 'wear:shoulder-pads', 'wear:plate-armour', 'wear:obsidian-boots']);
      expect([m.weapon, Object.keys(m.worn).length]).toEqual([weapon, 4]);
    });
    knowEverything(state);
    const king = state.bosses.find(there)!;
    const times: number[] = [];
    let [size, most, circles, fireballs] = [0, 0, 0, 0];
    for (let t = 0; t < 1800; t++) {
      king.hp = king.maxHp * 0.4;
      for (const e of state.enemies) e.tier = 4;
      for (const e of state.shooters) e.hp = 400;
      for (const m of state.players) {
        m.invulnerableTicks = 100;
        s.setInput(m.slot, { ...NO_INPUT, fire: true, laser: true, dash: true, aimDir: { x: Math.cos(t / 20 + m.slot), y: Math.sin(t / 20 + m.slot) }, right: (t >> 6) % 4 === 0, down: (t >> 6) % 4 === 1, left: (t >> 6) % 4 === 2, up: (t >> 6) % 4 === 3 });
      }
      const before = performance.now();
      s.tick();
      times.push(performance.now() - before);
      size = Math.max(size, JSON.stringify(toSnapshot(state)).length);
      most = Math.max(most, state.enemies.filter(there).length + state.shooters.filter(there).length);
      [circles, fireballs] = [Math.max(circles, state.frost.length), Math.max(fireballs, state.shooterShots.filter((b) => b.fire).length)];
    }
    const average = times.reduce((a, b) => a + b) / times.length;
    console.log(`[volcano king, ${weapon}] up to ${most} enemies there, ${circles} circles, ${fireballs} fireballs; update up to ${size} bytes; tick ${average.toFixed(2)} ms on average, worst ${Math.max(...times).toFixed(1)} ms`);
    expect(circles).toBeGreaterThanOrEqual(12);
    expect(fireballs).toBeGreaterThan(30);
    expect(most).toBeGreaterThan(10);
    expect(average).toBeLessThan(5);
    expect(size).toBeLessThan(32 * 1024);
  });
});

import { describe, expect, it } from 'vitest';
import { damageBoss } from '../src/game/boss';
import { LIFE_INVULNERABLE_TICKS, WAVE_DURATION_TICKS } from '../src/game/constants';
import { noise, scriptedInput } from '../src/game/recordedRun';
import { clearPathFieldCache, pathFieldStats } from '../src/game/walls';
import { MAX_TICKS_WITHOUT_UPDATE } from '../src/net/prediction';
import { FakeNetwork } from './fakeNetwork';

const steady = (ticks: number) => () => ticks;
/** 1 to 6 ticks each way, changing all the time. */
const uneven = (t: number, i: number) => 1 + Math.floor(noise(t * 7 + i) * 6);

/** Moving, aiming and shooting only. */
const play = (p: number, t: number) => ({ ...scriptedInput(p, t), pause: false, action: false, laser: false, grenade: false, turret: false, turretTap: false, place: false });

/** Nobody can be hit, and the current wave goes on for the whole test. */
function safe(net: FakeNetwork): void {
  for (const m of net.server.players) m.invulnerableTicks = 1e9;
  net.server.waveTicks = 0;
}

describe('Your own character reacts at once', () => {
  it('moves, stops at walls and shoots on the tick of the key press, 200 ms from the server', () => {
    const net = new FakeNetwork(1, steady(6));
    net.start();
    safe(net);
    const p = net.players[0]!;
    const x = p.me().x;
    const serverX = net.server.players[0]!.x;
    net.tick(() => ({ right: true, fire: true, aim: { x: x + 300, y: p.me().y } }));
    expect(p.me().x).toBeGreaterThan(x);
    expect(p.shown!.players[0]!.x).toBeGreaterThan(x);
    expect(p.shown!.bullets.some((b) => b.owner === p.slot)).toBe(true);
    expect(net.server.players[0]!.x).toBe(serverX);
  });

  it('a lone player on a steady connection is never corrected, walls, shots and all', () => {
    for (const delay of [0, 3, 6]) {
      const net = new FakeNetwork(1, steady(delay));
      net.start();
      let updates = 0;
      for (let t = 0; t < 900; t++) {
        safe(net);
        net.tick(play);
        const { last, prediction } = net.players[0]!;
        if (!last!.corrected) continue;
        updates++;
        // The enemies and shots around them were right as well.
        for (const key of ['enemies', 'bullets'] as const) expect(last!.corrected[key], `${key} at ${t}, delay ${delay}`).toEqual(prediction.state![key]);
      }
      expect(updates, `delay ${delay}`).toBeGreaterThan(250);
      expect(net.players[0]!.worst, `delay ${delay}`).toBe(0);
    }
  }, 20_000);

  it('settles exactly where the server has it on an uneven connection', () => {
    const net = new FakeNetwork(1, uneven);
    net.start();
    for (let t = 0; t < 600; t++) {
      safe(net);
      net.tick(play);
    }
    expect(net.players[0]!.worst).toBeLessThan(30);
    for (let t = 0; t < 60; t++) {
      safe(net);
      net.tick();
    }
    const m = net.server.players[0]!;
    expect([net.players[0]!.me().x, net.players[0]!.me().y]).toEqual([m.x, m.y]);
  });

  it("a teammate's shots and moves never move your own character", () => {
    const net = new FakeNetwork(2, steady(4));
    net.start();
    for (let t = 0; t < 300; t++) {
      safe(net);
      net.tick(play);
    }
    expect(net.players.map((p) => p.worst)).toEqual([0, 0]);
  });
});

describe('The server decides what counts', () => {
  it('a touch on your screen alone costs nothing; a hit on the server counts for everyone', () => {
    const net = new FakeNetwork(2, steady(4));
    net.start();
    for (const m of net.server.players) m.invulnerableTicks = 0;
    net.server.enemies = [];
    net.run(12);
    const [ana, ben] = net.players;
    const lives = net.server.players[0]!.lives;
    // Only in Ana's own copy.
    ana!.prediction.state!.enemies = [{ ...ana!.me(), tier: 1 }];
    net.tick();
    expect(ana!.shown!.players[0]).toMatchObject({ lives, out: false });
    // On the server: seen by both, once the update is there.
    const at = net.server.players[0]!;
    net.server.enemies = [{ x: at.x, y: at.y, tier: 1 }];
    net.tick();
    expect(net.server.players[0]!.lives).toBe(lives - 1);
    expect(ana!.shown!.players[0]!.lives).toBe(lives);
    net.run(8);
    for (const p of [ana!, ben!]) expect(p.shown!.players[0]!.lives).toBe(lives - 1);
  });

  it('score, lives, pickups, waves and the next map are never shown and then taken back', () => {
    const net = new FakeNetwork(2, uneven);
    net.start();
    const seen = net.players.map(() => ({ score: 0, wave: 0, map: '' }));
    const history = new Set<string>();
    const wrong: string[] = [];
    net.server.teleportMode = true;
    for (let t = 0; t < 560; t++) {
      for (const m of net.server.players) m.invulnerableTicks = Math.max(m.invulnerableTicks, LIFE_INVULNERABLE_TICKS);
      if (t === 200) Object.assign(net.server, { wave: 4, waveTicks: WAVE_DURATION_TICKS - 1 });
      if (t === 300) damageBoss(net.server, 1e9, 1);
      net.tick(play);
      const real = net.server;
      history.add(JSON.stringify([real.score, real.wave, real.mapId, real.teleportTo, real.pickup?.kind ?? null, real.players.map((m) => [m.lives, m.shielded, m.out])]));
      net.players.forEach((p, i) => {
        const s = p.shown!;
        if (s.score < seen[i]!.score || s.wave < seen[i]!.wave) wrong.push(`tick ${t}: score or wave fell`);
        seen[i] = { score: s.score, wave: s.wave, map: s.mapId };
        // Whatever the screen says was true on the server at some moment.
        const says = JSON.stringify([s.score, s.wave, s.mapId, s.teleportTo, s.pickup?.kind ?? null, s.players.map((m) => [m.lives, m.shielded, m.out])]);
        if (t > 30 && !history.has(says)) wrong.push(`tick ${t}: ${says}`);
      });
    }
    expect(wrong).toEqual([]);
    expect(net.server.wave).toBeGreaterThan(5);
    expect(net.server.mapId).not.toBe('divide');
    expect(seen.map((s) => s.map)).toEqual([net.server.mapId, net.server.mapId]);
  }, 20_000);

  it('an enemy the server still has comes back', () => {
    const net = new FakeNetwork(1, steady(3));
    net.start();
    safe(net);
    expect(net.server.enemies.length).toBeGreaterThan(0);
    net.run(9);
    net.players[0]!.prediction.state!.enemies = [];
    net.run(9);
    expect(net.players[0]!.shown!.enemies).toHaveLength(net.server.enemies.length);
  });
});

describe('Lost contact stops the guessing', () => {
  it('stands still after half a second without an update, and goes on from the server afterwards', () => {
    let down = false;
    const net = new FakeNetwork(1, (t) => (down ? Math.max(3, 1000 - t) : 3));
    net.start();
    const p = net.players[0]!;
    net.run(1000 - 120 - net.now);
    down = true;
    safe(net);
    net.run(MAX_TICKS_WITHOUT_UPDATE + 10, () => ({ down: true }));
    const at = { ...p.me() };
    net.run(20, () => ({ down: true }));
    expect([p.me().x, p.me().y]).toEqual([at.x, at.y]);
    down = false;
    for (let t = 0; t < 240; t++) {
      safe(net);
      net.tick();
    }
    expect([p.me().x, p.me().y]).toEqual([net.server.players[0]!.x, net.server.players[0]!.y]);
  });
});

describe('Path caches', () => {
  it('stay warm across updates with the same walls, map and built ones', () => {
    const net = new FakeNetwork(1, steady(3), 'fortress');
    net.start();
    net.server.builtWalls = [{ x: net.server.players[0]!.x + 200, y: net.server.players[0]!.y, w: 160, h: 20, hp: 10, owner: 1 }];
    safe(net);
    net.run(20);
    const { walls, builtWalls } = net.players[0]!.prediction.state!;
    net.server.builtWalls[0]!.hp = 6;
    clearPathFieldCache();
    const before = pathFieldStats.computed;
    net.run(30);
    const after = net.players[0]!.prediction.state!;
    expect(after.walls).toBe(walls);
    expect(after.builtWalls).toBe(builtWalls);
    expect(after.builtWalls[0]!.hp).toBeLessThanOrEqual(6);
    // One field on the server and one in the browser: nobody moved.
    expect(pathFieldStats.computed - before).toBeLessThanOrEqual(2);
  });
});

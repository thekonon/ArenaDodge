import { describe, expect, it } from 'vitest';
import { createImpact, EDGE_TICKS, type Impact, MOST_SPARKS, SHAKE_TICKS } from './impact';
import type { Effect, EffectKind, Foe } from './watch';

const camera = { x: 0, y: 0 };
const foe = (look = '3', boss = false): Foe => ({ x: 400, y: 300, radius: boss ? 40 : 16, boss, look, hp: 3 });
const e = (kind: EffectKind, of?: Foe, x = 400): Effect => ({ kind, x, y: 300, ...(of ? { foe: of } : {}) });
const run = (i: Impact, ticks: number, calm = false) => {
  for (let t = 0; t < ticks; t++) i.tick([], calm, camera);
};

describe('sparks', () => {
  it('a green enemy bursts into 6 green ones, which are gone after 0.4 seconds', () => {
    const i = createImpact();
    i.tick([e('defeat', foe())], false, camera);
    expect(i.view().sparks).toHaveLength(6);
    expect(new Set(i.view().sparks.map((s) => s.color))).toEqual(new Set([0x35c94a]));
    run(i, 23);
    expect(i.view().sparks).toHaveLength(6);
    run(i, 1);
    expect(i.view().sparks).toHaveLength(0);
  });

  it('a boss into 24, for 0.8 seconds', () => {
    const i = createImpact();
    i.tick([e('boss-defeat', foe('boss', true))], false, camera);
    run(i, 47);
    expect(i.view().sparks).toHaveLength(24);
    run(i, 1);
    expect(i.view().sparks).toHaveLength(0);
  });

  it('are never more than 120', () => {
    const i = createImpact();
    i.tick(Array.from({ length: 30 }, () => e('defeat', foe())), false, camera);
    expect(i.view().sparks).toHaveLength(MOST_SPARKS);
  });
});

describe('lights', () => {
  it('last 0.1 seconds and move with the enemy', () => {
    const i = createImpact();
    const f = foe();
    i.tick([e('hit', f)], false, camera);
    f.x = 420;
    expect(i.view().lights).toMatchObject([{ x: 420, y: 300, radius: 16 }]);
    run(i, 6);
    expect(i.view().lights).toEqual([]);
  });

  it('a boss hit 12 times in a second lights up 3 times, less brightly', () => {
    const i = createImpact();
    const f = foe('boss', true);
    let times = 0;
    for (let t = 0; t < 60; t++) {
      const before = i.view().lights[0]?.alpha ?? 0;
      i.tick(t % 5 === 0 ? [e('boss-hit', f)] : [], false, camera);
      if ((i.view().lights[0]?.alpha ?? 0) > before) times++;
    }
    expect(times).toBe(3);
    i.clear();
    i.tick([e('boss-hit', f), e('hit', foe())], false, camera);
    expect(i.view().lights[0]!.alpha).toBeLessThan(i.view().lights[1]!.alpha);
  });
});

describe('shaking', () => {
  it.each(['hurt', 'died', 'explosion', 'boss-defeat'] as const)('%s: at most 6 units, whole pixels, and exactly still after 0.4 seconds', (kind) => {
    const i = createImpact();
    i.tick([e(kind, kind === 'boss-defeat' ? foe('boss', true) : undefined), e('explosion'), e('hurt')], false, camera);
    let most = 0;
    for (let t = 0; t < SHAKE_TICKS; t++) {
      const { x, y } = i.view().shake;
      most = Math.max(most, Math.hypot(x, y));
      expect([Math.abs(x % 2), Math.abs(y % 2)]).toEqual([0, 0]);
      run(i, 1);
    }
    expect(most).toBeGreaterThan(0);
    expect(most).toBeLessThanOrEqual(6);
    expect(i.view().shake).toEqual({ x: 0, y: 0 });
    expect(SHAKE_TICKS).toBe(24);
  });

  it('not for shots, hits, teammates, or explosions beside the screen', () => {
    const i = createImpact();
    i.tick([e('shot-gun'), e('hit', foe()), e('defeat', foe()), e('burst'), e('mate-died'), e('explosion', undefined, 961)], false, camera);
    for (let t = 0; t < 10; t++) {
      expect(i.view().shake).toEqual({ x: 0, y: 0 });
      run(i, 1);
    }
  });
});

describe('the edge', () => {
  it('is red for a life, weaker and blue for a shield, and gone after half a second', () => {
    const i = createImpact();
    i.tick([e('shield')], false, camera);
    const shield = i.view().edge!;
    expect(shield.of).toBe('shield');
    i.tick([e('hurt')], false, camera);
    expect(i.view().edge!.of).toBe('life');
    expect(i.view().edge!.alpha).toBeGreaterThan(shield.alpha);
    run(i, EDGE_TICKS);
    expect(i.view().edge).toBeNull();
    expect(EDGE_TICKS).toBe(30);
  });
});

describe('calm and cleared', () => {
  it('with reduced motion nothing shakes or flies, but hits light up and the edge turns red', () => {
    const i = createImpact();
    i.tick([e('boss-defeat', foe('boss', true)), e('hurt'), e('hit', foe())], true, camera);
    const v = i.view();
    expect(v.sparks).toEqual([]);
    expect(v.shake).toEqual({ x: 0, y: 0 });
    expect(v.lights).toHaveLength(1);
    expect(v.edge?.of).toBe('life');
  });

  it('turning it on ends what is under way', () => {
    const i = createImpact();
    i.tick([e('boss-defeat', foe('boss', true))], false, camera);
    run(i, 1, true);
    expect(i.view()).toMatchObject({ sparks: [], shake: { x: 0, y: 0 } });
  });

  it('clearing leaves nothing', () => {
    const i = createImpact();
    i.tick([e('boss-defeat', foe('boss', true)), e('hurt'), e('hit', foe())], false, camera);
    i.clear();
    expect(i.view()).toEqual({ sparks: [], lights: [], shake: { x: 0, y: 0 }, edge: null });
  });
});

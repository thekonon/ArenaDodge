import { describe, expect, it } from 'vitest';
import { createMixer, HEARD_BESIDE, MOST_SOUNDS } from './mix';
import { IMPORTANCE, lengthOf, SOUNDS } from './sounds';
import type { Effect, EffectKind } from './watch';

const camera = { x: 1000, y: 500 };
/** On the screen, `x` and `y` from its top-left corner. */
const e = (kind: EffectKind, x = 480, y = 320, more: Partial<Effect> = {}): Effect => ({ kind, x: camera.x + x, y: camera.y + y, ...more });
const kindsOf = Object.keys(SOUNDS) as EffectKind[];

describe('mixing', () => {
  it('30 enemies defeated at once sound like one, at a normal loudness', () => {
    const { begin } = createMixer().mix(Array.from({ length: 30 }, () => e('defeat')), 0, camera);
    expect(begin).toEqual([{ id: 1, kind: 'defeat', loudness: 1, side: 0 }]);
  });

  it('begins the same sound again only after 50 ms', () => {
    const mixer = createMixer();
    const heard = Array.from({ length: 13 }, (_, i) => i * 10).filter((ms) => mixer.mix([e('hit')], ms, camera).begin.length > 0);
    expect(heard).toEqual([0, 50, 100]);
  });

  it('six piles of coins within 0.1 seconds are at most two sounds', () => {
    const mixer = createMixer();
    expect([0, 17, 33, 50, 67, 83, 100].flatMap((ms) => mixer.mix([e('coin')], ms, camera).begin)).toHaveLength(2);
  });

  it("plays a teammate's at half the loudness, and never instead of your own", () => {
    const mixer = createMixer();
    expect(mixer.mix([e('shot-gun', 480, 320, { mate: true })], 0, camera).begin[0]!.loudness).toBe(0.5);
    expect(mixer.mix([e('shot-gun')], 10, camera).begin[0]!.loudness).toBe(1);
  });

  it('comes from the side where it is', () => {
    const side = (x: number) => createMixer().mix([e('defeat', x)], 0, camera).begin[0]!.side;
    expect(side(0)).toBeCloseTo(-0.8);
    expect(side(480)).toBeCloseTo(0);
    expect(side(960)).toBeCloseTo(0.8);
  });

  it('leaves out what is more than 200 units beside the screen, but not warnings and deaths of teammates', () => {
    const heard = (kind: EffectKind, x: number) => createMixer().mix([e(kind, x)], 0, camera).begin;
    expect(heard('defeat', 960 + HEARD_BESIDE)).toHaveLength(1);
    expect(heard('defeat', 960 + HEARD_BESIDE)[0]!.loudness).toBeLessThan(0.5);
    expect(heard('defeat', 961 + HEARD_BESIDE)).toHaveLength(0);
    expect(heard('explosion', -201)).toHaveLength(0);
    for (const kind of ['warning', 'boss-warning'] as const) expect(heard(kind, -900)[0]).toMatchObject({ loudness: 1, side: -0.8 });
    expect(heard('mate-died', 5000)[0]).toMatchObject({ loudness: 1, side: 0 });
  });

  it('plays 16 at once, and shots and hits give way to what matters', () => {
    // Every kind in the same moment: the 16 most important ones are heard.
    const { begin } = createMixer().mix(kindsOf.map((k) => e(k)), 0, camera);
    expect(begin).toHaveLength(MOST_SOUNDS);
    const silent = kindsOf.filter((k) => !begin.some((v) => v.kind === k)).map((k) => SOUNDS[k].importance);
    expect(Math.max(...silent)).toBeLessThanOrEqual(Math.min(...begin.map((v) => SOUNDS[v.kind].importance)));
  });

  it('a lost life and warnings are heard whatever else plays, and end a shot for it', () => {
    const mixer = createMixer();
    const first = mixer.mix(kindsOf.filter((k) => SOUNDS[k].importance < IMPORTANCE.warning).map((k) => e(k)), 0, camera);
    expect(first.begin).toHaveLength(MOST_SOUNDS);
    const next = mixer.mix([e('hurt'), e('boss-warning'), e('warning')], 5, camera);
    expect(next.begin.map((v) => v.kind).sort()).toEqual(['boss-warning', 'hurt', 'warning']);
    expect(next.end).toHaveLength(3);
    for (const id of next.end) expect(first.begin.some((v) => v.id === id)).toBe(true);
  });
});

describe('the sounds', () => {
  it('are never longer than 1.5 seconds, and can all be made', () => {
    for (const k of kindsOf) {
      expect(lengthOf(SOUNDS[k]), k).toBeLessThanOrEqual(1.5);
      for (const l of SOUNDS[k].layers) {
        // A pitch of 0 would be an error in the browser.
        expect(Math.min(l.from, l.to, l.time, l.loud), k).toBeGreaterThan(0);
        expect(l.loud, k).toBeLessThanOrEqual(1);
      }
    }
  });

  it('a lost life is louder than every shot, hit and defeat', () => {
    const loud = (k: EffectKind) => SOUNDS[k].layers.reduce((sum, l) => sum + l.loud, 0);
    for (const k of kindsOf) if (SOUNDS[k].importance <= IMPORTANCE.defeat) expect(loud(k), k).toBeLessThan(loud('hurt'));
  });
});

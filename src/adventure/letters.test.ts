import { afterEach, describe, expect, it } from 'vitest';
import { addMember, removeMember } from '../game/group';
import { step } from '../game/step';
import { input, member } from '../game/testUtils';
import type { GameState, InputState, Vec } from '../game/types';
import { mapView } from '../render/mapView';
import { createPickupNotices } from '../render/pickupNotices';
import { prompts, signText } from '../render/prompts';
import { adventureButtons } from '../ui/adventureButtons';
import { inventoryLines } from '../ui/inventory';
import { createAdventure } from './adventure';
import { hasTaken, newestLetter } from './carried';
import { itemsOnGround } from './items';
import { exit, item, roomFile, start } from './testRooms';
import { theWorld, useRooms } from './theWorld';
import { roomAt } from './world';

afterEach(() => useRooms(null));
const two = () => {
  useRooms({ a: roomFile(1920, 640, [start(200, 320), exit(1800, 500), item('letter', 400, 100, 'First', 'one'), item('letter', 600, 100, 'Second', 'two'), item('key', 800, 100, 'Key')]) });
  const s = createAdventure(1, undefined, 'group');
  for (const name of ['Ana', 'Ben']) addMember(s, name);
  return s;
};
const go = (s: GameState, i: number, x: number, keys: Partial<InputState> = {}) => {
  Object.assign(member(s, i), { x, y: 100 });
  step(s, s.players.map((_, n) => input(n === i ? keys : {})));
};

describe('Letters', () => {
  it('stay there for everyone, and each player takes each one once', () => {
    const s = two();
    for (const i of [0, 1]) for (const x of [400, 600, 400]) go(s, i, x);
    expect(s.players.map((m) => m.items)).toEqual([[0, 1], [0, 1]]);
    expect([itemsOnGround(s).length, s.taken, s.dropped]).toEqual([3, [], []]);
  });

  it('know who has them: each by itself, as on the map', () => {
    const s = two();
    go(s, 0, 600);
    const [ana, ben] = [member(s, 0), member(s, 1)];
    expect([hasTaken(ana, 0), hasTaken(ana, 1), hasTaken(ben, 1)]).toEqual([false, true, false]);
    s.explored = theWorld()!.rooms.map(() => 'f'.repeat(200));
    const shown = (m: typeof ana) => mapView(s, m).items.flatMap((i) => i.names);
    expect([shown(ana), shown(ben)]).toEqual([['First', 'Key'], ['First', 'Second', 'Key']]);
  });

  it('can be dropped, and otherwise stay with their owner who dies, leaves and comes back', () => {
    const s = two();
    const ana = member(s, 0);
    for (const x of [400, 600, 800]) go(s, 0, x);
    go(s, 0, 1000, { drop: [0, 1] });
    expect([ana.items, s.dropped.map((d) => d.item)]).toEqual([[2], [0, 1]]);
    go(s, 0, 1200);
    go(s, 0, 1000);
    expect([[...ana.items].sort(), s.dropped]).toEqual([[0, 1, 2], []]);
    Object.assign(ana, { lives: 1, invulnerableTicks: 0 });
    s.shooterShots = [{ x: ana.x, y: ana.y, vx: 1, vy: 0 }];
    step(s, s.players.map(() => input()));
    expect([ana.out, ana.items, s.dropped]).toEqual([true, [2, 0, 1], []]);
    removeMember(s, ana.slot);
    expect([s.away[0]!.member.items, s.dropped.length]).toEqual([[0, 1], 1]);
  });

  it('only their new owner is told, and how to read them', () => {
    const s = two();
    const notices = [0, 1].map(() => createPickupNotices());
    const texts = () => notices.map((n, i) => n.update(s, member(s, i)).map((l) => [l.text, l.letter ?? false]));
    texts();
    go(s, 0, 400);
    expect(texts()).toEqual([[['You have the letter "First"', true]], []]);
    expect([prompts(false).readLetter, prompts(true).readLetter]).toEqual(['R: read it', 'Read: read it']);
    expect([false, true].map((touch) => signText('Read letter: {read}', touch))).toEqual(['Read letter: R', 'Read letter: Read button']);
  });

  it('the newest is the one that R opens, and the Read button is there until it was opened', () => {
    const s = two();
    const ana = member(s, 0);
    expect(newestLetter(ana)).toBeUndefined();
    for (const x of [600, 400, 800]) go(s, 0, x);
    expect(newestLetter(ana)).toBe(0);
    expect(inventoryLines(s, ana).filter((l) => l.kind === 'letter').map((l) => [l.id, l.text])).toEqual([['letter 0', 'one'], ['letter 1', 'two']]);
    expect([adventureButtons(true, s, ana, true).read, adventureButtons(true, s, ana).read, adventureButtons(false, s, ana, true).read]).toEqual(['Read', null, null]);
  });
});

describe('The letters of the sample world', () => {
  const world = theWorld()!;
  const idAt = (p: Vec) => roomAt(world, p)!.id;
  const letters = world.items.filter((i) => i.kind === 'letter');
  const text = (id: string) => letters.find((l) => idAt(l) === id)!.text;
  const TUTORIAL = ['ice-trial', 'training'];

  it('only the tutorial has signs: the left half of the start, the combat guide and the Ice Trial', () => {
    expect([...new Set(world.signs.map(idAt))].sort()).toEqual(['ice-trial', 'start', 'training']);
    const middle = world.rooms.find((r) => r.id === 'start')!.x + 960;
    expect(world.signs.filter((p) => idAt(p) === 'start').every((p) => p.x + p.w / 2 <= middle)).toBe(true);
    expect(world.signs.some((p) => p.text.includes('{read}'))).toBe(true);
  });

  it('every other room has one, named like the room and near where players arrive', () => {
    expect(letters.map(idAt).sort()).toEqual(world.rooms.map((r) => r.id).filter((id) => !TUTORIAL.includes(id)).sort());
    for (const l of letters) {
      const id = idAt(l);
      if (id === 'start') continue;
      expect(l.name).toBe(world.rooms.find((r) => r.id === id)!.title);
      const from = world.teleports.find((t) => t.key === `${id}/T1`)!;
      expect([id, Math.hypot(l.x - from.x, l.y - from.y) < 220]).toEqual([id, true]);
      expect(l.text).not.toMatch(/[{}]/);
    }
  });

  it('say the order of plates in every room that has some', () => {
    // Where there are three plates, they lie side by side or one above the other.
    for (const puzzle of world.puzzles.filter((p) => p.plates.length === 3)) {
      const across = Math.abs(puzzle.plates[0]!.x - puzzle.plates[1]!.x) > Math.abs(puzzle.plates[0]!.y - puzzle.plates[1]!.y);
      const names = across ? ['left', 'middle', 'right'] : ['top', 'middle', 'bottom'];
      const along = (p: Vec) => (across ? p.x : p.y);
      const sorted = [...puzzle.plates].sort((a, b) => along(a) - along(b));
      expect(text(world.rooms[puzzle.room]!.id)).toContain(puzzle.plates.map((p) => names[sorted.indexOf(p)]).join(', '));
    }
    expect(world.puzzles.filter((p) => p.plates.length > 0).map((p) => p.plates.length).sort()).toEqual([3, 3, 3, 3, 5]);
  });

  it('are safe to take where there is no fight on arriving: nobody is hit on the way', () => {
    for (const l of letters) {
      const r = roomAt(world, l)!;
      if (r.id === 'start' || r.waves > 0 || r.id.endsWith('arena') || r.id === 'throne') continue;
      const s = createAdventure(1, undefined, 'solo', 'hard');
      const m = member(s, 0);
      const from = world.teleports.find((t) => t.key === `${r.id}/T1`)!;
      Object.assign(m, { x: from.x, y: from.y, arrivedOn: from.key, sparedTick: null });
      let t = 0;
      for (; t < 180 && !m.items.includes(world.items.indexOf(l)); t++) {
        m.invulnerableTicks = 0;
        step(s, input({ right: l.x - m.x > 4, left: m.x - l.x > 4, down: l.y - m.y > 4, up: m.y - l.y > 4 }));
      }
      expect([r.id, t < 180, m.lives]).toEqual([r.id, true, 2]);
    }
  });
});

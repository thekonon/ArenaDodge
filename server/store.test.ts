/// <reference types="node" />
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_PROGRESS } from '../src/game/state';
import { createStore, type SavedGroup } from './store';

let dir: string;
const warnings: string[] = [];
const store = () => createStore(dir, { debounceMs: 1, warn: (m) => warnings.push(m) });

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'arena-store-'));
  warnings.length = 0;
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const friday: SavedGroup = {
  id: 'abc-123',
  name: 'Friday',
  progress: { ...DEFAULT_PROGRESS, coins: 900, fireLevel: 2, cannons: [90, 270] },
  mapId: 'fortress',
  teleportMode: true,
  game: 'survival',
  difficulty: 'easy',
  leader: 'account-1',
  emptySince: 1_700_000_000_000,
};

describe('group store', () => {
  it('starts empty without a file', () => {
    expect(store().load()).toEqual([]);
  });

  it('saves and loads name and progress', () => {
    const s = store();
    s.scheduleSave(() => [friday]);
    s.flush();
    expect(store().load()).toEqual([friday]);
  });

  it('gives a save from before maps (or with an unknown map) Divide', () => {
    const { mapId: _, emptySince: __, ...old } = friday;
    writeFileSync(join(dir, 'groups.json'), JSON.stringify({ version: 1, groups: [old, { ...old, id: 'x-1', mapId: 'moon', emptySince: 'soon' }] }));
    expect(store().load().map((g) => g.mapId)).toEqual(['divide', 'divide']);
    // No empty time in an old save (or a bad one): null, and the server starts the clock.
    expect(store().load().map((g) => g.emptySince)).toEqual([null, null]);
    expect(warnings).toEqual([]);
  });

  it('keeps a group\'s mode, and takes an older save or an unknown mode for Survival', () => {
    const { game: _, ...old } = friday;
    writeFileSync(join(dir, 'groups.json'), JSON.stringify({ version: 1, groups: [old, { ...old, id: 'x-1', game: 'chess' }, { ...old, id: 'x-2', game: 'adventure' }] }));
    expect(store().load().map((g) => g.game)).toEqual(['survival', 'survival', 'adventure']);
  });

  it('keeps the difficulty, and takes anything else for Easy, as in a save from before it', () => {
    const { difficulty: _, ...old } = { ...friday, game: 'adventure' };
    const groups = [old, { ...old, id: 'x-1', difficulty: 'medium' }, { ...old, id: 'x-2', difficulty: 'hard' }, { ...old, id: 'x-3', difficulty: 'toString' }, { ...old, id: 'x-4', difficulty: 7 }];
    writeFileSync(join(dir, 'groups.json'), JSON.stringify({ version: 1, groups }));
    expect(store().load().map((g) => g.difficulty)).toEqual(['easy', 'medium', 'hard', 'easy', 'easy']);
  });

  it('loads teleport mode as off from an older save or a value that is not true', () => {
    const { teleportMode: _, ...old } = friday;
    writeFileSync(join(dir, 'groups.json'), JSON.stringify({ version: 1, groups: [old, { ...old, id: 'x-1', teleportMode: 'yes' }] }));
    expect(store().load()).toEqual([{ ...friday, teleportMode: false }, { ...friday, id: 'x-1', teleportMode: false }]);
  });

  it('writes through a temp file renamed into place', () => {
    const s = store();
    s.scheduleSave(() => [friday]);
    s.flush();
    expect(readdirSync(dir)).toEqual(['groups.json']);
    expect(JSON.parse(readFileSync(join(dir, 'groups.json'), 'utf8')).version).toBe(1);
  });

  it('saves once after a burst of changes', async () => {
    const s = store();
    let calls = 0;
    for (let i = 0; i < 5; i++) s.scheduleSave(() => (calls++, [friday]));
    await new Promise((r) => setTimeout(r, 20));
    expect(calls).toBe(1);
    expect(store().load()).toEqual([friday]);
  });

  it('sets a corrupt file aside and starts with no groups', () => {
    writeFileSync(join(dir, 'groups.json'), '{ not json');
    expect(store().load()).toEqual([]);
    const files = readdirSync(dir);
    expect(files.some((f) => f.startsWith('groups.json.bad-'))).toBe(true);
    expect(files).not.toContain('groups.json');
    expect(warnings).toHaveLength(1);
  });

  it('sets aside a file of the wrong shape', () => {
    writeFileSync(join(dir, 'groups.json'), JSON.stringify({ version: 9, groups: [] }));
    expect(store().load()).toEqual([]);
    expect(readdirSync(dir).some((f) => f.startsWith('groups.json.bad-'))).toBe(true);
  });

  it('gives a group with invalid progress the defaults, and skips entries without a valid id or name', () => {
    writeFileSync(
      join(dir, 'groups.json'),
      JSON.stringify({
        version: 1,
        groups: [
          { id: 'g-1', name: 'Friday', progress: { coins: -5 } },
          { id: '../x', name: 'Bad', progress: {} },
          { id: 'g-2', name: '', progress: {} },
          'nope',
        ],
      }),
    );
    expect(store().load()).toEqual([{ id: 'g-1', name: 'Friday', progress: { ...DEFAULT_PROGRESS, cannons: [] }, mapId: 'divide', teleportMode: false, game: 'survival', difficulty: 'easy', leader: null, emptySince: null }]);
    expect(warnings).toHaveLength(3);
  });
});

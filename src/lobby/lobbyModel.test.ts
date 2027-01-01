import { describe, expect, it } from 'vitest';
import { SAVE_VERSION } from '../adventure/save';
import { worldPrint } from '../adventure/theWorld';
import { adventureLines, canJoin, groupSaveNote, OTHER_VERSION, savedLines, DIFFICULTY_KEY, GAME_KEY, groupStatus, loadDifficulty, loadRole, ROLE_KEY, saveRole, loadGame, loadMap, loadName, MAP_KEY, NAME_KEY, saveDifficulty, saveGame, saveMap, saveName, validGroupName, validPlayerName } from './lobbyModel';

const info = { id: 'g', name: 'Friday', members: 2, full: false, inRun: false, map: 'divide' as const, game: 'survival' as const, difficulty: 'easy' as const };

function memoryStorage() {
  const data = new Map<string, string>();
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
}

describe('lobby rules', () => {
  it('remembers the name', () => {
    const storage = memoryStorage();
    expect(loadName(storage)).toBe('');
    saveName(storage, 'Ana');
    expect(storage.getItem(NAME_KEY)).toBe('Ana');
    expect(loadName(storage)).toBe('Ana');
  });

  it('remembers the map, with Divide the first time and for anything invalid', () => {
    const storage = memoryStorage();
    expect(loadMap(storage)).toBe('divide');
    saveMap(storage, 'canyon');
    expect(storage.getItem(MAP_KEY)).toBe('canyon');
    expect(loadMap(storage)).toBe('canyon');
    storage.setItem(MAP_KEY, 'moon');
    expect(loadMap(storage)).toBe('divide');
    expect(loadMap(null)).toBe('divide');
    const blocked = { getItem: () => { throw new Error('no'); }, setItem: () => { throw new Error('no'); } };
    expect(loadMap(blocked)).toBe('divide');
    expect(() => saveMap(blocked, 'ruins')).not.toThrow();
  });

  it('survives blocked or bad storage', () => {
    const blocked = { getItem: () => { throw new Error('no'); }, setItem: () => { throw new Error('no'); } };
    expect(loadName(blocked)).toBe('');
    expect(() => saveName(blocked, 'Ana')).not.toThrow();
    const bad = memoryStorage();
    bad.setItem('arena-dodge.name.v1', 'x'.repeat(40));
    expect(loadName(bad)).toBe('');
  });

  it('checks names: 1–16 for players, 1–20 for groups, trimmed', () => {
    expect(validPlayerName('  Ana ')).toBe('Ana');
    expect(validPlayerName('   ')).toBeNull();
    expect(validPlayerName('x'.repeat(17))).toBeNull();
    expect(validGroupName('x'.repeat(20))).toBe('x'.repeat(20));
    expect(validGroupName('x'.repeat(21))).toBeNull();
  });

  it('describes a group', () => {
    expect(groupStatus(info)).toBe('2/4 players · Divide');
    expect(groupStatus({ ...info, members: 1, inRun: true, map: 'fortress' })).toBe('1/4 player · Fortress · in a run');
    expect(groupStatus({ ...info, members: 4, full: true, map: 'classic' })).toBe('4/4 players · Arena · full');
    expect(groupStatus({ ...info, map: 'nowhere' as never })).toBe('2/4 players');
  });

  it('says Adventure and its difficulty instead of a map or a run', () => {
    expect(groupStatus({ ...info, game: 'adventure', inRun: true })).toBe('2/4 players · Adventure · Easy');
    expect(groupStatus({ ...info, game: 'adventure', difficulty: 'hard', members: 4, full: true })).toBe('4/4 players · Adventure · Hard · full');
    // A server from before the difficulties.
    expect(groupStatus({ ...info, game: 'adventure', difficulty: undefined as never })).toBe('2/4 players · Adventure');
  });

  it('remembers the difficulty, with Easy at first', () => {
    const storage = memoryStorage();
    expect(loadDifficulty(storage)).toBe('easy');
    saveDifficulty(storage, 'hard');
    expect(loadDifficulty(storage)).toBe('hard');
    storage.setItem(DIFFICULTY_KEY, 'impossible');
    expect(loadDifficulty(storage)).toBe('easy');
    expect(loadDifficulty(null)).toBe('easy');
    const blocked = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
    expect(loadDifficulty(blocked)).toBe('easy');
    expect(() => saveDifficulty(blocked, 'hard')).not.toThrow();
  });

  it('remembers the class, with Hunter at first', () => {
    const storage = memoryStorage();
    expect(loadRole(storage)).toBe('hunter');
    saveRole(storage, 'mage');
    expect(loadRole(storage)).toBe('mage');
    storage.setItem(ROLE_KEY, 'wizard');
    expect([loadRole(storage), loadRole(null)]).toEqual(['hunter', 'hunter']);
    const blocked = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
    expect(loadRole(blocked)).toBe('hunter');
    expect(() => saveRole(blocked, 'mage')).not.toThrow();
  });

  it('remembers Survival or Adventure, with Survival at first', () => {
    const saved = new Map<string, string>();
    const storage = { getItem: (k: string) => saved.get(k) ?? null, setItem: (k: string, v: string) => void saved.set(k, v), removeItem: (k: string) => void saved.delete(k) };
    expect(loadGame(storage)).toBe('survival');
    saveGame(storage, 'adventure');
    expect(loadGame(storage)).toBe('adventure');
    saved.set(GAME_KEY, 'chess');
    expect(loadGame(storage)).toBe('survival');
    expect(loadGame(null)).toBe('survival');
    const blocked = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); }, removeItem: () => {} };
    expect(loadGame(blocked)).toBe('survival');
    expect(() => saveGame(blocked, 'adventure')).not.toThrow();
  });

  it('describes the adventure, or its first mistakes', () => {
    expect(adventureLines(3, [])).toEqual([expect.stringContaining('3 rooms')]);
    expect(adventureLines(1, [])).toEqual([expect.stringContaining('1 room ')]);
    expect(adventureLines(0, ['a', 'b'])).toEqual(["The adventure can't be played: its world has mistakes.", 'a', 'b']);
    expect(adventureLines(0, ['a', 'b', 'c', 'd'])).toHaveLength(4);
    expect(adventureLines(0, ['a', 'b', 'c', 'd'])[3]).toContain('2 more');
  });

  it('needs a world without mistakes to join an adventure', () => {
    expect(canJoin({ ...info, game: 'adventure' }, 'Ana')).toBe(true);
    expect(canJoin({ ...info, game: 'adventure' }, 'Ana', false)).toBe(false);
    expect(canJoin(info, 'Ana', false)).toBe(true);
  });

  it('needs a name and room to join', () => {
    expect(canJoin(info, 'Ana')).toBe(true);
    expect(canJoin(info, null)).toBe(false);
    expect(canJoin({ ...info, members: 4, full: true }, 'Ana')).toBe(false);
  });
});

describe('Saved adventures in the lobby', () => {
  const solo = { version: SAVE_VERSION, world: worldPrint(), difficulty: 'hard' as const, room: 'Cellar', seconds: 750 };
  const group = { ...solo, difficulty: 'easy' as const, seconds: 1450, name: 'Quest', players: ['Ana', 'Ben'] };

  it('names what each button goes on with', () => {
    expect(savedLines({ solo, group }, true)).toEqual({ solo: 'Hard · Cellar · 12:30', group: 'Quest · Easy · 24:10 · Ana, Ben', note: null });
    expect(savedLines({ solo: null, group: null }, true)).toEqual({ solo: null, group: null, note: null });
    expect(savedLines(null, true)).toEqual({ solo: null, group: null, note: null });
  });

  it('tells guests that signing in saves adventures', () => {
    expect(savedLines(null, false).note).toMatch(/^Sign in/);
  });

  it('offers none from another version or of other rooms, and says so', () => {
    expect(savedLines({ solo: { ...solo, version: 0 }, group }, true)).toMatchObject({ solo: null, note: OTHER_VERSION });
    expect(savedLines({ solo, group: { ...group, world: 'x' } }, true)).toMatchObject({ solo: 'Hard · Cellar · 12:30', group: null, note: OTHER_VERSION });
  });

  it("says in a group's menu for whom it is saved", () => {
    expect(groupSaveNote('Ana')).toBe('Saved for Ana, who can continue it later.');
    expect(groupSaveNote(undefined)).toMatch(/^Not saved/);
  });
});

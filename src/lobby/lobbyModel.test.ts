import { describe, expect, it } from 'vitest';
import { canJoin, groupStatus, loadMap, loadName, MAP_KEY, NAME_KEY, saveMap, saveName, validGroupName, validPlayerName } from './lobbyModel';

const info = { id: 'g', name: 'Friday', members: 2, full: false, inRun: false, map: 'divide' as const };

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

  it('needs a name and room to join', () => {
    expect(canJoin(info, 'Ana')).toBe(true);
    expect(canJoin(info, null)).toBe(false);
    expect(canJoin({ ...info, members: 4, full: true }, 'Ana')).toBe(false);
  });
});

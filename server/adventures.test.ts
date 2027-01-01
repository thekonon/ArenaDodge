/// <reference types="node" />
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { createAdventureStore, type GroupSave, type SoloSave } from './adventures';

let dir: string;
let warnings: string[];
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'arena-saves-'));
  warnings = [];
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const store = () => createAdventureStore(dir, { warn: (m) => warnings.push(m) });
const files = () => readdirSync(join(dir, 'adventures')).sort();
const summary = { version: 1, world: 'w', difficulty: 'hard', room: 'Cellar', seconds: 750 } as const;
const solo = (n: number): SoloSave => ({ ticket: 't', n, summary, save: { state: 'x'.repeat(20_000), n } });
const group: GroupSave = { groupId: 'g-1', name: 'Quest', players: ['Ana', 'Ben'], who: [[1, 'a:1'], [10, 'b:2']], summary, save: {} };

it('keeps one of each kind per account, also over a restart', async () => {
  const a = store();
  a.put('solo', 'ana', solo(1));
  a.put('group', 'ana', group);
  expect([a.get('solo', 'ana'), a.get('group', 'ben')]).toEqual([solo(1), null]);
  await a.flush();
  expect(files()).toEqual(['ana.group.json', 'ana.solo.json']);
  const b = store();
  expect([b.get('solo', 'ana'), b.get('group', 'ana'), b.get('solo', 'ben')]).toEqual([solo(1), group, null]);
});

it('ends with the last of many quick writes, and flush waits for it', async () => {
  const a = store();
  for (let n = 1; n <= 200; n++) a.put('solo', 'ana', solo(n));
  await a.flush();
  expect(files()).toEqual(['ana.solo.json']);
  expect((JSON.parse(readFileSync(join(dir, 'adventures', 'ana.solo.json'), 'utf8')) as SoloSave).n).toBe(200);
  a.put('solo', 'ana', solo(201));
  a.remove('solo', 'ana');
  expect(a.get('solo', 'ana')).toBeNull();
  await a.flush();
  expect([files(), store().get('solo', 'ana')]).toEqual([[], null]);
});

it('takes a damaged file as none, and reads the others', async () => {
  mkdirSync(join(dir, 'adventures'));
  const put = (name: string, text: string) => writeFileSync(join(dir, 'adventures', name), text);
  put('ana.solo.json', '{"ticket":"t","n":1,"summ');
  put('ben.solo.json', JSON.stringify({ ...solo(1), summary: null }));
  put('cy.group.json', JSON.stringify({ ...group, who: [['x', 1]] }));
  put('dee.solo.json', JSON.stringify(solo(4)));
  const a = store();
  expect([a.get('solo', 'ana'), a.get('solo', 'ben'), a.get('group', 'cy'), a.get('solo', 'dee')?.n]).toEqual([null, null, null, 4]);
  expect(warnings).toHaveLength(3);
});

it('never makes a file name of something that is not an account id', () => {
  for (const id of ['../x', 'a/b', '', 'a.b', 'x'.repeat(65)]) expect(() => store().put('solo', id, solo(1))).toThrow();
  expect(existsSync(join(dir, 'adventures'))).toBe(false);
});

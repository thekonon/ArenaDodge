import { describe, expect, it } from 'vitest';
import { SHOP_INPUT_GUARD_TICKS } from '../game/constants';
import { CONTROLS } from '../adventure/room';
import { groupState } from '../game/testUtils';
import { readyPrompt } from './players';
import { prompts, signText } from './prompts';

describe('prompts', () => {
  it('say on the map how to move, zoom and see the name of an item', () => {
    expect(prompts(false).mapHint).toBe('Drag to move  ·  Wheel to zoom  ·  Point at an item: its name  ·  M / Esc: close');
    for (const autoFire of [false, true]) expect(prompts(true, autoFire).mapHint).toBe('Drag to move  ·  + and − to zoom  ·  Tap an item: its name');
  });

  it('name keys normally and say tap in touch mode', () => {
    expect(prompts(false).start).toBe('Press Space to start');
    expect(prompts(false).help).toBe(
      'Move: WASD or arrows  ·  Aim: mouse  ·  Shoot: hold Space  ·  Grenade: 1  ·  Laser: 2  ·  Turret: 3  ·  Pause and shop: P',
    );
    expect(prompts(false).placeWall).toBe('Click to place  ·  R / right-click: rotate  ·  Esc: cancel and refund');
    expect(prompts(true).placeWall).toBe('Drag it, then lift your finger to place it');
    expect(prompts(true).start).toBe('Tap Play solo to start');
    expect(prompts(true).nextRun).toBe('Tap here to start next run');
    expect(prompts(true).reset).toBe('Tap to reset progress');
    expect(prompts(true).confirmReset).toBe('Tap again to confirm reset');
    expect(prompts(true).leave).toBe('Leave group');
    expect(prompts(true).help).toBe('Left thumb: move  ·  Right thumb: aim and fire');
  });

  it('name only the controls that work in an adventure', () => {
    for (const touch of [false, true]) {
      const { adventureHelp } = prompts(touch);
      expect(adventureHelp).toMatch(/move/i);
      expect(adventureHelp).not.toMatch(/grenade|laser|turret|shop/i);
    }
    expect(prompts(false).adventureHelp).toContain('Inventory: B');
    expect(prompts(false).adventureHelp).toContain('Map: M');
    expect(prompts(false).adventureHelp).toContain('Menu: P or Esc');
    expect(prompts(false).playAgain).toBe('Press Space to play again');
    expect(prompts(true).playAgain).toBe('Tap to play again');
  });

  it('never mention a key in touch mode', () => {
    for (const text of [prompts(true), prompts(true, true)].flatMap((p) => Object.values({ ...p, controls: Object.values(p.controls).join() }))) {
      expect(text).not.toMatch(/Space|Esc|\bR\b|\(L\)|WASD|C:/);
    }
  });

  it('the touch help line says when auto-fire is on, and keys ignore it', () => {
    expect(prompts(true, true).help).toBe('Left thumb: move  ·  Auto-fire on: right thumb to aim yourself');
    expect(prompts(true, true).start).toBe('Tap Play solo to start');
    expect(prompts(false, true)).toEqual(prompts(false));
  });

  it('the group ready prompt follows the mode', () => {
    const s = groupState(['Ana', 'Ben']);
    s.shopTicks = SHOP_INPUT_GUARD_TICKS;
    expect(readyPrompt(s, 1)).toBe('Press Space when ready');
    expect(readyPrompt(s, 1, true)).toBe('Tap here when ready');
  });
});

describe('Signs', () => {
  it('name the control of the device, everywhere in the text', () => {
    expect(signText('Move: {move}', false)).toBe('Move: WASD or arrows');
    expect(signText('Move: {move}', true)).toBe('Move: left thumb');
    expect([signText('Map: {map}', false), signText('Map: {map}', true)]).toEqual(['Map: M', 'Map: Map button']);
    expect([signText('Blast wave: {blast}', false), signText('Blast wave: {blast}', true)]).toEqual(['Blast wave: 2', 'Blast wave: Blast button']);
    expect([signText('Dash: {dash}', false), signText('Dash: {dash}', true)]).toEqual(['Dash: Q', 'Dash: Dash button']);
    expect(signText('{bag} {shop}\n{menu} {bag}', false)).toBe('B E\nP or Esc B');
  });

  it('have a word for each control on both kinds of device, and leave the rest of the text alone', () => {
    for (const touch of [false, true]) for (const c of CONTROLS) expect(signText(`{${c}}`, touch)).toMatch(/^[^{}]+$/);
    expect(signText('<b>1 {2} $& {toString}</b>', false)).toBe('<b>1 {2} $& {toString}</b>');
  });
});

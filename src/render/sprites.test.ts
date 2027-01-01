/// <reference types="node" />
// This test reads the committed PNG from disk, so it needs the Node types (a dev-only package).
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import atlas from './assets/sprites.json';
import { FRAME_SIZES, type FrameName } from './sprites';

type Frame = { x: number; y: number; w: number; h: number };
const frames = atlas.frames as Record<string, { frame: Frame }>;

/** Width, height and RGBA pixels of the committed sprite sheet (8-bit RGBA, unfiltered or filtered rows). */
function readPng(): { width: number; height: number; rgba: Uint8Array } {
  const buf = readFileSync(new URL('./assets/sprites.png', import.meta.url));
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  const idat: Buffer[] = [];
  for (let at = 8; at < buf.length; ) {
    const len = buf.readUInt32BE(at);
    if (buf.toString('ascii', at + 4, at + 8) === 'IDAT') idat.push(buf.subarray(at + 8, at + 8 + len));
    at += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * 4;
  const rgba = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]!;
    for (let x = 0; x < stride; x++) {
      const cur = raw[y * (stride + 1) + 1 + x]!;
      const left = x >= 4 ? rgba[y * stride + x - 4]! : 0;
      const up = y > 0 ? rgba[(y - 1) * stride + x]! : 0;
      const upLeft = x >= 4 && y > 0 ? rgba[(y - 1) * stride + x - 4]! : 0;
      const p = left + up - upLeft;
      const paeth =
        Math.abs(p - left) <= Math.abs(p - up) && Math.abs(p - left) <= Math.abs(p - upLeft)
          ? left
          : Math.abs(p - up) <= Math.abs(p - upLeft)
            ? up
            : upLeft;
      const pred = [0, left, up, (left + up) >> 1, paeth][filter]!;
      rgba[y * stride + x] = (cur + pred) & 0xff;
    }
  }
  return { width, height, rgba };
}

const png = readPng();

/** The colour a frame mostly is, from its opaque pixels' average. */
function dominant(name: FrameName): string {
  const f = frames[name]!.frame;
  let r = 0;
  let g = 0;
  let b = 0;
  let n = 0;
  for (let y = f.y; y < f.y + f.h; y++) {
    for (let x = f.x; x < f.x + f.w; x++) {
      const i = (y * png.width + x) * 4;
      if (png.rgba[i + 3]! < 128) continue;
      r += png.rgba[i]!;
      g += png.rgba[i + 1]!;
      b += png.rgba[i + 2]!;
      n++;
    }
  }
  r /= n;
  g /= n;
  b /= n;
  if (r > 180 && g > 180 && b > 180) return 'white';
  if (r > 150 && g > 120 && b < 120) return 'yellow';
  if (r > 150 && g < 120) return 'red';
  if (g > r && g > b) return 'green';
  // Dim, with blue a little ahead of green ahead of red: the arena's slate.
  if (r < g && g < b && b < 200 && b - r < 70) return 'grey-blue';
  return `other (${r.toFixed(0)}, ${g.toFixed(0)}, ${b.toFixed(0)})`;
}

/** How bright a frame is, from 0 to 255: on average and at its brightest, as in a grey picture. */
function brightness(name: string): { average: number; most: number } {
  const f = frames[name]!.frame;
  const all: number[] = [];
  for (let y = f.y; y < f.y + f.h; y++) {
    for (let x = f.x; x < f.x + f.w; x++) {
      const i = (y * png.width + x) * 4;
      if (png.rgba[i + 3]! < 128) continue;
      all.push(0.299 * png.rgba[i]! + 0.587 * png.rgba[i + 1]! + 0.114 * png.rgba[i + 2]!);
    }
  }
  return { average: all.reduce((a, b) => a + b, 0) / all.length, most: Math.max(...all) };
}

describe('Sprite sheet atlas', () => {

  it('the atlas size matches the PNG', () => {
    expect(atlas.meta.size).toEqual({ w: png.width, h: png.height });
  });

  it.each(Object.entries(FRAME_SIZES))('%s is in the atlas at %i×%i pixels', (name, size) => {
    const f = frames[name]?.frame;
    expect(f, name).toBeDefined();
    expect([f!.w, f!.h]).toEqual([size, size]);
  });

  it('has no frames beyond the ones the game uses', () => {
    expect(Object.keys(frames).sort()).toEqual(Object.keys(FRAME_SIZES).sort());
  });

  it('frames fit inside the PNG and never overlap', () => {
    const list = Object.values(frames).map((f) => f.frame);
    for (const f of list) {
      expect(f.x >= 0 && f.y >= 0 && f.x + f.w <= png.width && f.y + f.h <= png.height).toBe(true);
    }
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i]!;
        const b = list[j]!;
        const apart = a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
        expect(apart).toBe(true);
      }
    }
  });

  it('enemy frames keep their tier colours: mostly red, yellow, green and white', () => {
    expect(['enemy-1', 'enemy-2', 'enemy-3', 'enemy-4'].map((n) => dominant(n as FrameName))).toEqual([
      'red',
      'yellow',
      'green',
      'white',
    ]);
  });

  it('grenade frames are mostly lime green, unlike the shooter', () => {
    expect(dominant('pickup-grenade')).toBe('green');
    expect(dominant('grenade')).toBe('green');
    expect(dominant('shooter')).not.toBe('green');
  });

  it('the laser pickup is mostly red, unlike the other pickups', () => {
    expect(dominant('pickup-laser')).toBe('red');
    for (const other of ['pickup-shield', 'pickup-rapidFire', 'pickup-speed', 'pickup-grenade'] as const) {
      expect(dominant(other)).not.toBe('red');
    }
  });

  it('the wall tile is mostly grey-blue, like the arena border', () => {
    expect(dominant('wall')).toBe('grey-blue');
    expect(dominant('border')).toBe('grey-blue');
    expect(dominant('boss')).not.toBe('grey-blue');
  });

  const names = Object.keys(FRAME_SIZES);

  it.each(names.filter((n) => n.startsWith('floor')))('%s is dark and calm', (name) => {
    const { average, most } = brightness(name);
    expect(average).toBeLessThan(50);
    expect(most).toBeLessThan(85);
  });

  it.each(names.filter((n) => /^(laser|blast|grass|frost|fort|lava|hall)-/.test(n) && FRAME_SIZES[n as FrameName] === 12 && n !== 'laser-bot'))('%s is dimmer than all that matters', (name) => {
    const { average, most } = brightness(name);
    expect(average).toBeLessThan(120);
    expect(most).toBeLessThan(135);
  });

  it.each(names.filter((n) => /^(enemy|runner|pickup|item|snowball|boss)/.test(n) || ['shooter', 'sentry', 'bomber', 'guard', 'mage', 'hound', 'spitter', 'golem', 'player'].includes(n)))('%s is brighter than anything that lies around', (name) => {
    expect(brightness(name).most).toBeGreaterThan(150);
  });
});

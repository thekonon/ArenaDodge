// Makes the home-screen icons (public/icon-192.png, public/icon-512.png) from the player sprite in
// src/render/assets/sprites.png, enlarged with sharp pixels on the game's dark background. It reads
// the sheet as it is, so edits to the art show up in the icon. Run with `npm run icons`.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync, inflateSync } from 'node:zlib';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const assets = join(root, 'src', 'render', 'assets');
const BACKGROUND = [0x0b, 0x0d, 0x12, 0xff];

/** Decodes an 8-bit RGBA, non-interlaced PNG (what the sprite generator and common editors write). */
function decodePng(buf) {
  let pos = 8;
  let width = 0, height = 0;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('ascii', pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      if (data[8] !== 8 || data[9] !== 6 || data[12] !== 0) throw new Error('sprites.png must be 8-bit RGBA, not interlaced');
    } else if (type === 'IDAT') idat.push(data);
    pos += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * 4;
  const out = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const v = raw[y * (stride + 1) + 1 + x];
      const a = x >= 4 ? out[y * stride + x - 4] : 0;
      const b = y > 0 ? out[(y - 1) * stride + x] : 0;
      const c = x >= 4 && y > 0 ? out[(y - 1) * stride + x - 4] : 0;
      const p = a + b - c;
      const paeth = Math.abs(p - a) <= Math.abs(p - b) && Math.abs(p - a) <= Math.abs(p - c) ? a : Math.abs(p - b) <= Math.abs(p - c) ? b : c;
      const pred = [0, a, b, (a + b) >> 1, paeth][filter];
      if (pred === undefined) throw new Error(`unknown PNG filter ${filter}`);
      out[y * stride + x] = (v + pred) & 0xff;
    }
  }
  return { width, height, pixels: out };
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
};
function encodePng(width, height, pixels) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) pixels.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

const sheet = decodePng(readFileSync(join(assets, 'sprites.png')));
const { frame } = JSON.parse(readFileSync(join(assets, 'sprites.json'), 'utf8')).frames.player;

for (const size of [192, 512]) {
  // The sprite takes up about two thirds of the icon, in whole-pixel blocks, centred.
  const scale = Math.floor((size * 0.66) / Math.max(frame.w, frame.h));
  const ox = Math.floor((size - frame.w * scale) / 2);
  const oy = Math.floor((size - frame.h * scale) / 2);
  const px = Buffer.alloc(size * size * 4);
  for (let i = 0; i < size * size; i++) px.set(BACKGROUND, i * 4);
  for (let y = 0; y < frame.h * scale; y++) {
    for (let x = 0; x < frame.w * scale; x++) {
      const s = ((frame.y + Math.floor(y / scale)) * sheet.width + frame.x + Math.floor(x / scale)) * 4;
      const alpha = sheet.pixels[s + 3] / 255;
      const d = ((oy + y) * size + ox + x) * 4;
      for (let k = 0; k < 3; k++) px[d + k] = Math.round(sheet.pixels[s + k] * alpha + BACKGROUND[k] * (1 - alpha));
    }
  }
  const file = join(root, 'public', `icon-${size}.png`);
  writeFileSync(file, encodePng(size, size, px));
  console.log('wrote', file);
}

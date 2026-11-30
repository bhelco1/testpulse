import { deflateSync } from 'node:zlib';

import { describe, expect, it } from 'vitest';

import { pixelAt, readPng } from './png';

// A 3 × 2 RGBA image, encoded here with a chosen filter on each row, so the decoder's handling of
// every PNG filter type is checked against known pixels.
const PIXELS = [
  [10, 20, 30, 255, 200, 100, 50, 128, 0, 0, 0, 0],
  [255, 255, 255, 255, 1, 2, 3, 4, 90, 80, 70, 60],
];

function paeth(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

function encode(filters: number[], colourType = 6, bitDepth = 8): Uint8Array {
  const bpp = 4;
  const raw: number[] = [];
  PIXELS.forEach((row, y) => {
    const filter = filters[y] ?? 0;
    const above = y > 0 ? (PIXELS[y - 1] ?? []) : row.map(() => 0);
    raw.push(filter);
    row.forEach((value, i) => {
      const a = i >= bpp ? (row[i - bpp] ?? 0) : 0;
      const b = above[i] ?? 0;
      const c = i >= bpp ? (above[i - bpp] ?? 0) : 0;
      const predictor = [0, a, b, Math.floor((a + b) / 2), paeth(a, b, c)][filter] ?? 0;
      raw.push((value - predictor + 256) & 0xff);
    });
  });
  const chunk = (type: string, data: Uint8Array) => {
    const out = Buffer.alloc(12 + data.length);
    out.writeUInt32BE(data.length, 0);
    out.write(type, 4, 'latin1');
    Buffer.from(data).copy(out, 8);
    return out;
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(3, 0);
  ihdr.writeUInt32BE(2, 4);
  ihdr[8] = bitDepth;
  ihdr[9] = colourType;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(Buffer.from(raw))),
    chunk('IEND', new Uint8Array()),
  ]);
}

describe('readPng', () => {
  it.each([
    ['none and sub', [0, 1]],
    ['up and average', [2, 3]],
    ['paeth on both rows', [4, 4]],
  ])('decodes rows filtered with %s', (_name, filters) => {
    const png = readPng(encode(filters));

    expect([png.width, png.height]).toEqual([3, 2]);
    expect([...png.rgba]).toEqual(PIXELS.flat());
    expect(pixelAt(png, 1, 0)).toEqual([200, 100, 50, 128]);
    expect(pixelAt(png, 2, 1)).toEqual([90, 80, 70, 60]);
  });

  it('refuses a file that is not a PNG', () => {
    expect(() => readPng(new TextEncoder().encode('GIF89a'))).toThrow('not a PNG');
  });

  it('refuses a PNG that is not 8-bit RGBA', () => {
    expect(() => readPng(encode([0, 0], 2))).toThrow('8-bit RGBA');
  });
});

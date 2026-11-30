import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { beforeAll, describe, expect, it } from 'vitest';

import { parseThemeTokens } from '../design/contrast';
import { exportBrandFiles, readBrandSources } from './export';
import { BRAND_FILES, SHARE_IMAGE } from './files';
import { readIco } from './ico';
import { pixelAt, readPng, type Png } from './png';

// Design v21 item 3: the link preview and the site icons are static files exported from the
// Share-Image and Site-Icons artboards (data-map.md, v21), committed in public/ by
// `npm run brand:export`. These tests read the committed files.

const ROOT = join(import.meta.dirname, '../..');
const committed = (name: string) => new Uint8Array(readFileSync(join(ROOT, 'public', name)));

const dark = parseThemeTokens(readFileSync(join(ROOT, 'design/tokens.css'), 'utf8')).dark;
const token = (name: string) => {
  const value = dark.get(name);
  if (value === undefined) {
    throw new Error(`tokens.css has no dark ${name}`);
  }
  return value;
};
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const BG = [...rgb(token('--bg')), 255];
const INK = [...rgb(token('--ink')), 255];
const INK_2 = [...rgb(token('--ink-2')), 255];
const ATTN = [...rgb(token('--attn')), 255];

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function count(png: Png, colour: number[]): number {
  let n = 0;
  for (let i = 0; i < png.rgba.length; i += 4) {
    if (colour.every((value, k) => png.rgba[i + k] === value)) {
      n++;
    }
  }
  return n;
}

describe('the committed brand files', () => {
  it('are the five files the design names', () => {
    expect([...BRAND_FILES].sort()).toEqual(
      [
        'apple-touch-icon.png',
        'favicon-32.png',
        'favicon.ico',
        'icon.svg',
        'share-image.png',
      ].sort(),
    );
  });

  // The generator is deterministic, so a stale or hand-edited file fails here.
  describe('match a fresh export', () => {
    let fresh: Map<string, Uint8Array>;
    beforeAll(async () => {
      fresh = await exportBrandFiles(readBrandSources(ROOT));
    }, 30_000);

    it.each([...BRAND_FILES])('%s', (name) => {
      expect(Buffer.from(committed(name)).equals(Buffer.from(fresh.get(name) ?? []))).toBe(true);
    });
  });
});

describe('the link preview, share-image.png', () => {
  const png = readPng(committed(SHARE_IMAGE.file));

  it('is a 1200 × 630 PNG, as og:image:width and og:image:height say', () => {
    expect([...committed(SHARE_IMAGE.file).subarray(0, 8)]).toEqual(PNG_SIGNATURE);
    expect([png.width, png.height]).toEqual([1200, 630]);
    expect([SHARE_IMAGE.width, SHARE_IMAGE.height]).toEqual([1200, 630]);
  });

  it('is --bg edge to edge, with the dot in --attn, the wordmark in --ink and the tagline in --ink-2', () => {
    for (const [x, y] of [
      [0, 0],
      [1199, 0],
      [0, 629],
      [1199, 629],
    ] as const) {
      expect(pixelAt(png, x, y)).toEqual(BG);
    }
    // The dot is 46 px across: most of its π × 23² ≈ 1,662 px are solid.
    expect(count(png, ATTN)).toBeGreaterThan(1400);
    expect(count(png, ATTN)).toBeLessThan(1700);
    expect(count(png, INK)).toBeGreaterThan(5000);
    expect(count(png, INK_2)).toBeGreaterThan(1000);
  });

  // Centred, so a 1.91:1 preview shows it whole and a tighter crop loses both edges evenly.
  it('centres what it draws', () => {
    let [left, right, top, bottom] = [png.width, -1, png.height, -1];
    for (let y = 0; y < png.height; y++) {
      for (let x = 0; x < png.width; x++) {
        const pixel = pixelAt(png, x, y);
        if (!BG.every((value, k) => pixel[k] === value)) {
          [left, right] = [Math.min(left, x), Math.max(right, x)];
          [top, bottom] = [Math.min(top, y), Math.max(bottom, y)];
        }
      }
    }
    expect(Math.abs(left - (png.width - 1 - right))).toBeLessThanOrEqual(6);
    expect(Math.abs(top - (png.height - 1 - bottom))).toBeLessThanOrEqual(30);
  });
});

describe('the site icons', () => {
  it('apple-touch-icon.png is 180 × 180, square and with no transparency', () => {
    const png = readPng(committed('apple-touch-icon.png'));

    expect([...committed('apple-touch-icon.png').subarray(0, 8)]).toEqual(PNG_SIGNATURE);
    expect([png.width, png.height]).toEqual([180, 180]);
    for (let i = 3; i < png.rgba.length; i += 4) {
      expect(png.rgba[i]).toBe(255);
    }
    expect(pixelAt(png, 0, 0)).toEqual(BG);
    expect(pixelAt(png, 179, 179)).toEqual(BG);
    expect(pixelAt(png, 132, 123)).toEqual(ATTN);
    // The T's stem, under its centre at x 77, halfway down.
    expect(pixelAt(png, 76, 100)).toEqual(INK);
  });

  it('favicon-32.png is 32 × 32, transparent outside the tile’s rounded corners', () => {
    const png = readPng(committed('favicon-32.png'));

    expect([...committed('favicon-32.png').subarray(0, 8)]).toEqual(PNG_SIGNATURE);
    expect([png.width, png.height]).toEqual([32, 32]);
    for (const [x, y] of [
      [0, 0],
      [31, 0],
      [0, 31],
      [31, 31],
    ] as const) {
      expect(pixelAt(png, x, y)[3]).toBe(0);
    }
    expect(pixelAt(png, 16, 0)).toEqual(BG);
    expect(pixelAt(png, 24, 21)).toEqual(ATTN);
  });

  it('favicon.ico holds the 16 and the 32, the 32 being favicon-32.png', () => {
    const entries = readIco(committed('favicon.ico'));

    expect(entries.map(({ width, height }) => [width, height])).toEqual([
      [16, 16],
      [32, 32],
    ]);
    expect(
      Buffer.from(entries[1]?.image ?? []).equals(Buffer.from(committed('favicon-32.png'))),
    ).toBe(true);
    const sixteen = readPng(entries[0]?.image ?? new Uint8Array());
    expect([sixteen.width, sixteen.height]).toEqual([16, 16]);
    expect(pixelAt(sixteen, 0, 0)[3]).toBe(0);
    // r 1.75 of 16, relatively larger than the 32's, so a whole pixel of it is solid --attn.
    expect(pixelAt(sixteen, 12, 10)).toEqual(ATTN);
  });

  // A favicon cannot load a web font, so the T is an outline and nothing names a font.
  it('icon.svg draws the T as a path, with no text and no font, in the tokens’ colours', () => {
    const svg = new TextDecoder().decode(committed('icon.svg'));

    expect(svg).toMatch(/^<svg [^>]*viewBox="0 0 32 32"/);
    expect(svg).not.toMatch(/<text|font|@import|url\(|href/i);
    expect(svg).toMatch(/<path d="M[^"]+Z" fill="[^"]+"\/>/);
    const fills = [...svg.matchAll(/fill="([^"]+)"/g)].map((match) => match[1]);
    expect(fills).toEqual([token('--bg'), token('--ink'), token('--attn')]);
  });
});

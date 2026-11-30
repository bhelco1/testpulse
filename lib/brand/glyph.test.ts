import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { glyphPath, readGlyph } from './glyph';

const FONTS = join(import.meta.dirname, '../../scripts/fonts/source-serif-4-display');
const semibold = new Uint8Array(readFileSync(join(FONTS, 'SourceSerif4Display-Semibold.ttf')));

describe('readGlyph', () => {
  it('reads the T of Source Serif 4 Display Semibold as one closed outline', () => {
    const glyph = readGlyph(semibold, 'T');

    expect(glyph.unitsPerEm).toBe(1000);
    expect(glyph.advance).toBeGreaterThan(0);
    expect(glyph.contours).toHaveLength(1);
    const [contour] = glyph.contours;
    expect(contour?.some((point) => point.onCurve)).toBe(true);
  });

  it('refuses a character the font does not map', () => {
    expect(() => readGlyph(semibold, '\u{E000}')).toThrow('no glyph for U+E000');
  });

  it('refuses a glyph built from other glyphs, which it cannot outline', () => {
    // In this cut the straight double quote is stored as a composite glyph.
    expect(() => readGlyph(semibold, '"')).toThrow('composite');
  });

  it('refuses a file that is not a TrueType font', () => {
    expect(() => readGlyph(new TextEncoder().encode('wOF2 not a ttf'), 'T')).toThrow(
      'not a TrueType font',
    );
  });
});

describe('glyphPath', () => {
  const glyph = readGlyph(semibold, 'T');

  it('draws the outline with straight and quadratic segments only, closed', () => {
    const d = glyphPath(glyph, { x: 13.5, baseline: 24, fontSize: 24 });

    expect(d).toMatch(/^M/);
    expect(d).toMatch(/Z$/);
    expect(d.replace(/[-\d.\s]/g, '')).toMatch(/^M[LQ]+Z$/);
  });

  // SVG's text-anchor="middle" centres the glyph's advance on x, with the baseline at y and
  // font units scaled by fontSize / unitsPerEm, y up in the font and down in SVG.
  it('places the glyph as <text text-anchor="middle"> would', () => {
    const d = glyphPath(glyph, { x: 13.5, baseline: 24, fontSize: 24 });
    const numbers = [...d.matchAll(/-?\d+(?:\.\d+)?/g)].map((match) => Number(match[0]));
    const xs = numbers.filter((_, index) => index % 2 === 0);
    const ys = numbers.filter((_, index) => index % 2 === 1);
    const scale = 24 / glyph.unitsPerEm;
    const left = 13.5 - (glyph.advance * scale) / 2;

    expect(Math.min(...xs)).toBeGreaterThanOrEqual(left);
    expect(Math.max(...xs)).toBeLessThanOrEqual(left + glyph.advance * scale);
    // A capital sits on the baseline and rises about two thirds of the em.
    expect(Math.max(...ys)).toBeCloseTo(24, 0);
    expect(Math.min(...ys)).toBeGreaterThan(24 - 24 * 0.75);
    expect(Math.min(...ys)).toBeLessThan(24 - 24 * 0.6);
  });
});

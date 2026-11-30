import { describe, expect, it } from 'vitest';

import { ICON_DRAWINGS, iconSvg } from './icon-svg';

const COLOURS = { bg: '#121110', ink: '#ede9e3', attn: '#e3b35c' };
const T = 'M1 2L3 4Z';

// design/pages/Site Icons.dc.html: each drawing's tile, T and dot, at its own size.
describe('ICON_DRAWINGS', () => {
  it('copies the artboard’s geometry', () => {
    expect(ICON_DRAWINGS).toEqual({
      180: {
        tileRadius: 0,
        t: { x: 77, baseline: 135, fontSize: 132 },
        dot: { cx: 132, cy: 123, r: 12 },
      },
      32: {
        tileRadius: 7,
        t: { x: 13.5, baseline: 24, fontSize: 24 },
        dot: { cx: 24, cy: 21.8, r: 2.6 },
      },
      16: {
        tileRadius: 3.5,
        t: { x: 6.9, baseline: 12.6, fontSize: 14 },
        dot: { cx: 12.6, cy: 11.1, r: 1.75 },
      },
    });
  });
});

describe('iconSvg', () => {
  it('draws the 32 px favicon: a rounded tile, the T as a path and the dot', () => {
    expect(iconSvg(32, T, COLOURS)).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">' +
        '<rect width="32" height="32" rx="7" fill="#121110"/>' +
        '<path d="M1 2L3 4Z" fill="#ede9e3"/>' +
        '<circle cx="24" cy="21.8" r="2.6" fill="#e3b35c"/>' +
        '</svg>\n',
    );
  });

  it('draws the touch icon with square corners', () => {
    expect(iconSvg(180, T, COLOURS)).toContain('<rect width="180" height="180" fill="#121110"/>');
  });
});

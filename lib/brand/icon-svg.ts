// The Site-Icons artboard (design/pages/Site Icons.dc.html), drawing by drawing: the tile, the
// "Test" T placed as its <text text-anchor="middle"> is, and the --attn dot as the full stop.

export interface IconDrawing {
  tileRadius: number;
  t: { x: number; baseline: number; fontSize: number };
  dot: { cx: number; cy: number; r: number };
}

export type IconSize = 180 | 32 | 16;

export const ICON_DRAWINGS: Readonly<Record<IconSize, IconDrawing>> = {
  // apple-touch-icon.png: square corners, as iOS rounds it.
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
  // The 16's dot is relatively larger (r 1.75 of 16), so it survives at that size.
  16: {
    tileRadius: 3.5,
    t: { x: 6.9, baseline: 12.6, fontSize: 14 },
    dot: { cx: 12.6, cy: 11.1, r: 1.75 },
  },
};

export interface IconColours {
  bg: string;
  ink: string;
  attn: string;
}

// tPath is the T's outline already placed for this size (glyphPath with ICON_DRAWINGS[size].t).
export function iconSvg(size: IconSize, tPath: string, { bg, ink, attn }: IconColours): string {
  const { tileRadius, dot } = ICON_DRAWINGS[size];
  const rx = tileRadius > 0 ? ` rx="${tileRadius}"` : '';
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">` +
    `<rect width="${size}" height="${size}"${rx} fill="${bg}"/>` +
    `<path d="${tPath}" fill="${ink}"/>` +
    `<circle cx="${dot.cx}" cy="${dot.cy}" r="${dot.r}" fill="${attn}"/>` +
    '</svg>\n'
  );
}

// Reads one glyph's outline from a TrueType font, so the icons can draw the T as a path: a
// favicon cannot load a web font (design v21 item 3, components.md "Site icon"). Only what that
// needs is read: the cmap's format 4 subtable, simple (not composite) glyphs, and the advance.

export interface GlyphPoint {
  x: number;
  y: number;
  onCurve: boolean;
}

export interface Glyph {
  unitsPerEm: number;
  advance: number;
  contours: GlyphPoint[][];
}

interface Tables {
  view: DataView;
  offset: (tag: string) => number;
}

function tables(font: Uint8Array): Tables {
  const view = new DataView(font.buffer, font.byteOffset, font.byteLength);
  if (font.byteLength < 12 || view.getUint32(0) !== 0x00010000) {
    throw new Error('not a TrueType font');
  }
  const found = new Map<string, number>();
  for (let i = 0; i < view.getUint16(4); i++) {
    const record = 12 + i * 16;
    const tag = String.fromCharCode(...font.subarray(record, record + 4));
    found.set(tag, view.getUint32(record + 8));
  }
  return {
    view,
    offset: (tag) => {
      const offset = found.get(tag);
      if (offset === undefined) {
        throw new Error(`font has no ${tag} table`);
      }
      return offset;
    },
  };
}

function glyphIndex({ view, offset }: Tables, codePoint: number): number {
  const cmap = offset('cmap');
  for (let i = 0; i < view.getUint16(cmap + 2); i++) {
    const record = cmap + 4 + i * 8;
    const platform = view.getUint16(record);
    const encoding = view.getUint16(record + 2);
    const subtable = cmap + view.getUint32(record + 4);
    const unicode = platform === 0 || (platform === 3 && encoding === 1);
    if (!unicode || view.getUint16(subtable) !== 4) {
      continue;
    }
    const segments = view.getUint16(subtable + 6) / 2;
    const ends = subtable + 14;
    const starts = ends + segments * 2 + 2;
    const deltas = starts + segments * 2;
    const rangeOffsets = deltas + segments * 2;
    for (let s = 0; s < segments; s++) {
      const end = view.getUint16(ends + s * 2);
      const start = view.getUint16(starts + s * 2);
      if (codePoint < start || codePoint > end) {
        continue;
      }
      const delta = view.getInt16(deltas + s * 2);
      const rangeOffset = view.getUint16(rangeOffsets + s * 2);
      if (rangeOffset === 0) {
        return (codePoint + delta) & 0xffff;
      }
      const index = view.getUint16(rangeOffsets + s * 2 + rangeOffset + (codePoint - start) * 2);
      return index === 0 ? 0 : (index + delta) & 0xffff;
    }
  }
  return 0;
}

function readContours(view: DataView, glyph: number): GlyphPoint[][] {
  const contourCount = view.getInt16(glyph);
  if (contourCount < 0) {
    throw new Error('the glyph is a composite, which is not read');
  }
  const ends = Array.from({ length: contourCount }, (_, i) => view.getUint16(glyph + 10 + i * 2));
  const pointCount = (ends.at(-1) ?? -1) + 1;
  let at = glyph + 10 + contourCount * 2;
  at += 2 + view.getUint16(at);

  const flags: number[] = [];
  while (flags.length < pointCount) {
    const flag = view.getUint8(at++);
    flags.push(flag);
    if (flag & 0x08) {
      for (let repeat = view.getUint8(at++); repeat > 0; repeat--) {
        flags.push(flag);
      }
    }
  }

  // Coordinates are deltas: one byte with a sign flag, the same as the last, or two bytes.
  const coordinates = (shortBit: number, sameBit: number): number[] => {
    let value = 0;
    return flags.map((flag) => {
      if (flag & shortBit) {
        const delta = view.getUint8(at++);
        value += flag & sameBit ? delta : -delta;
      } else if (!(flag & sameBit)) {
        value += view.getInt16(at);
        at += 2;
      }
      return value;
    });
  };
  const xs = coordinates(0x02, 0x10);
  const ys = coordinates(0x04, 0x20);

  let first = 0;
  return ends.map((end) => {
    const contour = flags.slice(first, end + 1).map((flag, i) => ({
      x: xs[first + i] ?? 0,
      y: ys[first + i] ?? 0,
      onCurve: (flag & 0x01) === 1,
    }));
    first = end + 1;
    return contour;
  });
}

export function readGlyph(font: Uint8Array, char: string): Glyph {
  const t = tables(font);
  const { view, offset } = t;
  const codePoint = char.codePointAt(0) ?? 0;
  const index = glyphIndex(t, codePoint);
  if (index === 0) {
    throw new Error(`no glyph for U+${codePoint.toString(16).toUpperCase().padStart(4, '0')}`);
  }

  const head = offset('head');
  const longLoca = view.getInt16(head + 50) === 1;
  const loca = offset('loca');
  const glyphStart = longLoca
    ? view.getUint32(loca + index * 4)
    : view.getUint16(loca + index * 2) * 2;
  const glyphEnd = longLoca
    ? view.getUint32(loca + index * 4 + 4)
    : view.getUint16(loca + index * 2 + 2) * 2;

  const metrics = view.getUint16(offset('hhea') + 34);
  const advance = view.getUint16(offset('hmtx') + Math.min(index, metrics - 1) * 4);

  return {
    unitsPerEm: view.getUint16(head + 18),
    advance,
    contours: glyphEnd > glyphStart ? readContours(view, offset('glyf') + glyphStart) : [],
  };
}

export interface GlyphPlacement {
  // The x the advance is centred on, as SVG's text-anchor="middle".
  x: number;
  baseline: number;
  fontSize: number;
}

const round = (value: number) => String(Math.round(value * 1000) / 1000);

// TrueType outlines are quadratic: two off-curve points in a row imply an on-curve point midway.
export function glyphPath(glyph: Glyph, { x, baseline, fontSize }: GlyphPlacement): string {
  const scale = fontSize / glyph.unitsPerEm;
  const left = x - (glyph.advance * scale) / 2;
  const point = (p: { x: number; y: number }) =>
    `${round(left + p.x * scale)} ${round(baseline - p.y * scale)}`;
  const mid = (a: GlyphPoint, b: GlyphPoint): GlyphPoint => ({
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    onCurve: true,
  });

  return glyph.contours
    .filter((contour) => contour.length > 0)
    .map((contour) => {
      const firstOn = contour.findIndex((p) => p.onCurve);
      const last = contour.at(-1) as GlyphPoint; // the filter above leaves no empty contour
      const start =
        firstOn === -1 ? mid(last, contour[0] as GlyphPoint) : (contour[firstOn] as GlyphPoint);
      const rest =
        firstOn === -1 ? contour : [...contour.slice(firstOn + 1), ...contour.slice(0, firstOn)];
      let d = `M${point(start)}`;
      let control: GlyphPoint | null = null;
      for (const p of [...rest, start]) {
        if (p.onCurve) {
          d += control ? `Q${point(control)} ${point(p)}` : `L${point(p)}`;
          control = null;
        } else if (control) {
          const implied = mid(control, p);
          d += `Q${point(control)} ${point(implied)}`;
          control = p;
        } else {
          control = p;
        }
      }
      return `${d}Z`;
    })
    .join('');
}

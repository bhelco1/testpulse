import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// next has no package exports map, so Node, running scripts/brand-export.ts directly, finds its
// subpaths only by their file name.
import { ImageResponse } from 'next/og.js';
import { createElement as h, type ReactElement } from 'react';

import { parseThemeTokens } from '../design/contrast.ts';
import { type BrandFile, SHARE_IMAGE } from './files.ts';
import { glyphPath, readGlyph } from './glyph.ts';
import { buildIco } from './ico.ts';
import { ICON_DRAWINGS, type IconColours, type IconSize, iconSvg } from './icon-svg.ts';

// Draws the Share-Image and Site-Icons artboards (design v21 item 3) as the files public/ serves.
// The fonts are Source Serif 4 Display, the static cut at opsz 60, the optical size the artboards
// render the wordmark and the touch icon at; the favicons use it too (spec section 19,
// 2026-11-30). The dark tokens are the colours, as the artboards' fixed hex values are.

export interface BrandSources {
  regular: Uint8Array;
  semibold: Uint8Array;
  tokensCss: string;
}

const FONT_DIR = 'scripts/fonts/source-serif-4-display';

export function readBrandSources(root: string): BrandSources {
  const read = (path: string) => new Uint8Array(readFileSync(join(root, path)));
  return {
    regular: read(`${FONT_DIR}/SourceSerif4Display-Regular.ttf`),
    semibold: read(`${FONT_DIR}/SourceSerif4Display-Semibold.ttf`),
    tokensCss: readFileSync(join(root, 'design/tokens.css'), 'utf8'),
  };
}

const arrayBuffer = (bytes: Uint8Array): ArrayBuffer =>
  bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;

async function render(
  element: ReactElement,
  width: number,
  height: number,
  sources?: BrandSources,
): Promise<Uint8Array> {
  const fonts = sources && [
    { name: 'Source Serif 4', data: arrayBuffer(sources.regular), weight: 400 as const },
    { name: 'Source Serif 4', data: arrayBuffer(sources.semibold), weight: 600 as const },
  ];
  const response = new ImageResponse(element, { width, height, ...(fonts && { fonts }) });
  return new Uint8Array(await response.arrayBuffer());
}

// design/pages/Share Image.dc.html: the wordmark at 136 px (dot 46, gap 44, "Test" 600 and
// "ament" 400, letter-spacing -0.02em) over the tagline at 58/1.2 in --ink-2, centred on --bg.
function shareImage(colours: Record<'bg' | 'ink' | 'ink2' | 'attn', string>): ReactElement {
  return h(
    'div',
    {
      style: {
        width: SHARE_IMAGE.width,
        height: SHARE_IMAGE.height,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 44,
        padding: '0 96px',
        background: colours.bg,
        color: colours.ink,
        fontFamily: 'Source Serif 4',
      },
    },
    h(
      'div',
      {
        style: {
          display: 'flex',
          alignItems: 'center',
          gap: 44,
          fontSize: 136,
          fontWeight: 600,
          lineHeight: 1,
          letterSpacing: -0.02 * 136,
        },
      },
      h('div', {
        style: { flex: 'none', width: 46, height: 46, borderRadius: 23, background: colours.attn },
      }),
      h(
        'div',
        { style: { display: 'flex' } },
        'Test',
        h('span', { style: { fontWeight: 400 } }, 'ament'),
      ),
    ),
    h(
      'div',
      {
        style: {
          fontSize: 58,
          fontWeight: 400,
          lineHeight: 1.2,
          color: colours.ink2,
          textAlign: 'center',
        },
      },
      'A testament to every test.',
    ),
  );
}

function svgImage(svg: string, size: number): ReactElement {
  return h('img', {
    src: `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`,
    width: size,
    height: size,
  });
}

export async function exportBrandFiles(sources: BrandSources): Promise<Map<BrandFile, Uint8Array>> {
  const dark = parseThemeTokens(sources.tokensCss).dark;
  const token = (name: string) => {
    const value = dark.get(name);
    if (value === undefined) {
      throw new Error(`design/tokens.css has no dark ${name}`);
    }
    return value;
  };
  const icon: IconColours = { bg: token('--bg'), ink: token('--ink'), attn: token('--attn') };
  const t = readGlyph(sources.semibold, 'T');
  const svg = (size: IconSize) => iconSvg(size, glyphPath(t, ICON_DRAWINGS[size].t), icon);
  const png = (size: IconSize) => render(svgImage(svg(size), size), size, size);

  const favicon32 = await png(32);
  return new Map<BrandFile, Uint8Array>([
    [
      SHARE_IMAGE.file,
      await render(
        shareImage({ ...icon, ink2: token('--ink-2') }),
        SHARE_IMAGE.width,
        SHARE_IMAGE.height,
        sources,
      ),
    ],
    ['apple-touch-icon.png', await png(180)],
    ['icon.svg', new TextEncoder().encode(svg(32))],
    ['favicon-32.png', favicon32],
    [
      'favicon.ico',
      buildIco([
        { size: 16, png: await png(16) },
        { size: 32, png: favicon32 },
      ]),
    ],
  ]);
}

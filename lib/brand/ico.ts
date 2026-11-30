// favicon.ico holds the 16 and 32 px favicons (components.md "Site icon"). Each image is stored as
// PNG, which the icon format allows since Windows Vista.

export interface IcoImage {
  size: number;
  png: Uint8Array;
}

export interface IcoEntry {
  width: number;
  height: number;
  bitCount: number;
  image: Uint8Array;
}

const DIR = 6;
const ENTRY = 16;

export function buildIco(images: readonly IcoImage[]): Uint8Array {
  const total = DIR + images.length * ENTRY + images.reduce((sum, { png }) => sum + png.length, 0);
  const out = new Uint8Array(total);
  const view = new DataView(out.buffer);
  view.setUint16(2, 1, true);
  view.setUint16(4, images.length, true);
  let offset = DIR + images.length * ENTRY;
  images.forEach(({ size, png }, i) => {
    if (!Number.isInteger(size) || size < 1 || size > 256) {
      throw new Error(`an icon image is 1 to 256 px, not ${size}`);
    }
    const entry = DIR + i * ENTRY;
    // A width or height of 256 is written as 0.
    out[entry] = size % 256;
    out[entry + 1] = size % 256;
    view.setUint16(entry + 4, 1, true);
    view.setUint16(entry + 6, 32, true);
    view.setUint32(entry + 8, png.length, true);
    view.setUint32(entry + 12, offset, true);
    out.set(png, offset);
    offset += png.length;
  });
  return out;
}

export function readIco(ico: Uint8Array): IcoEntry[] {
  const view = new DataView(ico.buffer, ico.byteOffset, ico.byteLength);
  if (ico.length < DIR || view.getUint16(0, true) !== 0 || view.getUint16(2, true) !== 1) {
    throw new Error('not an icon file');
  }
  return Array.from({ length: view.getUint16(4, true) }, (_, i) => {
    const entry = DIR + i * ENTRY;
    const offset = view.getUint32(entry + 12, true);
    return {
      width: ico[entry] || 256,
      height: ico[entry + 1] || 256,
      bitCount: view.getUint16(entry + 6, true),
      image: ico.slice(offset, offset + view.getUint32(entry + 8, true)),
    };
  });
}

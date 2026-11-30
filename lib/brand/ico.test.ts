import { describe, expect, it } from 'vitest';

import { buildIco, readIco } from './ico';

const fakePng = (fill: number, length: number) => new Uint8Array(length).fill(fill);

describe('buildIco', () => {
  it('writes an icon directory with one PNG entry per size, in the order given', () => {
    const sixteen = fakePng(1, 10);
    const thirtyTwo = fakePng(2, 20);
    const ico = buildIco([
      { size: 16, png: sixteen },
      { size: 32, png: thirtyTwo },
    ]);
    const view = new DataView(ico.buffer, ico.byteOffset, ico.byteLength);

    // ICONDIR: reserved 0, type 1 (icon), two images.
    expect([view.getUint16(0, true), view.getUint16(2, true), view.getUint16(4, true)]).toEqual([
      0, 1, 2,
    ]);
    // First ICONDIRENTRY: 16 × 16, no palette, one plane, 32 bits, 10 bytes at 6 + 2 × 16.
    expect([...ico.subarray(6, 10)]).toEqual([16, 16, 0, 0]);
    expect([view.getUint16(10, true), view.getUint16(12, true)]).toEqual([1, 32]);
    expect([view.getUint32(14, true), view.getUint32(18, true)]).toEqual([10, 38]);
    expect([view.getUint32(30, true), view.getUint32(34, true)]).toEqual([20, 48]);
    expect(ico.length).toBe(68);
    expect([...ico.subarray(38, 48)]).toEqual([...sixteen]);
    expect([...ico.subarray(48, 68)]).toEqual([...thirtyTwo]);
  });

  it('writes 256 as 0, as the format requires', () => {
    expect(buildIco([{ size: 256, png: fakePng(0, 1) }])[6]).toBe(0);
  });

  it('refuses a size the format cannot hold', () => {
    expect(() => buildIco([{ size: 512, png: fakePng(0, 1) }])).toThrow('1 to 256');
  });
});

describe('readIco', () => {
  it('reads back each entry’s size and image', () => {
    const ico = buildIco([
      { size: 16, png: fakePng(1, 3) },
      { size: 256, png: fakePng(2, 4) },
    ]);

    expect(readIco(ico)).toEqual([
      { width: 16, height: 16, bitCount: 32, image: fakePng(1, 3) },
      { width: 256, height: 256, bitCount: 32, image: fakePng(2, 4) },
    ]);
  });

  it('refuses a file that is not an icon', () => {
    expect(() => readIco(new Uint8Array([0, 0, 2, 0, 0, 0]))).toThrow('not an icon file');
  });
});

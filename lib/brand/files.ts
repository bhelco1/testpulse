// The static files exported from the Share-Image and Site-Icons artboards (design v21 item 3),
// served from public/ at these names. lib/pages/site-meta.ts links them in every page's head.

export const SHARE_IMAGE = {
  file: 'share-image.png',
  width: 1200,
  height: 630,
  alt: 'Testament. A testament to every test.',
} as const;

export const BRAND_FILES = [
  SHARE_IMAGE.file,
  'apple-touch-icon.png',
  'icon.svg',
  'favicon-32.png',
  'favicon.ico',
] as const;

export type BrandFile = (typeof BRAND_FILES)[number];

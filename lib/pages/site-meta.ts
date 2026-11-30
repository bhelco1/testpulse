import type { Metadata } from 'next';

import { SHARE_IMAGE } from '../brand/files';

// What every page sends for the tab and for a shared link (design v20 item 3, v21 item 3;
// components.md "Site name, wordmark and page titles"). Pages set their own title; the share title,
// description, image and type are the site's, so a shared project page previews as the site does.

export const SITE_TITLE = 'Testament · A testament to every test.';

export const SITE_DESCRIPTION =
  'Live results from every CI run of Bobby Helco’s projects, posted automatically: pass rates, ' +
  'test layers, coverage and history. Nothing is entered by hand.';

// og:image and twitter:image must be absolute. Without metadataBase, a production build takes
// VERCEL_PROJECT_PRODUCTION_URL, which Vercel sets to a domain of its choosing, and localhost off
// Vercel; the address is fixed instead, so every production page names the same image (spec
// section 18, question 1). Next.js still uses a preview deployment's own URL there, so its preview
// shows its own image, and localhost in next dev.
export const SITE_URL = 'https://testament.helcolabs.com';

const SHARE_IMAGE_PATH = `/${SHARE_IMAGE.file}`;

export const siteMetadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'Testament',
  description: SITE_DESCRIPTION,
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    type: 'website',
    images: [
      {
        url: SHARE_IMAGE_PATH,
        width: SHARE_IMAGE.width,
        height: SHARE_IMAGE.height,
        alt: SHARE_IMAGE.alt,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [SHARE_IMAGE_PATH],
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '16x16 32x32' },
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/favicon-32.png', type: 'image/png', sizes: '32x32' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180' }],
  },
};

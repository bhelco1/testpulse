import { describe, expect, it } from 'vitest';

import { SITE_DESCRIPTION, SITE_TITLE, SITE_URL, siteMetadata } from './site-meta';

// Design v21 item 3 (components.md, "Site name, wordmark and page titles", Link preview and Site
// icon): every page shares under the Landing's title, one description and one image, as a website,
// and carries the same icons.
describe('siteMetadata', () => {
  // components.md calls it 150 characters; the drawn words are 154, still inside the 160 that
  // search results show.
  it('describes the site in the drawn words', () => {
    expect(SITE_DESCRIPTION).toBe(
      'Live results from every CI run of Bobby Helco’s projects, posted automatically: pass rates, test layers, coverage and history. Nothing is entered by hand.',
    );
    expect(SITE_DESCRIPTION.length).toBeLessThanOrEqual(160);
  });

  // Next.js makes og:image and twitter:image absolute against metadataBase. The production
  // address is fixed, so it is one constant rather than a guess from the host a request came in on.
  it('resolves its URLs against the production address', () => {
    expect(SITE_URL).toBe('https://testament.helcolabs.com');
    expect(siteMetadata.metadataBase).toEqual(new URL('https://testament.helcolabs.com'));
  });

  it('gives every page the description, the Landing’s share title, the link preview and the icons', () => {
    expect(SITE_TITLE).toBe('Testament · A testament to every test.');
    expect(siteMetadata).toEqual({
      metadataBase: new URL('https://testament.helcolabs.com'),
      title: 'Testament',
      description: SITE_DESCRIPTION,
      openGraph: {
        title: SITE_TITLE,
        description: SITE_DESCRIPTION,
        type: 'website',
        images: [
          {
            url: '/share-image.png',
            width: 1200,
            height: 630,
            alt: 'Testament. A testament to every test.',
          },
        ],
      },
      twitter: {
        card: 'summary_large_image',
        title: SITE_TITLE,
        description: SITE_DESCRIPTION,
        images: ['/share-image.png'],
      },
      icons: {
        icon: [
          { url: '/favicon.ico', sizes: '16x16 32x32' },
          { url: '/icon.svg', type: 'image/svg+xml' },
          { url: '/favicon-32.png', type: 'image/png', sizes: '32x32' },
        ],
        apple: [{ url: '/apple-touch-icon.png', sizes: '180x180' }],
      },
    });
  });
});

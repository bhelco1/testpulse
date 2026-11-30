import { expect, test, type Page } from '@playwright/test';

import { expectNoSeriousAxeViolations } from './support/axe.ts';
import { capture, FAILING, HIDDEN, leaksIn, ROUTESERVE_RUNS } from './support/leaks.ts';
import { expectLive, open } from './support/open.ts';

// The landing page, / (spec section 13), against the seed (lib/seed/plan.ts) at SEED_NOW.
// Figures are the seed's hand-computed values in lib/seed/seed.int.test.ts ("landing headline
// and project cards"). Tags route tests to projects (playwright.config.ts): untagged tests run in
// every browser project, @js only where scripts run, @no-js only where they do not, @visual only
// in the four viewport × theme projects inside the Playwright image.

const card = (page: Page, name: string) =>
  page.getByRole('article').filter({ has: page.getByRole('heading', { level: 3, name }) });
const feed = (page: Page) => page.getByRole('log');

test.describe('the landing page', () => {
  test.beforeEach(async ({ page }) => {
    await open(page, '/');
  });

  test('leads with the lede as its h1 and the portfolio’s 1,186 tests', async ({ page }) => {
    await expect(page).toHaveTitle('Testament · A testament to every test.');
    const main = page.getByRole('main');
    // The lede is the page's one h1 (design v8 item 7).
    await expect(main.getByRole('heading', { level: 1 })).toHaveText([
      'Live test results for every project I build.',
    ]);
    // 142 + 1,041 + 3 distinct tests in the three latest runs.
    await expect(main.locator('[data-part="hero-total"]')).toHaveText('1,186');
  });

  // design v20 item 3: the tagline is the line directly above the h1, at weight 500, and the page shares under the same title it shows in the tab.
  test('puts the tagline above the h1, and shares as “Testament · A testament to every test.”', async ({
    page,
  }) => {
    const tagline = page.getByRole('main').getByText('A testament to every test.', { exact: true });
    await expect(tagline).toBeVisible();
    expect(
      await tagline.evaluate((el) => ({
        tag: el.tagName,
        next: el.nextElementSibling?.tagName,
        weight: getComputedStyle(el).fontWeight,
      })),
    ).toEqual({ tag: 'P', next: 'H1', weight: '500' });
    for (const meta of ['meta[property="og:title"]', 'meta[name="twitter:title"]']) {
      await expect(page.locator(meta)).toHaveAttribute(
        'content',
        'Testament · A testament to every test.',
      );
    }
    // Design v21 item 3: one description for the page and its shared link, as a website.
    for (const meta of [
      'meta[name="description"]',
      'meta[property="og:description"]',
      'meta[name="twitter:description"]',
    ]) {
      await expect(page.locator(meta)).toHaveAttribute(
        'content',
        'Live results from every CI run of Bobby Helco’s projects, posted automatically: pass rates, test layers, coverage and history. Nothing is entered by hand.',
      );
    }
    await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'website');
  });

  test('reads the total and its note as one sentence', async ({ page }) => {
    // One <p>: the figure, then the note (components.md, Landing hero). Three projects' latest
    // runs have tests; RouteServe's and testpulse's each fail 1; testpulse skips 1; testpulse
    // last reported at 04:37 UTC on 22 Sep, 13 days before SEED_NOW against a cadence of 8.
    const hero = page
      .getByRole('main')
      .locator('p', { has: page.locator('[data-part="hero-total"]') });
    await expect(hero).toHaveText(
      '1,186 automated tests across three projects. 2 failing across two projects’ latest ' +
        'runs, 1 skipped. Testament hasn’t reported since 22 Sep.',
    );
    const date = hero.locator('time');
    await expect(date).toHaveAttribute('datetime', '2026-09-22T04:37:00.242Z');
    await expect(date).toHaveAttribute('title', '22 Sep 2026, 04:37 UTC');
  });

  // Design v21 item 5: below a 480 px column the tiles go 2 × 2 and plain sub-lines hide;
  // attention and fail sub-lines stay. Above it, every sub-line shows.
  test('lays the tiles out for the viewport', async ({ page }) => {
    const tiles = page.locator('[data-part="tiles"]');
    const phone = (page.viewportSize()?.width ?? 0) < 480;
    const tile = tiles.locator(':scope > div');
    // An auto-fit grid lists its collapsed tracks too, so the columns are counted from the tiles
    // that share the first one's row.
    const tops = await tile.evaluateAll((all) => all.map((el) => el.getBoundingClientRect().top));
    expect(tops.filter((top) => top === tops[0])).toHaveLength(phone ? 2 : 4);
    await expect(tile.nth(0).locator('[data-part="sub"]')).toBeVisible({ visible: !phone });
    await expect(tile.nth(2).locator('[data-part="sub"]')).toBeVisible({ visible: !phone });
    await expect(tile.nth(1).locator('[data-part="attention"]')).toBeVisible();
    await expect(tile.nth(3).locator('[data-part="fail"]')).toBeVisible();
    expect(
      await tile.nth(0).evaluate((el) => ({
        padding: getComputedStyle(el).padding,
        value: getComputedStyle(el.querySelector('[data-part="value"]') as Element).fontSize,
      })),
    ).toEqual(
      phone ? { padding: '14px 16px', value: '32px' } : { padding: '18px 20px', value: '40px' },
    );
    expect(
      await page.locator('[data-part="hero-note"]').evaluate((el) => getComputedStyle(el).fontSize),
    ).toBe(phone ? '15px' : '18px');
  });

  test('shows the four portfolio tiles', async ({ page }) => {
    await expect(page.locator('[data-part="tiles"] > div')).toHaveText([
      // 1,183 / 1,185 distinct tests, rounded down; testpulse's one skipped test.
      'Pass rate99.8%1,183 of 1,185 passed · 1 skipped, not counted',
      // testpulse last reported 13 days before SEED_NOW, against a cadence of 8.
      'Projects reporting2 of 3Testament silent 13 days',
      'Runs in last 30 days19Ostomate 2.0 8 · RouteServe 10 · Testament 1',
      // testpulse never passed (13 d 7 h), RouteServe red since 08:13:55.
      'Projects passing1 of 3Red: Testament 13d 7h · RouteServe 3h 46m',
    ]);
  });

  test('shows no time to green or green streak', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main.getByText(/time to green/i)).toHaveCount(0);
    await expect(main.getByText(/green streak/i)).toHaveCount(0);
  });

  test('lists the three projects’ cards under “Latest default-branch run”', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 2, name: 'Projects' })).toBeVisible();
    await expect(page.getByText('Latest default-branch run', { exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { level: 3 })).toHaveText([
      'Ostomate 2.0',
      'RouteServePrivate repository',
      'Testament',
    ]);
  });

  test('gives Ostomate2 its passed run, layers, coverage and reports', async ({ page }) => {
    const ostomate2 = card(page, 'Ostomate 2.0');
    await expect(ostomate2.getByText('Passed', { exact: true })).toBeVisible();
    await expect(ostomate2.locator('[data-part="meta"]')).toHaveText(/^2 h ago·main·[0-9a-f]{7}$/);
    await expect(ostomate2.locator('[data-part="sha"]')).toHaveAttribute(
      'href',
      /^\/p\/ostomate2\/runs\/[0-9a-f-]{36}$/,
    );
    await expect(ostomate2.getByRole('link', { name: 'Ostomate 2.0' })).toHaveAttribute(
      'href',
      '/p/ostomate2',
    );
    await expect(ostomate2.locator('[data-part="total"]')).toHaveText('142');
    // 35,604 ms: the three JUnit files' testsuite times.
    await expect(ostomate2.locator('[data-part="sub"]')).toHaveText(
      'tests ·0 failed·0 skipped ·35 s',
    );
    await expect(ostomate2.locator('[data-state]')).toHaveText([
      'composeApp94.3%floor 93%',
      'shared93.2%floor 91%',
    ]);
    await expect(ostomate2.locator('[data-part="reports-head"]')).toHaveText(
      '3 reports in this run',
    );
    await expect(ostomate2.locator('[data-part="reports-side"]')).toHaveText(
      'jvm 142 · ios-sim 50',
    );
    // Its Maestro flows report as module e2e, so nothing is declared and nothing "Not counted".
    await expect(ostomate2.locator('[data-part="declared"]')).toBeEmpty();
    await expect(ostomate2.getByText('Reporting healthy')).toBeVisible();
  });

  test('gives RouteServe a private failed card naming its failing test', async ({ page }) => {
    const routeserve = card(page, 'RouteServe');
    await expect(routeserve.getByText('Failed', { exact: true })).toBeVisible();
    // The private SHA is plain text: no run URL exists (section 9).
    await expect(routeserve.locator('[data-part="sha"]')).toHaveText(/^[0-9a-f]{7}$/);
    await expect(routeserve.locator('a[data-part="sha"]')).toHaveCount(0);
    await expect(routeserve.locator('[data-part="total"]')).toHaveText('1,041');
    // 115,412 + 68,719 + 19,989 ms.
    await expect(routeserve.locator('[data-part="sub"]')).toHaveText(
      'tests ·1 failed·0 skipped ·3m 24s',
    );
    await expect(routeserve.locator('[data-part="failing"]')).toContainText(
      'asset.test.ts › assetCreateSchema accepts a minimal valid asset',
    );
    await expect(routeserve.locator('[data-part="failing"]')).toHaveAttribute(
      'href',
      /^\/p\/routeserve\/runs\/[0-9a-f-]{36}$/,
    );
    await expect(routeserve.locator('[data-state]')).toHaveText([
      'apps/backend94.6%floor 80%',
      'apps/mobile96.4%floor 80%',
      'packages/shared100%floor 80%',
    ]);
    await expect(routeserve.locator('[data-part="reports-side"]')).toHaveText('node 1,045');
    await expect(routeserve.locator('[data-part="declared"]')).toHaveText(
      'Not counted: 13 flows in Maestro E2E (iOS), authored, not yet executed',
    );
  });

  test('gives Testament a stale failed card with no coverage', async ({ page }) => {
    const testpulse = card(page, 'Testament');
    await expect(testpulse.getByText('Failed', { exact: true })).toBeVisible();
    // A stale card is dated, not relative (design v8 item 14).
    await expect(testpulse.locator('[data-part="when"]')).toHaveText('22 Sep');
    await expect(testpulse.locator('[data-part="total"]')).toHaveText('3');
    // 238 + 4 ms of reports: under a second reads "<1 s" (design v21 item 12).
    await expect(testpulse.locator('[data-part="sub"]')).toHaveText(
      'tests ·1 failed·1 skipped ·<1 s',
    );
    await expect(testpulse.locator('[data-part="no-coverage"]')).toHaveText('No coverage reported');
    await expect(testpulse.getByText('No report in 13 days')).toBeVisible();
  });

  test('lists the three newest default-branch runs, a private one untitled', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 2, name: 'Recent runs' })).toBeVisible();
    const rows = feed(page).getByRole('link');
    await expect(rows).toHaveCount(3);
    // Distinct tests, as the cards count them, not the runs' executions.
    await expect(rows.nth(0)).toContainText('Push to main');
    await expect(rows.nth(0)).toContainText('Ostomate 2.0 · main · ');
    await expect(rows.nth(0)).toContainText('142 tests· 35 s');
    await expect(rows.nth(0)).toContainText('2 h ago');
    await expect(rows.nth(1)).toContainText('Private repository');
    await expect(rows.nth(1)).toContainText('1 failed· 1,040 of 1,041');
    await expect(rows.nth(1)).toContainText('3 h ago');
    // The 2026-10-04 scheduled run: 115,412 + 68,719 + 22,604 ms.
    await expect(rows.nth(2)).toContainText('Private repository');
    await expect(rows.nth(2)).toContainText('1,041 tests· 3m 26s');
    await expect(rows.nth(2)).toContainText('yesterday');
    await expect(rows.nth(0)).toHaveAttribute('href', /^\/p\/ostomate2\/runs\/[0-9a-f-]{36}$/);
  });

  // Design v21 item 7: one row shape whatever the text, 71 px tall in a wide list and, under 400 px
  // (a phone), 101: the drawn grid's three lines (22, 19, then 6 + 22) and two 2 px gaps inside
  // 14 px padding, where the README rounds it to 97. The time is always on the right.
  test('gives every run row the same shape', async ({ page }) => {
    const rows = feed(page).getByRole('link');
    await expect(rows).toHaveCount(3);
    const phone = (page.viewportSize()?.width ?? 0) < 480;
    for (const row of await rows.all()) {
      const box = await row.boundingBox();
      expect(Math.round(box?.height ?? 0)).toBe(phone ? 101 : 71);
      if (phone) {
        // The third line: the count starts under the status, at the row's left.
        const status = await row.locator('[data-part="status"]').boundingBox();
        const count = await row.locator('[data-part="count-lead"]').boundingBox();
        expect(Math.abs((count?.x ?? 0) - (status?.x ?? 0))).toBeLessThanOrEqual(1);
      }
      const when = await row.locator('[data-part="when"]').boundingBox();
      expect(Math.round((when?.x ?? 0) + (when?.width ?? 0))).toBe(
        Math.round((box?.x ?? 0) + (box?.width ?? 0) - 16),
      );
    }
  });

  // Design v21 item 4: the byline under the h1 says who built this, so About drops its first
  // sentence.
  test('names who built it under the h1', async ({ page }) => {
    const h1 = page.getByRole('main').getByRole('heading', { level: 1 });
    const byline = h1.locator('xpath=following-sibling::*[1]');
    await expect(byline).toHaveText('Bobby Helco, quality engineering leader');
    expect(
      await byline.evaluate((el) => ({
        tag: el.tagName,
        size: getComputedStyle(el).fontSize,
        name: getComputedStyle(el.querySelector('span') as Element).fontWeight,
      })),
    ).toEqual({ tag: 'P', size: '15px', name: '600' });
  });

  test('says what the site is and links to how it is tested', async ({ page }) => {
    const about = page.getByRole('region', { name: 'About this site' });
    await expect(about.locator('p')).toHaveText(
      'Every project here reports its test results after each CI run. Nothing on this page is mocked or hand-entered. The dashboard is tested the same way, and reports on itself.',
    );
    await expect(about.getByRole('link', { name: 'How Testament is tested →' })).toHaveAttribute(
      'href',
      '/how-its-tested',
    );
  });

  test('dates the last report in the footer', async ({ page }) => {
    // Ostomate2's 09:26:17 run, 2 h 33 min before SEED_NOW.
    const footer = page.getByRole('contentinfo');
    await expect(footer).toContainText('Last report received 2 h ago');
    // Every "when" carries its instant and full date and time (design v7 item 16).
    const time = footer.locator('time');
    await expect(time).toHaveAttribute('datetime', /^2026-10-05T09:26:\d{2}\.\d{3}Z$/);
    await expect(time).toHaveAttribute('title', '5 Oct 2026, 09:26 UTC');
  });

  test('does not scroll sideways', async ({ page }) => {
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });
});

test(
  'Tab reaches every control, each with a visible focus ring',
  { tag: '@js' },
  async ({ page }) => {
    await open(page, '/');
    const reached: string[] = [];
    let feedRowsReached = 0;
    for (let step = 0; step < 80; step += 1) {
      await page.keyboard.press('Tab');
      const focused = await page.evaluate(() => {
        const el = document.activeElement;
        if (!(el instanceof HTMLElement) || el === document.body) return null;
        const style = getComputedStyle(el);
        return {
          // The name a screen reader gets: aria-hidden parts, as the wordmark's drawing, are left out.
          name: (
            el.getAttribute('aria-label') ??
            (() => {
              const copy = el.cloneNode(true) as HTMLElement;
              copy.querySelectorAll('[aria-hidden="true"]').forEach((hidden) => hidden.remove());
              return copy.textContent ?? '';
            })()
          ).trim(),
          inLog: el.closest('[role="log"]') !== null,
          ring: style.outlineStyle !== 'none' && Number.parseFloat(style.outlineWidth) >= 2,
        };
      });
      if (focused === null || focused.name === reached[0]) break;
      expect(focused.ring, `focus ring on "${focused.name}"`).toBe(true);
      reached.push(focused.name);
      if (focused.inLog) feedRowsReached += 1;
    }
    const expected: (string | RegExp)[] = [
      'Skip to content',
      'Testament',
      'Projects',
      'How it’s tested',
      /^Switch to (light|dark) theme$/,
      'Ostomate 2.0',
      'RouteServe',
      'Testament',
      /assetCreateSchema accepts a minimal valid asset/,
      'How Testament is tested →',
      'Privacy',
      'Source on GitHub',
    ];
    for (const name of expected) {
      const found = reached.some((seen) =>
        typeof name === 'string' ? seen === name : name.test(seen),
      );
      expect(found, `Tab reaches ${String(name)}`).toBe(true);
    }
    expect(feedRowsReached).toBe(3);
  },
);

// The live feed (section 13.3). tests/e2e/live.spec.ts proves a report arriving and the offline
// states; here the page is seen to connect.
test(
  'goes live: “Live” in the header and the feed’s live note',
  { tag: '@js' },
  async ({ page }) => {
    await open(page, '/');
    await expectLive(page);
    await expect(page.locator('[data-part="live-note"]')).toHaveText('Updates as reports arrive');
    await expect(page.getByText(/Offline/)).toHaveCount(0);
    await expect(page.locator('[data-part="new"]')).toHaveCount(0);
  },
);

// Without scripts nothing is live, so neither state would be true (section 13).
test('shows neither “Live” nor “Offline” without scripts', { tag: '@no-js' }, async ({ page }) => {
  await open(page, '/');
  await expect(page.getByText(/^Live$|Offline|Updates as reports arrive/)).toHaveCount(0);
});

// Design v21 item 3: every page sends the same link preview and icons, served as static files.
// The head is server-rendered, so one project checks it. og:image is absolute on the production
// address (lib/pages/site-meta.ts), so the file is fetched from this server by its path.
test(
  'sends the link preview and the site icons, and serves each file',
  { tag: '@no-js' },
  async ({ page }) => {
    const files: Record<string, RegExp> = {
      '/share-image.png': /^image\/png$/,
      '/favicon.ico': /^image\/(x-icon|vnd\.microsoft\.icon)$/,
      '/icon.svg': /^image\/svg\+xml/,
      '/favicon-32.png': /^image\/png$/,
      '/apple-touch-icon.png': /^image\/png$/,
    };
    for (const path of ['/', '/privacy']) {
      await open(page, path);
      const head = page.locator('head');
      const content = async (selector: string) =>
        head.locator(selector).evaluateAll((els) => els.map((el) => el.getAttribute('content')));
      expect(await content('meta[property="og:image"]')).toEqual([
        'https://testament.helcolabs.com/share-image.png',
      ]);
      expect(await content('meta[property="og:image:width"]')).toEqual(['1200']);
      expect(await content('meta[property="og:image:height"]')).toEqual(['630']);
      expect(await content('meta[property="og:image:alt"]')).toEqual([
        'Testament. A testament to every test.',
      ]);
      expect(await content('meta[name="twitter:card"]')).toEqual(['summary_large_image']);
      expect(await content('meta[name="twitter:image"]')).toEqual([
        'https://testament.helcolabs.com/share-image.png',
      ]);
      const links = await head
        .locator('link[rel="icon"], link[rel="apple-touch-icon"]')
        .evaluateAll((els) =>
          els.map((el) => ({
            rel: el.getAttribute('rel'),
            href: el.getAttribute('href'),
            type: el.getAttribute('type'),
            sizes: el.getAttribute('sizes'),
          })),
        );
      expect(links).toEqual([
        { rel: 'icon', href: '/favicon.ico', type: null, sizes: '16x16 32x32' },
        { rel: 'icon', href: '/icon.svg', type: 'image/svg+xml', sizes: null },
        { rel: 'icon', href: '/favicon-32.png', type: 'image/png', sizes: '32x32' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png', type: null, sizes: '180x180' },
      ]);
    }
    for (const [path, type] of Object.entries(files)) {
      const response = await page.request.get(path);
      expect(response.status(), path).toBe(200);
      expect(response.headers()['content-type'], path).toMatch(type);
    }
  },
);

// @js because axe cannot run with scripts disabled: it schedules its work with timers, and
// Chromium fires no timers then, so the check never finishes. The markup it checks here is the
// same server-rendered HTML the no-JS project gets.
test('has no serious or critical axe violations', { tag: '@js' }, async ({ page }) => {
  await open(page, '/');
  await expectLive(page);
  await expectNoSeriousAxeViolations(page);
});

test('follows the system theme', { tag: '@js' }, async ({ page }) => {
  await open(page, '/');
  const { colorScheme } = test.info().project.use;
  expect(colorScheme === 'light' || colorScheme === 'dark', 'project sets a theme').toBe(true);
  await expect(page.locator('html')).toHaveAttribute('data-theme', String(colorScheme));
});

test('renders its static content without running scripts', { tag: '@no-js' }, async ({ page }) => {
  await open(page, '/');
  // The inline theme script sets data-theme whenever scripts run, so its absence shows none ran.
  await expect(page.locator('html')).not.toHaveAttribute('data-theme');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Live test results for every project I build.',
  );
  await expect(page.getByText('A testament to every test.', { exact: true })).toBeVisible();
  await expect(page.locator('[data-part="hero-total"]')).toHaveText('1,186');
  await expect(page.locator('[data-part="hero-note"]')).toHaveText(
    'automated tests across three projects. 2 failing across two projects’ latest runs, ' +
      '1 skipped. Testament hasn’t reported since 22 Sep.',
  );
  await expect(page.locator('[data-part="tiles"] > div')).toHaveCount(4);
  await expect(page.getByRole('article')).toHaveCount(3);
  // The recent runs degrade to the server-rendered list (spec section 13).
  await expect(feed(page).getByRole('link')).toHaveCount(3);
  await expect(page.getByRole('region', { name: 'About this site' })).toBeVisible();
});

// Taken live, the state a visitor sees (the Landing mock's healthy scenario); the pulse is an
// infinite animation, which toHaveScreenshot stops at its first frame.
test('matches its visual snapshot', { tag: '@visual' }, async ({ page }) => {
  await open(page, '/');
  await expectLive(page);
  await expect(page).toHaveScreenshot('home.png', { fullPage: true });
});

// Spec section 17, Phase 5: a private project's failure text, repository link and full SHAs are
// absent from the landing page's HTML and every response (tests/e2e/support/leaks.ts). RouteServe
// is on the page as a card and two feed rows.
test.describe('the landing page leaks nothing of a private project', { tag: '@js' }, () => {
  test('in the HTML and every response of /', async ({ page }) => {
    const { html, texts, responses } = await capture(page, '/');

    // Positive controls: the derived values are the seeded ones (the latest and the 2026-10-04
    // runs' SHAs show cut to 7 characters, the failing test's name from the same fixture shows
    // on the card), and the capture holds the page's own data, not only static files.
    expect(responses).toBeGreaterThan(5);
    const [latest, previous] = ROUTESERVE_RUNS.filter((run) => run.branch === 'main')
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
      .map((run) => run.commitSha.slice(0, 7));
    expect(html).toContain(String(latest));
    expect(html).toContain(String(previous));
    expect(html).toContain(String(FAILING[0]?.name));

    expect(leaksIn(texts, HIDDEN)).toEqual([]);
  });
});

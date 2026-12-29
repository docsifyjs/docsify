import docsifyInit from '../helpers/docsify-init.js';
import { test, expect } from './fixtures/docsify-init-fixture.js';

/**
 * Holds back responses for a URL until `release()` is called.
 * @param {import('playwright-core').Page} page
 * @param {string} urlGlob
 * @param {string} body
 */
async function holdResponse(page, urlGlob, body) {
  let release;
  const released = new Promise(resolve => (release = resolve));
  let requested;
  const requestSeen = new Promise(resolve => (requested = resolve));

  await page.route(urlGlob, async route => {
    requested();
    await released;
    await route.fulfill({ status: 200, contentType: 'text/markdown', body });
  });

  return { release, requestSeen };
}

/**
 * Gives late responses and timers a chance to (wrongly) render.
 * @param {import('playwright-core').Page} page
 * @param {number} ms
 */
function settle(page, ms = 500) {
  return page.evaluate(
    delay => new Promise(resolve => setTimeout(resolve, delay)),
    ms,
  );
}

/**
 * @param {import('playwright-core').Page} page
 * @param {string} hash
 */
function navigate(page, hash) {
  return page.evaluate(h => (window.location.hash = h), hash);
}

test.describe('Page load order', () => {
  test('ignores an included file that arrives after navigating away', async ({
    page,
  }) => {
    await docsifyInit({
      markdown: { homepage: '# Home' },
      routes: {
        'a.md': '# Page A\n\n[slow](slow.md ":include")',
        'b.md': '# Page B',
      },
    });
    const slow = await holdResponse(page, '**/slow.md', 'Included text');

    await navigate(page, '/a');
    await slow.requestSeen;
    await navigate(page, '/b');
    await expect(page.locator('#main h1')).toHaveText('Page B');

    slow.release();
    await settle(page);

    await expect(page.locator('#main h1')).toHaveText('Page B');
    await expect(page.locator('#main')).not.toContainText('Included text');
  });

  test('calls ready once when navigation interrupts the first page load', async ({
    page,
  }) => {
    const slow = await holdResponse(page, '**/slow.md', 'Included text');
    await docsifyInit({
      config: {
        plugins: [
          function (hook, vm) {
            window.hookCalls = [];
            hook.ready(() => window.hookCalls.push('ready'));
            hook.doneEach(() =>
              window.hookCalls.push(`doneEach ${vm.route.path}`),
            );
          },
        ],
      },
      markdown: { homepage: '# Home\n\n[slow](slow.md ":include")' },
      routes: {
        'b.md': '# Page B',
        'c.md': '# Page C',
      },
      waitForSelector: 'body',
    });
    const hookCalls = () => page.evaluate(() => window.hookCalls);

    await slow.requestSeen;
    await navigate(page, '/b');
    await expect(page.locator('#main h1')).toHaveText('Page B');
    expect(await hookCalls()).toEqual(['doneEach /b', 'ready']);

    slow.release();
    await settle(page);
    await expect(page.locator('#main h1')).toHaveText('Page B');
    expect(await hookCalls()).toEqual(['doneEach /b', 'ready']);

    await navigate(page, '/c');
    await expect(page.locator('#main h1')).toHaveText('Page C');
    expect(await hookCalls()).toEqual(['doneEach /b', 'ready', 'doneEach /c']);
  });

  test('ignores a sidebar that arrives after navigating away', async ({
    page,
  }) => {
    await docsifyInit({
      config: { loadSidebar: true },
      markdown: { homepage: '# Home', sidebar: '- [Home](/)' },
      routes: {
        'en/a.md': '# Page A',
        'zh/b.md': '# Page B',
        'zh/_sidebar.md': '- [Chinese sidebar](/zh/b)',
      },
    });
    const slow = await holdResponse(
      page,
      '**/en/_sidebar.md',
      '- [English sidebar](/en/a)',
    );

    await navigate(page, '/en/a');
    await slow.requestSeen;
    await navigate(page, '/zh/b');
    await expect(page.locator('.sidebar-nav')).toContainText('Chinese sidebar');

    slow.release();
    await settle(page);

    await expect(page.locator('.sidebar-nav')).toContainText('Chinese sidebar');
    await expect(page.locator('.sidebar-nav')).not.toContainText(
      'English sidebar',
    );
  });

  test('ignores a cover that arrives after navigating away', async ({
    page,
  }) => {
    await docsifyInit({
      config: { coverpage: ['/a'] },
      markdown: { homepage: '# Home' },
      routes: {
        'a.md': '# Page A',
        'b.md': '# Page B',
      },
    });
    const slow = await holdResponse(page, '**/_coverpage.md', '# Cover A');

    await navigate(page, '/a');
    await slow.requestSeen;
    await navigate(page, '/b');
    await expect(page.locator('#main h1')).toHaveText('Page B');

    slow.release();
    await settle(page);

    await expect(page.locator('section.cover')).not.toHaveClass(/show/);
  });

  test('ignores an async virtual route that resolves after navigating away', async ({
    page,
  }) => {
    await docsifyInit({
      config: {
        routes: {
          '/slow': (route, matched, next) => {
            setTimeout(() => next('# Slow virtual page'), 700);
          },
        },
      },
      markdown: { homepage: '# Home' },
      routes: { 'b.md': '# Page B' },
    });

    await navigate(page, '/slow');
    await navigate(page, '/b');
    await expect(page.locator('#main h1')).toHaveText('Page B');

    await settle(page, 1200);

    await expect(page.locator('#main h1')).toHaveText('Page B');
  });

  test('ignores a page that arrives after navigating to a virtual route', async ({
    page,
  }) => {
    await docsifyInit({
      config: { routes: { '/virtual': '# Virtual page' } },
      markdown: { homepage: '# Home' },
      routes: { 'a.md': '# Page A' },
    });
    const slow = await holdResponse(page, '**/a.md', '# Page A');

    await navigate(page, '/a');
    await slow.requestSeen;
    await navigate(page, '/virtual');
    await expect(page.locator('#main h1')).toHaveText('Virtual page');

    slow.release();
    await settle(page);

    await expect(page.locator('#main h1')).toHaveText('Virtual page');
  });
});

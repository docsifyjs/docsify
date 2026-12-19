import docsifyInit from '../helpers/docsify-init.js';
import { test, expect } from './fixtures/docsify-init-fixture.js';

test.describe('Navbar on pages with a cover', () => {
  const site = {
    markdown: {
      coverpage: '[Get Started](#welcome)',
      homepage: '# Welcome',
      navbar: '- [Guide](guide.md)',
    },
    routes: { 'guide.md': '# Guide' },
    style: '.markdown-section { min-height: 200vh; }',
    styleURLs: ['/dist/themes/core.css'],
  };

  test('shows the navbar at the top of both the cover and the content', async ({
    page,
  }) => {
    await docsifyInit({
      ...site,
      style: site.style + '.cover { min-height: 150vh; }',
    });
    const navbar = page.locator('.app-nav');
    await expect(navbar).toHaveText('Guide');
    await expect(navbar).toBeInViewport({ ratio: 1 });

    await page
      .locator('main')
      .evaluate(main => window.scrollTo(0, main.offsetTop));
    await expect(navbar).toBeInViewport({ ratio: 1 });

    await page.evaluate(() => window.scrollBy(0, 200));
    await expect(navbar).not.toBeInViewport();

    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(navbar).toBeInViewport({ ratio: 1 });
  });

  test('keeps the navbar in view when jumping to the first heading', async ({
    page,
  }) => {
    await docsifyInit({ ...site, config: { auto2top: true } });
    await page.getByRole('link', { name: 'Get Started' }).click();
    await expect(page.locator('#welcome')).toBeInViewport();
    await expect(page.locator('.app-nav')).toBeInViewport({ ratio: 1 });

    await page.locator('.app-nav a').click();
    await expect(page.locator('#main h1')).toHaveText('Guide');
    await expect(page.locator('.cover')).toBeHidden();
    await expect(page.locator('.app-nav')).toBeInViewport({ ratio: 1 });
  });

  test('keeps the merged navbar in the mobile sidebar', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await docsifyInit({ ...site, config: { mergeNavbar: true } });
    await page.getByRole('link', { name: 'Get Started' }).click();
    await expect(page.locator('#welcome')).toBeInViewport();
    await expect(page.locator('.app-nav')).toBeHidden();
    await expect(page.locator('#welcome')).toHaveCSS(
      'scroll-margin-top',
      '0px',
    );
    await page.locator('.sidebar-toggle').click();
    await expect(page.locator('.app-nav-merged a')).toBeInViewport();
  });

  test('keeps the content hidden with onlyCover', async ({ page }) => {
    await docsifyInit({
      ...site,
      config: { onlyCover: true },
      waitForSelector: '.cover-main a',
    });
    await expect(page.locator('.cover')).toBeInViewport();
    await expect(page.locator('main')).toBeHidden();
  });
});

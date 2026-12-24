import docsifyInit from '../helpers/docsify-init.js';
import { test, expect } from './fixtures/docsify-init-fixture.js';

test.describe('Navbar and GitHub corner on pages with a cover', () => {
  const repo = 'docsifyjs/docsify';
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

  test('shows the navbar and GitHub corner on the cover and the content', async ({
    page,
  }) => {
    await docsifyInit({
      ...site,
      config: { repo },
      style: site.style + '.cover { min-height: 150vh; }',
    });
    const navbar = page.locator('.app-nav');
    const corner = page.locator('.github-corner');
    await expect(navbar).toHaveText('Guide');
    await expect(navbar).toBeInViewport({ ratio: 1 });
    await expect(corner).toBeInViewport({ ratio: 1 });

    await page
      .locator('main')
      .evaluate(main => window.scrollTo(0, main.offsetTop));
    await expect(navbar).toBeInViewport({ ratio: 1 });
    await expect(corner).toBeInViewport({ ratio: 1 });

    // Reveal less than 1% of the cover and check alignment before the next paint.
    const sidebarTop = await page
      .locator('.sidebar')
      .evaluate(async sidebar => {
        window.scrollBy(0, -7);
        await new Promise(requestAnimationFrame);
        return sidebar.getBoundingClientRect().top;
      });
    expect(sidebarTop).toBeCloseTo(7, 0);
    await expect(navbar).not.toBeInViewport();

    await page.evaluate(() => window.scrollBy(0, 7));
    await expect(navbar).toBeInViewport({ ratio: 1 });

    await page.evaluate(() => window.scrollBy(0, 200));
    await expect(navbar).not.toBeInViewport();
    await expect(corner).not.toBeInViewport();

    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(navbar).toBeInViewport({ ratio: 1 });
    await expect(corner).toBeInViewport({ ratio: 1 });
  });

  test('aligns navigation with the content in a wrapping flex body', async ({
    page,
  }) => {
    await docsifyInit({
      ...site,
      config: { repo },
      style: `${site.style}
        body { display: flex; flex-wrap: wrap; }
        .cover { min-height: 150vh; }
      `,
    });

    const navbar = page.locator('.app-nav');
    const corner = page.locator('.github-corner');
    await page.getByRole('link', { name: 'Get Started' }).click();
    await expect(page.locator('#welcome')).toBeInViewport();
    await expect(navbar).toBeInViewport({ ratio: 1 });
    await expect(corner).toBeInViewport({ ratio: 1 });

    // Change the cover height while the page is already scrolled past it.
    await page.setViewportSize({ width: 1024, height: 600 });
    const mainTop = await page.locator('main').evaluate(el => el.offsetTop);
    await expect(navbar).toHaveCSS('top', `${mainTop}px`);
    await expect(corner).toHaveCSS('top', `${mainTop}px`);

    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(navbar).toBeInViewport({ ratio: 1 });
    await expect(corner).toBeInViewport({ ratio: 1 });
  });

  test('keeps the GitHub corner visible at the first heading without a navbar', async ({
    page,
  }) => {
    await docsifyInit({
      ...site,
      config: { repo, loadNavbar: false, cornerExternalLinkTarget: '_self' },
    });
    await page.getByRole('link', { name: 'Get Started' }).click();
    await expect(page.locator('#welcome')).toBeInViewport();
    await expect(page.locator('.app-nav')).toHaveCount(0);
    const corner = page.locator('.github-corner');
    await expect(corner).toBeInViewport({ ratio: 1 });
    await expect(corner).toHaveAttribute('href', `https://github.com/${repo}`);
    await expect(corner).toHaveAttribute('target', '_self');
  });

  test('keeps sidebar content aligned as the sidebar becomes fixed', async ({
    page,
  }) => {
    await docsifyInit({
      ...site,
      config: { name: 'Docsify' },
      markdown: {
        ...site.markdown,
        sidebar: Array.from(
          { length: 50 },
          (_, i) => `- [Page ${i}](page-${i})`,
        ).join('\n'),
      },
    });
    const sidebar = page.locator('.sidebar');
    const layout = () =>
      sidebar.evaluate(el => ({
        width: el.clientWidth,
        titleLeft: el.querySelector('.app-name-link').getBoundingClientRect()
          .left,
      }));

    await page
      .locator('main')
      .evaluate(main => window.scrollTo(0, main.offsetTop - 100));
    const before = await layout();
    await page.mouse.move(100, 300);
    await page.mouse.wheel(0, 120);
    await expect(sidebar).toHaveCSS('position', 'fixed');
    expect(await layout()).toEqual(before);

    await page.evaluate(() => window.scrollBy(0, -120));
    await expect(sidebar).toHaveCSS('position', 'absolute');
    expect(await layout()).toEqual(before);
  });

  test('keeps the navbar and GitHub corner accessible beside a right sidebar', async ({
    page,
  }) => {
    await docsifyInit({
      ...site,
      config: { repo, auto2top: true, sidebarPosition: 'right' },
    });
    const corner = page.locator('.github-corner');
    await page.getByRole('link', { name: 'Get Started' }).click();
    await expect(page.locator('#welcome')).toBeInViewport();
    await expect(page.locator('.app-nav')).toBeInViewport({ ratio: 1 });
    await expect(corner).toBeInViewport({ ratio: 1 });
    await corner.click({ trial: true, position: { x: 50, y: 12 } });

    await page.locator('.app-nav a').click();
    await expect(page.locator('#main h1')).toHaveText('Guide');
    await expect(page.locator('.cover')).toBeHidden();
    await expect(page.locator('.app-nav')).toBeInViewport({ ratio: 1 });
    await expect(corner).toBeInViewport({ ratio: 1 });
  });

  test('respects scroll padding larger than the navbar offset', async ({
    page,
  }) => {
    await docsifyInit({
      ...site,
      style: site.style + ':root { --scroll-padding-top: 120px; }',
    });
    await page.getByRole('link', { name: 'Get Started' }).click();
    const heading = page.locator('#welcome');
    await expect(heading).toBeInViewport();
    await expect(page.locator('.app-nav')).toBeInViewport({ ratio: 1 });
    await expect
      .poll(async () => (await heading.boundingBox()).y)
      .toBeCloseTo(120, 0);
  });

  test('keeps the merged navbar in the mobile sidebar', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await docsifyInit({ ...site, config: { mergeNavbar: true } });
    await page.getByRole('link', { name: 'Get Started' }).click();
    await expect(page.locator('#welcome')).toBeInViewport();
    await expect(page.locator('.app-nav')).toBeHidden();
    await expect(page.locator('.github-corner')).toHaveCount(0);
    await expect(page.locator('#welcome')).toHaveCSS(
      'scroll-margin-top',
      '0px',
    );
    await page.locator('.sidebar-toggle').click();
    await expect(page.locator('.app-nav-merged a')).toBeInViewport();
  });

  test('shows the GitHub corner when the navbar is merged on mobile', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await docsifyInit({ ...site, config: { repo, mergeNavbar: true } });
    await page.getByRole('link', { name: 'Get Started' }).click();
    await expect(page.locator('#welcome')).toBeInViewport();
    await expect(page.locator('.app-nav')).toBeHidden();
    // WebKit can round the cover height to a fractional pixel.
    await expect(page.locator('.github-corner')).toBeInViewport({
      ratio: 0.999,
    });
  });

  test('keeps the content hidden with onlyCover', async ({ page }) => {
    await docsifyInit({
      ...site,
      config: { repo, onlyCover: true },
      waitForSelector: '.cover-main a',
    });
    await expect(page.locator('.cover')).toBeInViewport();
    await expect(page.locator('.github-corner')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('main')).toBeHidden();
  });
});

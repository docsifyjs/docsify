import docsifyInit from '../helpers/docsify-init.js';
import { test, expect } from './fixtures/docsify-init-fixture.js';

test.describe('Index file hosting', () => {
  const sharedOptions = {
    config: {
      basePath: '/index.html#/',
    },
    testURL: '/index.html',
    markdown: {
      homepage: '# Index file home',
      sidebar: '- [Quick start](quickstart.md)',
    },
    routes: {
      '/quickstart.md': '# Quick start fixture',
    },
  };

  test('should serve from index file', async ({ page }) => {
    await docsifyInit(sharedOptions);
    await expect(page.locator('#main h1')).toHaveText('Index file home');
    await expect(page).toHaveURL(/index\.html#\/$/);
  });

  test('should use index file links in sidebar from index file hosting', async ({
    page,
  }) => {
    await docsifyInit(sharedOptions);
    const link = page.locator('.sidebar-nav').getByRole('link', {
      name: 'Quick start',
    });
    await expect(link).toHaveAttribute('href', '#/quickstart');
    await link.click();
    await expect(page.locator('#main h1')).toHaveText('Quick start fixture');
    await expect(page).toHaveURL(/index\.html#\/quickstart$/);
  });
});

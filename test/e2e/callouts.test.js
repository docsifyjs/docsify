import docsifyInit from '../helpers/docsify-init.js';
import { test, expect } from './fixtures/docsify-init-fixture.js';

test('the default theme displays a loadable warning icon', async ({ page }) => {
  await docsifyInit({
    markdown: {
      homepage: `
        > [!WARNING]
        > **Warning** callouts communicate potential risks.
      `,
    },
    styleURLs: ['/dist/themes/core.css'],
  });

  const warning = page.locator('#main .callout.warning');
  await expect(warning).toBeVisible();

  const iconWidth = await warning.evaluate(async element => {
    const { backgroundImage } = getComputedStyle(element, '::before');
    const image = new Image();
    image.src = JSON.parse(backgroundImage.slice(4, -1));
    await image.decode();
    return image.naturalWidth;
  });

  expect(iconWidth).toBeGreaterThan(0);
});
